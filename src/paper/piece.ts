import { BufferAttribute, ExtrudeGeometry, Mesh } from 'three'
import { createEdgeMaterial, createPaperMaterial, type PaperSpec } from './material'
import { makeRng } from './rng'
import { bounds, densify, toShape, wobble, type Poly } from './shapes'

export interface PieceOpts {
  outline: Poly
  holes?: Poly[]
  /** Card thickness in scene units (metres at miniature scale). */
  thickness?: number
  /** Hand-cut edge wobble amplitude. 0 for machine-straight edges. */
  wobble?: number
  seed?: number
  paper: PaperSpec
  name?: string
  castShadow?: boolean
  receiveShadow?: boolean
  /** Tiny bevel that makes the cut edge catch the light. */
  bevel?: number
}

export interface PieceInfo {
  w: number
  h: number
  minX: number
  minY: number
}

/**
 * Builds one cut-paper piece: an outline extruded to a real thickness, with the painted face and the
 * pale cut edge as separate materials. The mesh is centred on z = 0 (half the card in front, half behind).
 * UVs span the outline's bounding box, so a painted texture maps straight onto the piece.
 */
export function buildPiece(o: PieceOpts): Mesh {
  const rng = makeRng(o.seed ?? 1)
  const amp = o.wobble ?? 0.0022
  const prep = (p: Poly) => (amp > 0 ? wobble(densify(p, 0.03), amp, rng) : p)
  const outer = prep(o.outline)
  const holes = (o.holes ?? []).map(prep)

  const thickness = o.thickness ?? 0.004
  const bevel = o.bevel ?? Math.min(0.0012, thickness * 0.3)
  const geometry = new ExtrudeGeometry(toShape(outer, holes), {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    steps: 1,
    curveSegments: 1,
  })
  geometry.translate(0, 0, -thickness / 2)

  const b = bounds(outer)
  const pos = geometry.getAttribute('position')
  const uv = new BufferAttribute(new Float32Array(pos.count * 2), 2)
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - b.minX) / (b.w || 1), (pos.getY(i) - b.minY) / (b.h || 1))
  }
  geometry.setAttribute('uv', uv)

  const size = { w: b.w, h: b.h }
  const mesh = new Mesh(geometry, [createPaperMaterial(o.paper, size), createEdgeMaterial(o.paper, size)])
  mesh.name = o.name ?? 'piece'
  mesh.castShadow = o.castShadow ?? true
  mesh.receiveShadow = o.receiveShadow ?? true
  const info: PieceInfo = { w: b.w, h: b.h, minX: b.minX, minY: b.minY }
  mesh.userData.piece = info
  return mesh
}
