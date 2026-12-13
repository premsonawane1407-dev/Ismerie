import { Group, type BufferGeometry, type Material, type Mesh } from 'three'
import { cached } from '../art/textures'
import type { PaperSpec } from '../paper/material'
import { bounds, circle, ellipse, type Poly, type Pt } from '../paper/shapes'
import { almond, almondBottom, almondTop, mirrorPath, rotatePoly, shift, smooth, smoothClosed, stroke } from './curves'
import { cut, fine } from './make'
import { paintFacePlate, paintIris } from './paintFace'
import { BROW_Y, COL, EYE, EXPRESSIONS, PX, type ExprValues, type MouthId } from './spec'

/**
 * The head plate: a heart-shaped face (wide across the cheekbones, tapering to a soft small chin), authored in
 * design-sheet pixels (x right, y up, origin on the eye line) and scaled to metres.
 */
function headOutline(): Poly {
  const half: [number, number][] = [
    [30, 108], [52, 95], [70, 80], [82, 60], [90, 40], [94, 15], [95, 0], [93, -20], [84, -40], [72, -55], [56, -68], [38, -80], [20, -88], [6, -92],
  ]
  const right: Pt[] = half.map(([w, y]): Pt => [w * PX, y * PX])
  const left: Pt[] = right.slice(1, -1).reverse().map(([x, y]): Pt => [-x, y])
  return smoothClosed([...right, ...left], 5)
}

const rotAbout = (p: Poly, a: number, cx: number, cy: number): Poly => shift(rotatePoly(p, a), cx, cy)

interface MouthSpec {
  hw: number
  cL: number
  cR: number
  tu: number
  tl: number
  open: number
}

const MOUTH_SPEC: Record<Exclude<MouthId, 'o'>, MouthSpec> = {
  smile: { hw: 0.0235, cL: 0.0048, cR: 0.0074, tu: 0.0056, tl: 0.0068, open: 0 },
  smirk: { hw: 0.0215, cL: 0.0015, cR: 0.0086, tu: 0.0052, tl: 0.0064, open: 0 },
  neutral: { hw: 0.02, cL: 0.0004, cR: 0.0004, tu: 0.005, tl: 0.0062, open: 0 },
  pursed: { hw: 0.0135, cL: -0.001, cR: -0.001, tu: 0.0058, tl: 0.007, open: 0 },
  openSmile: { hw: 0.025, cL: 0.0085, cR: 0.0085, tu: 0.0046, tl: 0.0062, open: 0.015 },
}

function mouthPolys(m: MouthSpec) {
  const n = 28
  const upTop: Pt[] = []
  const upBot: Pt[] = []
  const loTop: Pt[] = []
  const loBot: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const s = -1 + (2 * i) / n
    const x = s * m.hw
    const k = Math.max(0, 1 - s * s)
    const yc = (x < 0 ? m.cL : m.cR) * s * s
    const cupid = 0.0017 * Math.exp(-Math.pow(s * 6, 2))
    upTop.push([x, yc + m.tu * Math.pow(k, 0.7) - cupid])
    upBot.push([x, yc])
    loTop.push([x, yc - m.open * Math.pow(k, 0.8)])
    loBot.push([x, yc - m.open * Math.pow(k, 0.8) - m.tl * Math.pow(k, 0.75)])
  }
  const lips: Poly = [...upTop, ...loBot.slice().reverse().slice(1, -1)]
  const hole: Poly | null = m.open > 0 ? [...upBot, ...loTop.slice().reverse().slice(1, -1)] : null
  const teeth: Poly | null =
    m.open > 0
      ? [
          ...upBot.map(([x, y]): Pt => [x * 0.94, y - 0.0005]),
          ...upBot
            .slice()
            .reverse()
            .map(([x, y], i, a): Pt => {
              const s = -1 + (2 * (a.length - 1 - i)) / n
              return [x * 0.94, y - 0.0005 - 0.0046 * Math.pow(Math.max(0, 1 - s * s), 0.5)]
            }),
        ]
      : null
  return { lips, hole, teeth, line: upBot }
}

export interface FaceRig {
  group: Group
  /** `dt` is the time since the last call, for faces that change by stages (the textured librarian's). */
  setExpression: (e: ExprValues, blink?: number, dt?: number) => void
}

