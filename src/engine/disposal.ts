import { Material, Mesh, type Object3D, type Texture } from 'three'

const TEXTURE_SLOTS = [
  'map',
  'bumpMap',
  'roughnessMap',
  'normalMap',
  'emissiveMap',
  'alphaMap',
  'aoMap',
  'metalnessMap',
] as const

function disposeMaterial(m: Material, seen: Set<Texture>) {
  const rec = m as unknown as Record<string, Texture | null | undefined>
  for (const slot of TEXTURE_SLOTS) {
    const t = rec[slot]
    // The paper grain and wash maps (and their per-piece clones) are shared for the whole session.
    if (t && !t.userData.shared && !seen.has(t)) {
      seen.add(t)
      t.dispose()
    }
  }
  m.dispose()
}

/** Frees the geometry, materials and painted textures under `root`. Call when a scene part unmounts. */
export function disposeObject(root: Object3D): void {
  const seen = new Set<Texture>()
  root.traverse((o) => {
    const mesh = o as Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    const mat = mesh.material
    if (Array.isArray(mat)) mat.forEach((m) => disposeMaterial(m, seen))
    else if (mat) disposeMaterial(mat, seen)
  })
}
