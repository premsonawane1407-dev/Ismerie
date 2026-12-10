import { Group, type Mesh, type Object3D } from 'three'
import { buildPiece, type PieceOpts } from './piece'
import { arch, circle, rect, type Poly } from './shapes'

export interface Place {
  x?: number
  y?: number
  z?: number
  rx?: number
  ry?: number
  rz?: number
}

export function place<T extends Object3D>(o: T, p: Place): T {
  o.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0)
  o.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)
  return o
}

/** Build a paper piece and put it in place in one call. */
export function piece(opts: PieceOpts, at: Place = {}): Mesh {
  return place(buildPiece(opts), at)
}

export function group(name: string, ...children: Object3D[]): Group {
  const g = new Group()
  g.name = name
  for (const c of children) g.add(c)
  return g
}

/** Teeth hanging from a bar: dentil moulding, comb, fringe base. Outline is counter-clockwise. */
export function comb(x0: number, x1: number, yBottom: number, yTop: number, barH: number, teeth: number, duty = 0.55): Poly {
  const out: Poly = []
  const pitch = (x1 - x0) / teeth
  const tw = pitch * duty
  const yBar = yTop - barH
  for (let i = 0; i < teeth; i++) {
    const xa = x0 + i * pitch + (pitch - tw) / 2
    out.push([xa, yBar], [xa, yBottom], [xa + tw, yBottom], [xa + tw, yBar])
  }
  out.push([x1, yBar], [x1, yTop], [x0, yTop], [x0, yBar])
  return out
}

/**
 * Fringe along a curve: teeth hang straight down from a thin bar that follows the curve `at(t)`, t in 0..1.
 * One outline, so a whole fringe is a single cut piece.
 */
export function fringeAlong(at: (t: number) => [number, number], teeth: number, bar: number, len: number, duty = 0.55): Poly {
  const out: Poly = []
  const steps = Math.max(8, teeth)
  for (let i = 0; i <= steps; i++) out.push(at(i / steps))
  const [xe, ye] = at(1)
  out.push([xe, ye - bar])
  for (let k = teeth - 1; k >= 0; k--) {
    const ta = (k + (1 - duty) / 2) / teeth
    const tb = (k + 1 - (1 - duty) / 2) / teeth
    const [xa, ya] = at(ta)
    const [xb, yb] = at(tb)
    out.push([xb, yb - bar], [xb, yb - bar - len], [xa, ya - bar - len], [xa, ya - bar])
  }
  const [xs, ys] = at(0)
  out.push([xs, ys - bar])
  return out
}

export { arch, circle, rect }