interface EyeParts {
  lid: Group
  lidMesh: Mesh
  lashMesh: Mesh
  lashShapes: BufferGeometry[]
  iris: Mesh
  /** Which cut lid shape is showing, 0 (closed) to LID_STEPS (open). */
  q: number
}

/**
 * The lid and lash line are cut paper in a few stages, open to closed, and the right one is swapped in as the eye
 * blinks: stop-motion, like the rest of the show. Their edge flattens as it comes down and settles on the lower
 * lid line, the way a real lid does, which a single piece sliding down could not do.
 */
const LID_STEPS = 8
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Height of the lid's lower edge across the eye, from the open almond top (o = 1) to the lower lid line (o = 0). */
function lidEdge(x: number, o: number): number {
  const s = (2 * x) / EYE.w
  if (Math.abs(s) >= 1) return 0
  const k = Math.pow(1 - s * s, 0.85)
  return EYE.hTop * k * o - (EYE.hBot + 0.0004) * k * (1 - o)
}

/** A crescent of eyeshadowed lid, from its moving edge up to a fixed fold above the eye. */
function lidOutline(q: number): Poly {
  const o = q / LID_STEPS
  const wl = EYE.w / 2 + 0.005
  const bottom: Pt[] = []
  const top: Pt[] = []
  for (let i = 0; i <= 24; i++) {
    const x = -wl + (2 * wl * i) / 24
    bottom.push([x, lidEdge(x, o)])
  }
  for (let i = 24; i >= 0; i--) {
    const a = (i / 24) * Math.PI
    top.push([-wl * Math.cos(a), (EYE.hTop + 0.011) * Math.sin(a)])
  }
  return [...bottom, ...top.slice(1, -1)]
}

/** The liner: bold along the lid, tapering to a sharp winged tip beyond the outer corner. Drawn for the right eye. */
function lashOutline(q: number, side: 1 | -1): Poly {
  const o = q / LID_STEPS
  const edge = almondTop(EYE.w, EYE.hTop).map(([x]): Pt => [x, lidEdge(x, o) + 0.0011 * o])
  const path: Pt[] = [...edge, [EYE.w / 2 + 0.005, lerp(-0.0003, 0.0032, o)], [EYE.w / 2 + 0.0135, lerp(0.003, 0.0098, o)]]
  const pts = smooth(side > 0 ? path : mirrorPath(path), 3)
  return stroke(pts, (t) => {
    const base = 0.0017 + 0.0031 * Math.pow(Math.sin(Math.PI * Math.min(1, t)), 0.7) * (0.45 + 0.55 * t)
    const tip = t > 0.88 ? Math.pow(Math.max(0.04, (1 - t) / 0.12), 0.8) : 1
    const head = t < 0.06 ? 0.35 + 0.65 * (t / 0.06) : 1
    return base * tip * head
  })
}

/** Cuts one shape per stage and keeps only the geometry, so a single mesh can swap between them. */
function shapeSet(make: (q: number) => Poly, paper: PaperSpec): BufferGeometry[] {
  const tmp = new Group()
  return Array.from({ length: LID_STEPS + 1 }, (_, q) => {
    const m = cut(tmp, { name: 'stage', outline: make(q), paper, t: 0.0015, wob: 0, cast: false })
    for (const mat of ([] as Material[]).concat(m.material)) mat.dispose()
    return m.geometry
  })
}

/**
 * The head stack, seen from the audience (origin at the centre of the face plate). Everything is a separate
 * cut piece at its own depth, so turning the head shows real parallax between hair, face, brows and nose.
 * The eyes sit behind two almond windows cut in the plate, so lids and gaze move behind and over them.
 */
