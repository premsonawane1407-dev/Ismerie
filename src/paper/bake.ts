import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Material,
  type Object3D,
  type Texture,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { PaperBake } from './material'
import { getGrainTexture, getWashTexture } from './grain'

/**
 * Baking: merging the still pieces of a paper assembly into a few meshes.
 *
 * The theatre is several hundred separate cut-paper pieces, and each one costs a draw call or two and a pass through the
 * renderer's per-material setup. The parts that never move (the proscenium, backdrop, bookshelves, furniture) do not need to be
 * separate, so this folds every still piece that shares a paper recipe into one mesh.
 *
 * What differs from piece to piece (the tint, how finely the grain tiles, the strength and place of the uneven wash, and where the
 * piece sits) goes into per-vertex data, and the shader reads it from there, so the paper looks the same as before. Pieces that
 * are painted, see-through, or carry their own vertex colours are left as they are.
 */

const GRAIN_CHANNEL = 1

/** Baking can be switched off with ?bake=0 in the address, to compare or to rule it out. */
export function bakingOn(): boolean {
  return typeof window === 'undefined' || new URLSearchParams(window.location.search).get('bake') !== '0'
}

let grainChannel1: Texture | null = null
/** The paper grain read through the second UV set (where the baked grain tiling lives). Shares one picture with the original. */
function grainOnUv1(): Texture {
  if (!grainChannel1) {
    grainChannel1 = getGrainTexture().clone()
    grainChannel1.channel = GRAIN_CHANNEL
    grainChannel1.userData.shared = true
    grainChannel1.needsUpdate = true
  }
  return grainChannel1
}

