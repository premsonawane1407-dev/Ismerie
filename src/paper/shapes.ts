import { Path, Shape, Vector2 } from 'three'
import { loopNoise, type Rng } from './rng'

/** Outlines are plain polylines so they can be wobbled like a hand-cut edge before extrusion. */
export type Pt = [number, number]
export type Poly = Pt[]

export const rect = (x0: number, y0: number, x1: number, y1: number): Poly => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]

export function arcPts(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): Poly {
  const out: Poly = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry])
  }
  return out
}

export function roundRect(x0: number, y0: number, x1: number, y1: number, r: number, seg = 6): Poly {
  const rr = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2)
  return [
    ...arcPts(x1 - rr, y0 + rr, rr, rr, -Math.PI / 2, 0, seg),
    ...arcPts(x1 - rr, y1 - rr, rr, rr, 0, Math.PI / 2, seg),
    ...arcPts(x0 + rr, y1 - rr, rr, rr, Math.PI / 2, Math.PI, seg),
    ...arcPts(x0 + rr, y0 + rr, rr, rr, Math.PI, Math.PI * 1.5, seg),
  ]
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, n = 64): Poly {
  const out: Poly = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry])
  }
  return out
}

export const circle = (cx: number, cy: number, r: number, n = 64): Poly => ellipse(cx, cy, r, r, n)

/** Rectangle with a semicircular top (window, niche, doorway). yTop is the crown of the arch. */
export function arch(x0: number, x1: number, y0: number, yTop: number, n = 40): Poly {
  const rx = (x1 - x0) / 2
  const cx = (x0 + x1) / 2
  const spring = yTop - rx
  return [[x0, y0], [x1, y0], ...arcPts(cx, spring, rx, rx, 0, Math.PI, n)]
}

/** Hanging band with a straight top and a scalloped bottom edge (valance, bunting, pelmet). */
export function scallopBand(x0: number, x1: number, yTop: number, yBottom: number, n: number, depth: number, seg = 10): Poly {
  const out: Poly = []
  const w = (x1 - x0) / n
  for (let i = 0; i < n; i++) {
    const xa = x0 + i * w
    const cx = xa + w / 2
    for (let j = 0; j <= seg; j++) {
      const a = Math.PI + (Math.PI * j) / seg
      out.push([cx + Math.cos(a) * (w / 2), yBottom + Math.sin(a) * depth])
    }
  }
  out.push([x1, yTop], [x0, yTop])
  return out
}

/** Flower-like scalloped disc: a rosette with cusps between the petals. */
export function rosette(cx: number, cy: number, rOuter: number, rInner: number, petals: number, perPetal = 10): Poly {
  const out: Poly = []
  const n = petals * perPetal
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const r = rInner + (rOuter - rInner) * Math.abs(Math.cos((petals * a) / 2))
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  return out
}

export function star(cx: number, cy: number, rOuter: number, rInner: number, points: number, rot = Math.PI / 2): Poly {
  const out: Poly = []
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i / (points * 2)) * Math.PI * 2
    const r = i % 2 === 0 ? rOuter : rInner
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  return out
}

/** A drop that hangs from (cx, cy) down to cy - length: narrow neck, round belly, soft point. */
export function teardrop(cx: number, cy: number, width: number, length: number, n = 20): Poly {
  const half = width / 2
  const right: Poly = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    right.push([cx + half * Math.sin(Math.PI * Math.pow(t, 0.6)), cy - t * length])
  }
  // down the right side, then back up the left side (mirror image, ends excluded)
  const left: Poly = right
    .slice(1, -1)
    .reverse()
    .map(([x, y]): Pt => [2 * cx - x, y])
  return [...right, ...left]
}

export function densify(p: Poly, maxSeg: number): Poly {
  const out: Poly = []
  const n = p.length
  for (let i = 0; i < n; i++) {
    const a = p[i]
    const b = p[(i + 1) % n]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const k = Math.max(1, Math.ceil(len / maxSeg))
    for (let j = 0; j < k; j++) out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k])
  }
  return out
}

/** Pushes every vertex sideways by smooth noise, so straight edges look hand-cut. */
export function wobble(p: Poly, amp: number, r: Rng, wavelength = 0.1): Poly {
  const n = p.length
  if (amp <= 0 || n < 3) return p
  const seg: number[] = []
  let per = 0
  for (let i = 0; i < n; i++) {
    const a = p[i]
    const b = p[(i + 1) % n]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    seg.push(l)
    per += l
  }
  const n1 = loopNoise(r, Math.max(3, per / wavelength))
  const n2 = loopNoise(r, Math.max(5, per / (wavelength * 0.3)))
  const out: Poly = []
  let s = 0
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n]
    const b = p[(i + 1) % n]
    let tx = b[0] - a[0]
    let ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    tx /= l
    ty /= l
    const d = amp * (n1(s / per) * 0.7 + n2(s / per) * 0.3)
    out.push([p[i][0] + ty * d, p[i][1] - tx * d])
    s += seg[i]
  }
  return out
}

export function toShape(outer: Poly, holes: Poly[] = []): Shape {
  const shape = new Shape(outer.map((p) => new Vector2(p[0], p[1])))
  for (const h of holes) shape.holes.push(new Path(h.map((p) => new Vector2(p[0], p[1]))))
  return shape
}

export function bounds(p: Poly) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const [x, y] of p) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY }
}
