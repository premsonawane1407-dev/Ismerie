import { Group } from 'three'
import type { PaperSpec } from '../paper/material'
import { ellipse, type Pt } from '../paper/shapes'
import { solid } from '../theatre/paperSpecs'
import { smooth, smoothClosed, stroke } from './curves'
import { brass, cut } from './make'
import { COL, PX } from './spec'

type PxPt = [number, number]

/** Strip tones: cool plum-browns, so the warm stage light does not turn the hair orange. */
const TONES = ['#2e1c20', '#3a2529', '#47302f', '#553738', '#3a2529', '#62403d']

const hairPaper = (color: string, seed: number): PaperSpec => solid(color, seed, { roughness: 0.62, wash: 0.04, grain: 0.4, core: '#4a3030' })

/** Hair is authored in design-sheet pixels (x right, y up, origin on the eye line) and scaled to metres. */
const P = (x: number, y: number): Pt => [x * PX, y * PX]
const PP = (pts: PxPt[]): Pt[] => pts.map(([x, y]) => P(x, y))
const mir = (pts: PxPt[]): PxPt[] => pts.map(([x, y]) => [-x, y])

/** A small seeded random stream, so every strip is cut the same way each time. */
function stream(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

export interface HairRig {
  group: Group
  /** The curled ends on each side hang from a pivot and sway as secondary motion. */
  lockL: Group
  lockR: Group
}

/** One curled strip of card: a long ribbon that tapers at both ends. `w` is its widest point, in sheet pixels. */
function strip(parent: Group, name: string, pts: PxPt[], w: number, color: string, seed: number, z: number, cast = true, origin: PxPt = [0, 0]) {
  const path = smooth(PP(pts), 8)
  const wm = w * PX
  cut(parent, {
    name,
    outline: stroke(path, (t) => wm * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.97 + 0.015))), 0.55) + 0.0009),
    paper: hairPaper(color, seed),
    x: origin[0] * PX,
    y: origin[1] * PX,
    z,
    t: 0.0013,
    wob: 0.0003,
    seed,
    cast,
  })
}

interface FamilySpec {
  name: string
  /** Outer flow line (the silhouette) and inner flow line (nearest the face); strips are laid between them. */
  outer: PxPt[]
  inner: PxPt[]
  count: number
  width: [number, number]
  seed: number
  z: number
  colors: string[]
  /** Amplitude (sheet px) of the S-wave that ripples along each strip. */
  wave?: number
}

/**
 * A family of fine strips that all flow the same way, each one a blend of the outer and inner flow lines plus a
 * little hand-cut wander, so together they read as many layered paper locks with smooth curves.
 */
function family(g: Group, f: FamilySpec) {
  const r = stream(f.seed)
  for (let i = 0; i < f.count; i++) {
    const k = (i + 0.5) / f.count
    const pts = f.outer.map(([ox, oy], j): PxPt => {
      const [ix, iy] = f.inner[j]
      const wander = j === 0 || j === f.outer.length - 1 ? 1 : 2.6
      const edge = Math.sin((Math.PI * j) / (f.outer.length - 1))
      const wv = (f.wave ?? 0) * edge
      return [
        ox + (ix - ox) * k + (r() - 0.5) * wander + wv * Math.sin(j * 1.7 + i * 0.9),
        oy + (iy - oy) * k + (r() - 0.5) * wander + wv * 0.55 * Math.cos(j * 1.3 + i * 0.8),
      ]
    })
    const w = f.width[0] + (f.width[1] - f.width[0]) * r()
    const c = f.colors[Math.floor(r() * f.colors.length)]
    strip(g, f.name, pts, w, c, f.seed + i, f.z + i * 0.0006)
  }
}

/**
 * A chestnut bob with a deep side part, built from many overlapping curled strips of paper that sweep from the
 * part across the forehead and down to the jaw, where the ends flick outward. It is kept close to the head, so
 * the face never looks swamped. A gold slide sits at the audience-left temple. Origin = the eye line of the plate.
 */
