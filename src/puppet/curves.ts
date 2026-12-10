import type { Poly, Pt } from '../paper/shapes'

/** Uniform Catmull-Rom through the points, with `per` samples per segment. */
export function smooth(pts: Pt[], per = 8): Pt[] {
  const n = pts.length
  if (n < 3) return pts.slice()
  const out: Pt[] = []
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(n - 1, i + 2)]
    for (let j = 0; j < per; j++) {
      const t = j / per
      const t2 = t * t
      const t3 = t2 * t
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  out.push(pts[n - 1])
  return out
}

/** Closed smooth outline: Catmull-Rom that wraps around. */
export function smoothClosed(pts: Pt[], per = 6): Poly {
  const n = pts.length
  const out: Poly = []
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    for (let j = 0; j < per; j++) {
      const t = j / per
      const t2 = t * t
      const t3 = t2 * t
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  return out
}

/** Quadratic Bezier from a through control c to b. */
export function bez2(a: Pt, c: Pt, b: Pt, n = 14): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const u = 1 - t
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]])
  }
  return out
}

/** A tapered stroke along a path; `width(t)` for t in 0..1 gives the full width at that point. */
export function stroke(path: Pt[], width: (t: number) => number): Poly {
  const n = path.length
  const len: number[] = [0]
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
  const total = len[n - 1] || 1
  const left: Pt[] = []
  const right: Pt[] = []
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)]
    const b = path[Math.min(n - 1, i + 1)]
    let tx = b[0] - a[0]
    let ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    tx /= l
    ty /= l
    const w = Math.max(0.0004, width(len[i] / total)) / 2
    left.push([path[i][0] - ty * w, path[i][1] + tx * w])
    right.push([path[i][0] + ty * w, path[i][1] - tx * w])
  }
  return [...left, ...right.reverse()]
}

export const mirrorX = (p: Poly): Poly => p.map(([x, y]): Pt => [-x, y])
export const mirrorPath = (p: Pt[]): Pt[] => p.map(([x, y]): Pt => [-x, y])

export function shift(p: Poly, dx: number, dy: number): Poly {
  return p.map(([x, y]): Pt => [x + dx, y + dy])
}

export function rotatePoly(p: Poly, a: number, cx = 0, cy = 0): Poly {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return p.map(([x, y]): Pt => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c])
}

export function scalePoly(p: Poly, sx: number, sy = sx, cx = 0, cy = 0): Poly {
  return p.map(([x, y]): Pt => [cx + (x - cx) * sx, cy + (y - cy) * sy])
}

/** Almond outline centred on the origin: pointed corners, a fuller upper arc than lower. */
export function almond(w: number, hTop: number, hBot: number, n = 18): Poly {
  const top: Pt[] = []
  const bot: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const s = -1 + (2 * i) / n
    const k = Math.pow(Math.max(0, 1 - s * s), 0.85)
    top.push([(s * w) / 2, hTop * k])
    bot.push([(s * w) / 2, -hBot * k])
  }
  return [...top, ...bot.reverse().slice(1, -1)]
}

/** The upper edge of the almond, left to right, as a path (used for lashes and the lid edge). */
export function almondTop(w: number, hTop: number, n = 18): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const s = -1 + (2 * i) / n
    out.push([(s * w) / 2, hTop * Math.pow(Math.max(0, 1 - s * s), 0.85)])
  }
  return out
}

export function almondBottom(w: number, hBot: number, n = 18): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const s = -1 + (2 * i) / n
    out.push([(s * w) / 2, -hBot * Math.pow(Math.max(0, 1 - s * s), 0.85)])
  }
  return out
}
