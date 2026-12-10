import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh } from 'three'
import { createPaperMaterial } from './material'
import { makeRng } from './rng'

export interface PleatOpts {
  /** Surface position for u across (0..1) and v down (0..1). */
  at: (u: number, v: number) => [number, number]
  /** Number of full accordion folds across the sheet. */
  pleats: number
  /** Fold depth in z at (u, v). */
  amp: (u: number, v: number) => number
  rows?: number
  color: string
  seed?: number
  /** Approximate size, used to scale the paper grain. */
  size: { w: number; h: number }
  /** Finer grain for miniature pieces. */
  grainScale?: number
}

/**
 * A single folded sheet of paper with crisp creases (accordion fold). Faceted shading, valleys
 * darkened and ridges lightened, so curtains and valances read as folded card, not smooth cloth.
 */
export function buildPleated(o: PleatOpts): Mesh {
  const r = makeRng(o.seed ?? 1)
  const cols = o.pleats * 2
  const rows = o.rows ?? 12
  const variation = Array.from({ length: o.pleats }, () => 0.85 + r() * 0.3)
  const base = new Color(o.color)
  const positions: number[] = []
  const colors: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let j = 0; j <= rows; j++) {
    const v = j / rows
    for (let i = 0; i <= cols; i++) {
      const u = i / cols
      const s = u * o.pleats
      const k = Math.min(o.pleats - 1, Math.floor(s))
      const f = s - k
      const tri = f < 0.5 ? f * 2 : (1 - f) * 2
      const [x, y] = o.at(u, v)
      positions.push(x, y, o.amp(u, v) * variation[k] * tri)
      const shade = (0.68 + 0.36 * tri) * (1 - 0.16 * v)
      colors.push(base.r * shade, base.g * shade, base.b * shade)
      uvs.push(u, 1 - v)
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i
      const b = a + 1
      const c = a + cols + 1
      const d = c + 1
      indices.push(a, c, b, b, c, d)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geo.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geo.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()

  const mat = createPaperMaterial(
    { color: '#ffffff', vertexColors: true, flatShading: true, side: DoubleSide, roughness: 0.88, wash: 0.1, grainScale: o.grainScale, seed: o.seed ?? 1 },
    o.size,
  )
  const mesh = new Mesh(geo, mat)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}