export function buildHair(): HairRig {
  const g = new Group()
  g.name = 'hair'
  const hair = COL.hair

  // the dark mass behind the head: narrow at the crown, swelling a little toward the jaw, with a scalloped lower edge
  const back: PxPt[] = [
    [0, 142], [52, 136], [92, 112], [116, 70], [126, 22], [128, -26], [124, -62], [140, -86], [124, -98], [96, -90], [66, -98], [32, -90], [0, -88],
    [-32, -90], [-66, -98], [-96, -90], [-124, -98], [-140, -86], [-124, -62], [-128, -26], [-126, 22], [-116, 70], [-92, 112], [-52, 136],
  ]
  cut(g, { name: 'hair-back', outline: smoothClosed(PP(back), 6), paper: hairPaper(COL.hairDark, 50), z: -0.016, t: 0.003, wob: 0.0008, seed: 50 })

  // the cap over the forehead: an arch between the hairline and the crown
  const cap: PxPt[] = [
    [-100, 10], [-96, 54], [-72, 82], [-40, 92], [0, 94], [44, 90], [82, 74], [100, 42], [102, 4],
    [138, 28], [130, 84], [102, 122], [56, 142], [0, 146], [-56, 140], [-102, 118], [-132, 80], [-138, 30],
  ]
  cut(g, { name: 'hair-cap', outline: smoothClosed(PP(cap), 5), paper: hairPaper(hair[3], 56), z: 0.01, t: 0.003, wob: 0.0006, seed: 56 })

  // side curtains that frame the face down to the jaw
  const curtainR: PxPt[] = [
    [98, 62], [100, 20], [94, -20], [84, -48], [82, -74], [90, -92], [108, -98], [130, -92], [142, -74], [144, -30], [142, 30], [134, 68], [114, 82],
  ]
  cut(g, { name: 'curtain-R', outline: smoothClosed(PP(curtainR), 5), paper: hairPaper(hair[0], 57), z: 0.0105, t: 0.003, wob: 0.0006, seed: 57 })
  cut(g, { name: 'curtain-L', outline: smoothClosed(PP(mir(curtainR).reverse()), 5), paper: hairPaper(hair[0], 58), z: 0.0105, t: 0.003, wob: 0.0006, seed: 58 })

  // the big sweep to the audience's right of the part: outer strips first, so the ones nearest the face sit on top
  family(g, {
    name: 'strip-R',
    outer: [[-34, 124], [8, 144], [56, 140], [98, 114], [122, 72], [130, 24], [124, -24], [124, -58], [134, -80], [148, -88]],
    inner: [[-46, 102], [-14, 118], [28, 116], [62, 100], [86, 68], [94, 34], [97, -8], [98, -46], [102, -74], [112, -88]],
    count: 12,
    width: [11, 16],
    seed: 300,
    z: 0.0115,
    wave: 5,
    colors: TONES,
  })

  // the crown: a few long waves that rise from the part and roll over the top
  family(g, {
    name: 'wave-top',
    outer: [[-62, 98], [-34, 138], [14, 150], [70, 138], [112, 102]],
    inner: [[-54, 92], [-22, 120], [22, 130], [66, 118], [100, 90]],
    count: 6,
    width: [12, 17],
    seed: 340,
    z: 0.0195,
    wave: 3,
    colors: TONES,
  })

  // to the audience's left of the part: shorter, falling toward the temple and the jaw
  family(g, {
    name: 'strip-L',
    outer: [[-38, 120], [-84, 116], [-114, 84], [-128, 34], [-124, -24], [-124, -58], [-134, -80], [-148, -88]],
    inner: [[-44, 98], [-72, 92], [-94, 60], [-98, 14], [-97, -44], [-98, -72], [-104, -84], [-112, -90]],
    count: 9,
    width: [11, 16],
    seed: 360,
    z: 0.0115,
    wave: 5,
    colors: TONES,
  })

  // fine lighter highlights along the crests of the waves
  const hl = stream(77)
  const highlights: PxPt[][] = [
    [[-24, 120], [16, 140], [64, 130], [104, 98], [120, 56]],
    [[-8, 108], [34, 118], [72, 100], [94, 64], [98, 18]],
    [[-50, 108], [-18, 126], [6, 134]],
    [[104, 90], [120, 40], [120, -10], [122, -52]],
    [[-96, 92], [-114, 50], [-116, 0], [-118, -52]],
    [[40, 134], [86, 122], [110, 90]],
  ]
  highlights.forEach((pts, i) => strip(g, 'wave-light', pts.map(([x, y]): PxPt => [x + (hl() - 0.5) * 2, y + (hl() - 0.5) * 2]), 3.5 + hl() * 2.5, '#6b4742', 90 + i, 0.0236 + i * 0.0002, false))

  // the lower locks: short curls that flick outward at the jaw
  const locks: { pts: PxPt[]; w: number; c: number }[] = [
    { pts: [[110, -26], [126, -52], [138, -76], [130, -94], [112, -92]], w: 18, c: 1 },
    { pts: [[94, -40], [108, -64], [112, -84], [98, -98]], w: 16, c: 3 },
    { pts: [[-110, -26], [-126, -52], [-138, -76], [-130, -94], [-112, -92]], w: 18, c: 1 },
    { pts: [[-94, -40], [-108, -64], [-112, -84], [-98, -98]], w: 16, c: 3 },
  ]
  locks.forEach((s, i) => strip(g, 'lock', s.pts, s.w, TONES[s.c + 1], 120 + i, 0.0196 + i * 0.0004))

  // curled ends, hung from a pivot so they can sway
  const curl = (side: 1 | -1, seed: number): Group => {
    const lk = new Group()
    lk.name = side > 0 ? 'curl-R' : 'curl-L'
    lk.position.set(side * 134 * PX, -62 * PX, 0.02)
    const path: PxPt[] = [[0, 0], [side * 6, -22], [side * 2, -42], [side * -16, -54]]
    strip(lk, 'curl', path, 24, TONES[3], seed, 0, true)
    g.add(lk)
    return lk
  }

  // the gold slide at the audience-left temple (the character's right)
  cut(g, {
    name: 'hair-slide',
    outline: ellipse(0, 0, 0.0185, 0.0056, 22),
    holes: [ellipse(0, 0, 0.0124, 0.0022, 16)],
    paper: brass(54),
    x: -94 * PX,
    y: 53 * PX,
    z: 0.026,
    rz: -0.55,
    t: 0.0018,
    wob: 0,
    cast: false,
  })

  return { group: g, lockL: curl(-1, 110), lockR: curl(1, 111) }
}