export function buildFace(): FaceRig {
  const g = new Group()
  g.name = 'head-stack'
  const hs = headOutline()
  const hb = bounds(hs)

  // eye windows in the plate (right eye is the audience's right: outer corner is up and outward)
  const eyeHole = (s: number) => rotAbout(almond(EYE.w, EYE.hTop, EYE.hBot), s * EYE.tilt, s * EYE.x, EYE.y)
  const plateMap = cached('face-plate', () => paintFacePlate({ minX: hb.minX, maxY: hb.maxY, w: hb.w, h: hb.h }))
  cut(g, {
    name: 'face-plate',
    outline: hs,
    holes: [eyeHole(-1), eyeHole(1)],
    paper: { color: '#ffffff', map: plateMap, roughness: 0.82, wash: 0.05, grain: 0.35, core: '#e6c9aa', seed: 9 },
    z: 0,
    wob: 0.0004,
    seed: 9,
  })

  // eyes: sclera and iris are recessed behind the plate; lid and lashes slide over it
  const irisMap = cached('iris', () => paintIris())
  const eyes: Record<'L' | 'R', EyeParts> = {} as Record<'L' | 'R', EyeParts>
  const lidPaper = fine(COL.skinLid, 13, { wash: 0.06 })
  const lashPaper = fine(COL.lash, 14)
  const lidShapes = shapeSet(lidOutline, lidPaper)
  for (const [side, s] of [['L', -1], ['R', 1]] as const) {
    const eye = new Group()
    eye.name = `eye-${side}`
    eye.position.set(s * EYE.x, EYE.y, 0)
    eye.rotation.z = s * EYE.tilt
    g.add(eye)

    cut(eye, { name: 'sclera', outline: almond(EYE.w * 1.3, EYE.hTop * 1.9, EYE.hBot * 1.9), paper: fine(COL.sclera, 11, { wash: 0.02 }), z: -0.0075, t: 0.0015, wob: 0, cast: false, recv: false })
    const iris = cut(eye, { name: 'iris', outline: circle(0, 0.0008, EYE.irisR, 32), paper: { color: '#ffffff', map: irisMap, roughness: 0.55, grain: 0, wash: 0, seed: 12 }, z: -0.0052, t: 0.0015, wob: 0, cast: false, recv: false })

    const lid = new Group()
    lid.name = 'lid'
    lid.position.z = 0.0045
    eye.add(lid)
    const lidMesh = cut(lid, { name: 'lid-shape', outline: lidOutline(LID_STEPS), paper: lidPaper, t: 0.0015, wob: 0, cast: false })
    lidMesh.geometry.dispose()
    lidMesh.geometry = lidShapes[LID_STEPS]
    // the blink swaps this mesh's shape for the other stages, which have none of the data material sharing adds to a piece's own
    // shape: so it keeps its own material (see shareMaterials in paper/bake.ts)
    lidMesh.userData.noBake = true
    const lashShapes = shapeSet((q) => lashOutline(q, s), lashPaper)
    const lashMesh = cut(lid, { name: 'lashes', outline: lashOutline(LID_STEPS, s), paper: lashPaper, z: 0.001, t: 0.0015, wob: 0, cast: false })
    lashMesh.geometry.dispose()
    lashMesh.geometry = lashShapes[LID_STEPS]
    lashMesh.userData.noBake = true
    eyes[side] = { lid, lidMesh, lashMesh, lashShapes, iris, q: LID_STEPS }

    // lower lash line stays put
    const lower = smooth(almondBottom(EYE.w, EYE.hBot).map(([x, y]): Pt => [x, y - 0.0004]), 2)
    cut(eye, { name: 'lower-lashes', outline: stroke(lower, (t) => 0.0009 + 0.0012 * Math.sin(Math.PI * t)), paper: fine('#5a3a2c', 15), z: 0.0028, t: 0.0012, wob: 0, cast: false })
  }

  // brows: bold, dark arches, thick toward the nose, peaking past the middle and tapering to a fine tail
  const browPath: Pt[] = [
    [-0.0282, -0.0018],
    [-0.0128, 0.0018],
    [0.0055, 0.0036],
    [0.021, 0.0009],
    [0.03, -0.0073],
  ]
  const brows: Record<'L' | 'R', Group> = {} as Record<'L' | 'R', Group>
  for (const [side, s] of [['L', -1], ['R', 1]] as const) {
    const grp = new Group()
    grp.name = `brow-${side}`
    grp.position.set(s * EYE.x, BROW_Y, 0.0035)
    g.add(grp)
    // path above is drawn for the right brow: inner end at -x, outer end at +x
    const p = s > 0 ? browPath : mirrorPath(browPath)
    cut(grp, { name: 'brow', outline: stroke(smooth(p, 6), (t) => 0.0115 * (1 - 0.78 * Math.pow(t, 2.2)) + 0.0018), paper: fine(COL.brow, 20 + (s > 0 ? 1 : 0)), t: 0.0015, wob: 0, cast: false })
    brows[side] = grp
  }

  // nose: two stacked layers (shadow and highlight) so it stands proud of the plate
  cut(g, { name: 'nose-shadow', outline: ellipse(0, -0.0322, 0.0098, 0.0072, 24), paper: fine('#e9bfa6', 30, { wash: 0.04 }), z: 0.0065, t: 0.0018, wob: 0, cast: false })
  cut(g, { name: 'nose-bridge', outline: smoothClosed([[0, -0.008], [0.0027, -0.016], [0.0044, -0.0265], [0.0026, -0.0338], [-0.0026, -0.0338], [-0.0044, -0.0265], [-0.0027, -0.016]], 5), paper: fine('#f6dcc7', 31, { wash: 0.04 }), z: 0.0092, t: 0.0018, wob: 0, cast: false })
  for (const sx of [-1, 1]) cut(g, { name: 'nostril', outline: ellipse(0, 0, 0.0014, 0.0009, 10), paper: fine('#c28a74', 32), x: sx * 0.0064, y: -0.0348, z: 0.0105, t: 0.001, wob: 0, cast: false })

  // mouths: each one is its own swappable piece group
  const mouths = {} as Record<MouthId, Group>
  const mouthY = -0.054
  for (const id of ['smile', 'smirk', 'neutral', 'pursed', 'openSmile'] as const) {
    const grp = new Group()
    grp.name = `mouth-${id}`
    grp.position.set(0, mouthY, 0)
    const { lips, hole, teeth, line } = mouthPolys(MOUTH_SPEC[id])
    if (hole) {
      cut(grp, { name: 'mouth-interior', outline: hole, paper: fine(COL.mouthIn, 40), z: 0.0035, t: 0.0015, wob: 0, cast: false })
      if (teeth) cut(grp, { name: 'teeth', outline: teeth, paper: fine(COL.teeth, 41), z: 0.0042, t: 0.0015, wob: 0, cast: false })
      cut(grp, { name: 'lips', outline: lips, holes: [hole], paper: fine(COL.lips, 42, { roughness: 0.5 }), z: 0.0055, t: 0.0015, wob: 0, cast: false })
    } else {
      cut(grp, { name: 'lips', outline: lips, paper: fine(COL.lips, 42, { roughness: 0.5 }), z: 0.0055, t: 0.0015, wob: 0, cast: false })
      cut(grp, { name: 'lip-line', outline: stroke(smooth(line, 2), (t) => 0.0009 + 0.0004 * Math.sin(Math.PI * t)), paper: fine(COL.lipLine, 43), z: 0.0068, t: 0.0012, wob: 0, cast: false })
    }
    g.add(grp)
    mouths[id] = grp
  }
  {
    const grp = new Group()
    grp.name = 'mouth-o'
    grp.position.set(0, mouthY - 0.0035, 0)
    cut(grp, { name: 'mouth-interior', outline: ellipse(0, 0, 0.0066, 0.0092, 20), paper: fine(COL.mouthIn, 44), z: 0.0035, t: 0.0015, wob: 0, cast: false })
    cut(grp, { name: 'lips', outline: ellipse(0, 0, 0.0115, 0.0142, 24), holes: [ellipse(0, 0, 0.0066, 0.0092, 20)], paper: fine(COL.lips, 45, { roughness: 0.5 }), z: 0.0055, t: 0.0015, wob: 0, cast: false })
    g.add(grp)
    mouths.o = grp
  }

  const setMouth = (id: MouthId) => {
    for (const k of Object.keys(mouths) as MouthId[]) mouths[k].visible = k === id
  }
  setMouth('smile')

  const setExpression = (e: ExprValues, blink = 0) => {
    const open = e.open * (1 - blink)
    const q = Math.round(Math.min(1, Math.max(0, open)) * LID_STEPS)
    const wide = Math.max(0, open - 1) * 0.02
    for (const side of ['L', 'R'] as const) {
      const eye = eyes[side]
      if (eye.q !== q) {
        eye.q = q
        eye.lidMesh.geometry = lidShapes[q]
        eye.lashMesh.geometry = eye.lashShapes[q]
      }
      eye.lid.position.y = wide
      eye.iris.position.set(e.gazeX, e.gazeY, eye.iris.position.z)
    }
    brows.L.position.y = BROW_Y + e.browLRaise
    brows.R.position.y = BROW_Y + e.browRRaise
    brows.L.rotation.z = e.browLTilt
    brows.R.rotation.z = -e.browRTilt
    setMouth(e.mouth)
  }
  setExpression(EXPRESSIONS.gentleSmile)

  return { group: g, setExpression }
}
