import type { Camera, Material, Object3D, Scene, WebGLRenderer } from 'three'

/** What the stage costs to draw, counted from the live scene. */
export interface StageStats {
  /** Draw calls and triangles in the last frame. */
  calls: number
  triangles: number
  /** Things held by the graphics card. */
  geometries: number
  textures: number
  /** Distinct materials and meshes in the scene, and the visible ones. */
  materials: number
  meshes: number
  visibleMeshes: number
  /** The different pictures behind the textures (clones share one), and how many texture objects there are. */
  texturePictures: number
  textureObjects: number
  /** An estimate of graphics-card texture memory in megabytes, with mipmaps (width x height x 4 bytes x 1.33), counting each picture once. */
  textureMB: number
}

/** The textures in use, grouped by size, biggest memory first: what is using the texture budget. */
export function textureReport(scene: Scene) {
  // textures cloned from one canvas share its picture, and three.js uploads that picture to the graphics card once, so count pictures
  const seen = new Map<object, { w: number; h: number; uses: number; mips: boolean }>()
  scene.traverse((o) => {
    const m = o as Object3D & { isMesh?: boolean; material?: Material | Material[] }
    if (!m.isMesh) return
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (!mat) continue
      for (const v of Object.values(mat)) {
        const t = v as { isTexture?: boolean; source?: object; image?: { width?: number; height?: number }; generateMipmaps?: boolean }
        if (!t || !t.isTexture) continue
        const key = t.source ?? t
        const e = seen.get(key) ?? { w: t.image?.width ?? 0, h: t.image?.height ?? 0, uses: 0, mips: !!t.generateMipmaps }
        e.uses++
        seen.set(key, e)
      }
    }
  })
  const groups = new Map<string, { size: string; textures: number; uses: number; mb: number }>()
  for (const e of seen.values()) {
    const size = e.w + 'x' + e.h
    const g = groups.get(size) ?? { size, textures: 0, uses: 0, mb: 0 }
    g.textures++
    g.uses += e.uses
    g.mb += (e.w * e.h * 4 * (e.mips ? 1.33 : 1)) / 1048576
    groups.set(size, g)
  }
  return [...groups.values()].map((g) => ({ ...g, mb: Math.round(g.mb * 10) / 10 })).sort((a, b) => b.mb - a.mb)
}

export function stageStats(gl: WebGLRenderer, scene: Scene): StageStats {
  const materials = new Set<Material>()
  const textures = new Map<object, { image?: { width?: number; height?: number }; generateMipmaps?: boolean }>()
  let textureObjects = 0
  let meshes = 0
  let visibleMeshes = 0
  const visible = (o: Object3D | null): boolean => {
    for (let p = o; p; p = p.parent) if (!p.visible) return false
    return true
  }
  scene.traverse((o) => {
    const m = o as Object3D & { isMesh?: boolean; material?: Material | Material[] }
    if (!m.isMesh) return
    meshes++
    if (visible(o)) visibleMeshes++
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (!mat) continue
      materials.add(mat)
      for (const v of Object.values(mat)) {
        const t = v as { isTexture?: boolean; source?: object; image?: { width?: number; height?: number }; generateMipmaps?: boolean }
        if (!t || !t.isTexture) continue
        textureObjects++
        textures.set(t.source ?? t, t)
      }
    }
  })
  let bytes = 0
  for (const t of textures.values()) {
    const img = t.image
    if (img?.width && img.height) bytes += img.width * img.height * 4 * (t.generateMipmaps ? 1.33 : 1)
  }
  return {
    calls: gl.info.render.calls,
    triangles: gl.info.render.triangles,
    geometries: gl.info.memory.geometries,
    textures: gl.info.memory.textures,
    materials: materials.size,
    meshes,
    visibleMeshes,
    texturePictures: textures.size,
    textureObjects,
    textureMB: Math.round((bytes / 1048576) * 10) / 10,
  }
}

/** Development only: `window.__stats()` answers what the stage costs, for the budgets and the tests. */
export function installStats(gl: WebGLRenderer, scene: Scene, camera: Camera) {
  ;(window as unknown as { __stats: () => StageStats; __gl: WebGLRenderer }).__stats = () => stageStats(gl, scene)
  ;(window as unknown as { __gl: WebGLRenderer }).__gl = gl
  ;(window as unknown as { __textures: () => unknown }).__textures = () => textureReport(scene)
  ;(window as unknown as { __scene: Scene }).__scene = scene
  ;(window as unknown as { __camera: Camera }).__camera = camera
}