function bakedMaterial(materials: Map<string, MeshStandardMaterial>, key: string, from: MeshStandardMaterial, bake: PaperBake): MeshStandardMaterial {
  const found = materials.get(key)
  if (found) return found
  const m = new MeshStandardMaterial({
    color: new Color(1, 1, 1),
    map: from.map,
    roughness: from.roughness,
    metalness: from.metalness,
    emissive: from.emissive.clone(),
    emissiveIntensity: from.emissiveIntensity,
    flatShading: from.flatShading,
    side: from.side,
    vertexColors: true,
  })
  if (bake.repeat) {
    m.bumpMap = grainOnUv1()
    m.bumpScale = from.bumpScale
    if (bake.roughness) m.roughnessMap = grainOnUv1()
  }
  m.userData.paper = true
  m.userData.baked = true
  m.customProgramCacheKey = () => 'paper-wash-baked-v1'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWashMap = { value: getWashTexture() }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLocal;\nattribute vec3 aWash;\nvarying vec3 vPaperPos;\nvarying vec3 vWash;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaperPos = aLocal;\nvWash = aWash;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPaperPos;\nvarying vec3 vWash;\nuniform sampler2D uWashMap;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float paperWash = texture2D( uWashMap, vPaperPos.xy * 1.3 + vWash.xy ).r;
         diffuseColor.rgb *= 1.0 + ( paperWash - 0.5 ) * vWash.z * 2.0;`,
      )
  }
  materials.set(key, m)
  return m
}

function paperMaterial(m: Material | undefined): m is MeshStandardMaterial {
  return !!m && (m as MeshStandardMaterial).isMeshStandardMaterial && m.userData.paper === true && !!m.userData.bake
}

/** Whether a mesh is a plain still paper piece that can be folded into a merged mesh. */
function bakeable(o: Object3D): o is Mesh {
  const m = o as Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean }
  if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.userData.noBake || !m.visible || m.children.length > 0) return false
  if (m.customDepthMaterial || m.customDistanceMaterial || m.onBeforeRender !== Object3D_onBeforeRender) return false
  const g = m.geometry as BufferGeometry
  if (!g.getAttribute('position') || g.getAttribute('color') || g.morphAttributes?.position) return false
  const mats = Array.isArray(m.material) ? m.material : [m.material]
  return mats.every((x) => paperMaterial(x) && !x.transparent && x.opacity === 1 && !x.vertexColors && !x.alphaMap && !x.normalMap && !x.emissiveMap)
}

const Object3D_onBeforeRender = new Mesh().onBeforeRender

/** A piece's geometry as plain non-indexed triangles with exactly the attributes the merge needs, moved into the root's space. */
function bakedRun(source: BufferGeometry, start: number, count: number, material: MeshStandardMaterial, toRoot: Matrix4): BufferGeometry {
  const bake = material.userData.bake as PaperBake
  const pos = source.getAttribute('position')
  const nor = source.getAttribute('normal')
  const uv = source.getAttribute('uv')
  const out = new BufferGeometry()
  const n = count
  const P = new Float32Array(n * 3)
  const N = new Float32Array(n * 3)
  const U = new Float32Array(n * 2)
  const U1 = new Float32Array(n * 2)
  const C = new Float32Array(n * 3)
  const L = new Float32Array(n * 3)
  const W = new Float32Array(n * 3)
  const [rx, ry] = bake.repeat ?? [1, 1]
  for (let i = 0; i < n; i++) {
    const s = start + i
    P[i * 3] = pos.getX(s)
    P[i * 3 + 1] = pos.getY(s)
    P[i * 3 + 2] = pos.getZ(s)
    if (nor) {
      N[i * 3] = nor.getX(s)
      N[i * 3 + 1] = nor.getY(s)
      N[i * 3 + 2] = nor.getZ(s)
    }
    if (uv) {
      U[i * 2] = uv.getX(s)
      U[i * 2 + 1] = uv.getY(s)
    }
    U1[i * 2] = U[i * 2] * rx
    U1[i * 2 + 1] = U[i * 2 + 1] * ry
    C[i * 3] = material.color.r
    C[i * 3 + 1] = material.color.g
    C[i * 3 + 2] = material.color.b
    // the wash is read at the piece's own local position, so keep that before the piece is moved
    L[i * 3] = P[i * 3]
    L[i * 3 + 1] = P[i * 3 + 1]
    L[i * 3 + 2] = P[i * 3 + 2]
    W[i * 3] = bake.washOffset[0]
    W[i * 3 + 1] = bake.washOffset[1]
    W[i * 3 + 2] = bake.wash
  }
  out.setAttribute('position', new BufferAttribute(P, 3))
  out.setAttribute('normal', new BufferAttribute(N, 3))
  out.setAttribute('uv', new BufferAttribute(U, 2))
  out.setAttribute('uv1', new BufferAttribute(U1, 2))
  out.setAttribute('color', new BufferAttribute(C, 3))
  out.setAttribute('aLocal', new BufferAttribute(L, 3))
  out.setAttribute('aWash', new BufferAttribute(W, 3))
  out.applyMatrix4(toRoot)
  if (toRoot.determinant() < 0) {
    // a mirrored piece turns its triangles inside out: restore the winding
    for (const name of Object.keys(out.attributes)) {
      const a = out.getAttribute(name) as BufferAttribute
      const k = a.itemSize
      for (let t = 0; t < n; t += 3) {
        for (let c = 0; c < k; c++) {
          const v1 = a.array[(t + 1) * k + c]
          a.array[(t + 1) * k + c] = a.array[(t + 2) * k + c]
          a.array[(t + 2) * k + c] = v1
        }
      }
    }
  }
  return out
}

/** What must be equal for two pieces to share one merged mesh. */
function recipeKey(mesh: Mesh, m: MeshStandardMaterial): string {
  const b = m.userData.bake as PaperBake
  return [
    m.map?.uuid ?? '-',
    m.roughness,
    m.metalness,
    m.emissive.getHex(),
    m.emissiveIntensity,
    m.flatShading ? 1 : 0,
    m.side,
    b.repeat ? 'g' + m.bumpScale : 'n',
    b.roughness ? 'r' : '-',
    mesh.castShadow ? 'c' : '-',
    mesh.receiveShadow ? 'v' : '-',
    mesh.renderOrder,
    mesh.layers.mask,
    mesh.frustumCulled ? 1 : 0,
  ].join('|')
}

export interface BakeResult {
  /** Meshes before and after. */
  before: number
  after: number
}

/**
 * Folds the still paper pieces under `root` into a few merged meshes, which become children of `root`, in `root`'s own space.
 * Call it once, after the assembly is built and before it is added to the scene. Everything else under `root` is left alone.
 */
export function bakeStatic(root: Object3D): BakeResult {
  if (!bakingOn()) return { before: 0, after: 0 }
  let before = 0
  root.traverse((o) => {
    if ((o as Mesh).isMesh) before++
  })
  const materials = new Map<string, MeshStandardMaterial>()
  root.updateMatrixWorld(true)
  const inverse = new Matrix4().copy(root.matrixWorld).invert()
  const meshes: Mesh[] = []
  root.traverse((o) => {
    if (o !== root && bakeable(o)) meshes.push(o)
  })

  const buckets = new Map<string, { runs: BufferGeometry[]; material: MeshStandardMaterial; sample: Mesh }>()
  for (const mesh of meshes) {
    const geometry = mesh.geometry as BufferGeometry
    const source = geometry.index ? geometry.toNonIndexed() : geometry
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    const toRoot = new Matrix4().multiplyMatrices(inverse, mesh.matrixWorld)
    const groups = geometry.groups.length ? geometry.groups : [{ start: 0, count: source.getAttribute('position').count, materialIndex: 0 }]
    for (const grp of groups) {
      const from = mats[grp.materialIndex ?? 0] as MeshStandardMaterial
      // an indexed geometry's groups count indices, which toNonIndexed has turned into vertices one for one
      const run = bakedRun(source, grp.start, grp.count, from, toRoot)
      const key = recipeKey(mesh, from)
      let b = buckets.get(key)
      if (!b) {
        b = { runs: [], material: bakedMaterial(materials, key, from, from.userData.bake as PaperBake), sample: mesh }
        buckets.set(key, b)
      }
      b.runs.push(run)
    }
    if (source !== geometry) source.dispose()
  }

  for (const [key, b] of buckets) {
    const merged = mergeGeometries(b.runs, false)
    for (const r of b.runs) r.dispose()
    if (!merged) continue
    const out = new Mesh(merged, b.material)
    out.name = 'baked-' + key.split('|').slice(0, 3).join('-')
    out.castShadow = b.sample.castShadow
    out.receiveShadow = b.sample.receiveShadow
    out.renderOrder = b.sample.renderOrder
    out.layers.mask = b.sample.layers.mask
    out.frustumCulled = b.sample.frustumCulled
    root.add(out)
  }

  // the originals are no longer needed
  for (const mesh of meshes) {
    mesh.removeFromParent()
    mesh.geometry.dispose()
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) m.dispose()
  }
  let after = 0
  root.traverse((o) => {
    if ((o as Mesh).isMesh) after++
  })
  return { before, after }
}

/** Whether a mesh can swap its own materials for shared ones: paper, plain, and made of plain triangles. */
function sharable(o: Object3D): o is Mesh {
  const m = o as Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean }
  if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.userData.noBake) return false
  const g = m.geometry as BufferGeometry
  if (!g.getAttribute('position') || g.index || g.getAttribute('color') || g.morphAttributes?.position) return false
  if (m.customDepthMaterial || m.customDistanceMaterial) return false
  const mats = Array.isArray(m.material) ? m.material : [m.material]
  return mats.every((x) => paperMaterial(x) && !x.userData.baked && !x.transparent && x.opacity === 1 && !x.vertexColors && !x.alphaMap && !x.normalMap && !x.emissiveMap)
}

/**
 * For pieces that move: every mesh keeps its own geometry and its own place in the hierarchy, but the pieces that share a paper
 * recipe now share one material. The renderer sorts draws by material and skips the per-material setup between neighbours, which is
 * most of what they cost. The same per-piece variation as in bakeStatic goes into the piece's own vertices.
 *
 * A mesh whose shape is swapped for another later (the eyelids in a blink) must set userData.noBake: only the shape it has now is
 * given that vertex data, and the others would draw black.
 */
export function shareMaterials(root: Object3D): { meshes: number; materialsBefore: number; materialsAfter: number } {
  if (!bakingOn()) return { meshes: 0, materialsBefore: 0, materialsAfter: 0 }
  const shared = new Map<string, MeshStandardMaterial>()
  const before = new Set<Material>()
  let meshes = 0
  root.traverse((o) => {
    if (!sharable(o)) return
    meshes++
    const geometry = o.geometry as BufferGeometry
    const count = geometry.getAttribute('position').count
    const pos = geometry.getAttribute('position')
    const uv = geometry.getAttribute('uv')
    const arr = Array.isArray(o.material) ? o.material : [o.material]
    const groups = geometry.groups.length ? geometry.groups : [{ start: 0, count, materialIndex: 0 }]
    const U1 = new Float32Array(count * 2)
    const C = new Float32Array(count * 3)
    const L = new Float32Array(count * 3)
    const W = new Float32Array(count * 3)
    const next: Material[] = arr.slice()
    for (const g of groups) {
      const from = arr[g.materialIndex ?? 0] as MeshStandardMaterial
      const bake = from.userData.bake as PaperBake
      const [rx, ry] = bake.repeat ?? [1, 1]
      for (let i = g.start; i < g.start + g.count; i++) {
        U1[i * 2] = (uv ? uv.getX(i) : 0) * rx
        U1[i * 2 + 1] = (uv ? uv.getY(i) : 0) * ry
        C[i * 3] = from.color.r
        C[i * 3 + 1] = from.color.g
        C[i * 3 + 2] = from.color.b
        L[i * 3] = pos.getX(i)
        L[i * 3 + 1] = pos.getY(i)
        L[i * 3 + 2] = pos.getZ(i)
        W[i * 3] = bake.washOffset[0]
        W[i * 3 + 1] = bake.washOffset[1]
        W[i * 3 + 2] = bake.wash
      }
      before.add(from)
      next[g.materialIndex ?? 0] = bakedMaterial(shared, recipeKey(o, from), from, bake)
    }
    geometry.setAttribute('uv1', new BufferAttribute(U1, 2))
    geometry.setAttribute('color', new BufferAttribute(C, 3))
    geometry.setAttribute('aLocal', new BufferAttribute(L, 3))
    geometry.setAttribute('aWash', new BufferAttribute(W, 3))
    for (const m of arr) if (!next.includes(m)) m.dispose()
    o.material = Array.isArray(o.material) ? next : next[0]
  })
  return { meshes, materialsBefore: before.size, materialsAfter: shared.size }
}
