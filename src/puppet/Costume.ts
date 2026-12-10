import { Group } from 'three'
import { cached } from '../art/textures'
import { circle, ellipse, rect, type Poly, type Pt } from '../paper/shapes'
import { solid } from '../theatre/paperSpecs'
import { mirrorX, smooth, smoothClosed, stroke } from './curves'
import { brass, cut, fine } from './make'
import { paintPleat } from './paintSkirt'
import { COL, DIM, HAND_POSES, ZT, type HandPose } from './spec'

export interface ArmRig {
  shoulder: Group
  elbow: Group
  hands: Record<HandPose, Group>
}

export interface LegRig {
  hip: Group
  knee: Group
  ankle: Group
}

export interface BodyRig {
  armL: ArmRig
  armR: ArmRig
  legL: LegRig
  legR: LegRig
  /** Skirt panels, left to right as the audience sees them; each hinges at the waist. */
  panels: Group[]
}

const blouse = (seed: number) => solid(COL.blouse, seed, { roughness: 0.88, wash: 0.1, core: '#d9ceb2' })
const lace = (seed: number) => solid(COL.lace, seed, { roughness: 0.92, wash: 0.05, core: '#e3d9bf', grain: 0.6 })
const cloth = (color: string, seed: number) => solid(color, seed, { roughness: 0.78, wash: 0.04, core: '#a88a78' })
const stocking = (seed: number) => solid(COL.stocking, seed, { roughness: 0.7, wash: 0.06, core: '#e2c8b0' })
const skin = (seed: number) => fine(COL.skin, seed, { wash: 0.06, core: '#e6c9aa', grain: 0.3 })
const skinArm = (seed: number) => fine(COL.skinArm, seed, { wash: 0.06, core: '#e6c9aa', grain: 0.3 })

/** A flat strip of lace with a straight lower edge and a scalloped upper edge. */
function scallopTop(x0: number, x1: number, yBase: number, baseH: number, depth: number, n: number, steps = 54): Poly {
  const out: Poly = [[x0, yBase]]
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    out.push([x0 + (x1 - x0) * u, yBase + baseH + depth * Math.abs(Math.sin(Math.PI * n * u))])
  }
  out.push([x1, yBase])
  return out
}

/* ------------------------------------------------------------------ torso */

function buildTorso(torso: Group) {
  // blouse body, nipped in at the waist (it shows at the sleeves, the collar and the V of the waistcoat)
  const bl: Pt[] = [
    [0, 0.175], [0.042, 0.16], [0.086, 0.138], [0.088, 0.12], [0.08, 0.095], [0.064, 0.05], [0.057, 0], [0.062, -0.03], [0.064, -0.07], [0, -0.075],
    [-0.064, -0.07], [-0.062, -0.03], [-0.057, 0], [-0.064, 0.05], [-0.08, 0.095], [-0.088, 0.12], [-0.086, 0.138], [-0.042, 0.16],
  ]
  cut(torso, { name: 'blouse', outline: smoothClosed(bl, 4), paper: blouse(200), z: 0, t: 0.003, wob: 0.0008, seed: 200 })

  // pin-tucked placket down the front, with tiny pearl buttons
  for (const [i, x] of [-0.026, -0.017, -0.008, 0.008, 0.017, 0.026].entries()) {
    const yEnd = 0.071 + (Math.abs(x) / 0.034) * 0.086 + 0.004
    cut(torso, { name: 'pintuck', outline: stroke([[x, 0.146], [x, yEnd]], () => 0.0009), paper: fine('#c9bb9a', 205 + i), z: 0.0042, t: 0.0008, wob: 0, cast: false })
  }
  for (const [i, y] of [0.138, 0.121, 0.104, 0.087].entries()) {
    cut(torso, { name: 'placket-button', outline: circle(0, y, 0.0024, 10), paper: fine('#f6eedc', 209 + i, { roughness: 0.5 }), z: 0.0055, t: 0.001, wob: 0, cast: false })
  }

  // slender neck
  cut(torso, { name: 'neck', outline: [[-0.0145, 0.17], [0.0145, 0.17], [0.0132, 0.24], [-0.0132, 0.24]], paper: skin(201), z: ZT.neck, t: 0.003, wob: 0.0004, seed: 201 })

  // high stand collar with a scalloped lace trim along the top edge
  const collar: Poly = [[-0.043, 0.152], [-0.02, 0.147], [0.02, 0.147], [0.043, 0.152], [0.037, 0.1815], [-0.037, 0.1815]]
  cut(torso, { name: 'collar', outline: collar, paper: blouse(202), z: ZT.collar, t: 0.003, wob: 0.0005, seed: 202 })
  cut(torso, { name: 'collar-lace', outline: scallopTop(-0.037, 0.037, 0.1795, 0.0014, 0.0042, 9), paper: lace(203), z: ZT.collar + 0.0012, t: 0.0018, wob: 0.0002, seed: 203, cast: false })

  // oval gold cameo brooch at the throat
  cut(torso, { name: 'cameo-rim', outline: ellipse(0, 0.1475, 0.0108, 0.0138, 22), paper: brass(215), z: ZT.collar + 0.005, t: 0.002, wob: 0, cast: false })
  cut(torso, { name: 'cameo', outline: ellipse(0, 0.1475, 0.0078, 0.0106, 20), paper: fine('#efe0c6', 216, { roughness: 0.5 }), z: ZT.collar + 0.0068, t: 0.0015, wob: 0, cast: false })
  cut(torso, { name: 'cameo-head', outline: ellipse(0, 0.1505, 0.0029, 0.0036, 12), paper: fine('#b07a68', 217), z: ZT.collar + 0.0082, t: 0.001, wob: 0, cast: false })
  cut(torso, { name: 'cameo-bust', outline: ellipse(0, 0.1425, 0.0052, 0.0028, 12), paper: fine('#b07a68', 218), z: ZT.collar + 0.0082, t: 0.001, wob: 0, cast: false })

  // waistcoat: a fitted bodice with a V neckline, a broad, gently lifted bust that curves smoothly in to the
  // waist and out again over a flared peplum, ending in a deep pointed V at the front.
  // Two fronts; the audience's-left front overlaps the other at the centre.
  const side = smooth(
    [[0.066, 0.152], [0.0715, 0.136], [0.0785, 0.115], [0.0805, 0.095], [0.0765, 0.072], [0.068, 0.046], [0.0615, 0.022], [0.0595, 0], [0.0625, -0.014], [0.0685, -0.026], [0.0735, -0.034]],
    7,
  )
  const frontR: Poly = [[0, 0.071], [0.034, 0.157], ...side, [0.062, -0.043], [0.04, -0.055], [0.02, -0.065], [0, -0.071]]
  const frontL: Poly = mirrorX(frontR).map(([x, y]): Pt => [Math.abs(x) < 0.0035 ? 0.011 : x, y])
  cut(torso, { name: 'waistcoat-R', outline: frontR, paper: cloth(COL.waistcoat, 220), z: ZT.waistcoat, t: 0.003, wob: 0.0007, seed: 220 })
  cut(torso, { name: 'waistcoat-L', outline: frontL, paper: cloth(COL.waistcoat, 221), z: ZT.waistcoatL, t: 0.003, wob: 0.0007, seed: 221 })
  for (const s of [-1, 1]) {
    const z = s > 0 ? ZT.waistcoat : ZT.waistcoatL
    // princess seams that run from the shoulder over the bust to the waist, and a slanted welt pocket
    cut(torso, { name: 'seam', outline: stroke(smooth([[s * 0.058, 0.142], [s * 0.054, 0.1], [s * 0.047, 0.06], [s * 0.043, 0.02], [s * 0.044, -0.03]], 6), () => 0.0009), paper: fine(COL.waistcoatDeep, 222 + s), z: z + 0.002, t: 0.0008, wob: 0, cast: false })
    cut(torso, { name: 'pocket-welt', outline: rect(-0.011, -0.0018, 0.011, 0.0018), paper: fine(COL.waistcoatDeep, 224 + s), x: s * 0.046, y: -0.019, z: z + 0.0025, rz: s * 0.2, t: 0.0012, wob: 0, cast: false })
  }
  for (const [i, y] of [0.038, 0.016, -0.006, -0.028].entries()) {
    cut(torso, { name: 'button', outline: circle(0.0045, y, 0.006, 14), paper: brass(230 + i), z: ZT.button, t: 0.002, wob: 0, cast: false })
    cut(torso, { name: 'button-eye', outline: circle(0.0045, y, 0.0022, 10), paper: fine(COL.brassDark, 235 + i), z: ZT.button + 0.0012, t: 0.001, wob: 0, cast: false })
  }
}

/* ------------------------------------------------------------------ hands */

interface Fin {
  x: number
  ang: number
  len: number
}

const PALM = { w: 0.025, h: 0.029, fw: 0.006 }

function handOutline(fingers: Fin[]): Poly {
  const hw = PALM.w / 2
  const out: Poly = [[-0.0095, 0], [0.0095, 0], [hw, -0.011], [hw, -PALM.h]]
  for (const f of [...fingers].reverse()) {
    const dx = Math.sin(f.ang)
    const dy = -Math.cos(f.ang)
    const nx = Math.cos(f.ang)
    const ny = Math.sin(f.ang)
    const bx = f.x
    const by = -PALM.h
    const hwF = PALM.fw / 2
    const tx = bx + dx * f.len
    const ty = by + dy * f.len
    out.push(
      [bx + nx * hwF, by + ny * hwF],
      [tx + nx * hwF * 0.85, ty + ny * hwF * 0.85],
      [tx + dx * PALM.fw * 0.45, ty + dy * PALM.fw * 0.45],
      [tx - nx * hwF * 0.85, ty - ny * hwF * 0.85],
      [bx - nx * hwF, by - ny * hwF],
    )
  }
  out.push([-hw, -PALM.h], [-hw, -0.011])
  return out
}

const FX = [-0.009, -0.003, 0.003, 0.009]
const HAND_SETS: Record<HandPose, { len: number[]; ang: number[]; thumb: Pt[] }> = {
  relaxed: { len: [0.029, 0.032, 0.03, 0.023], ang: [-0.05, 0, 0.06, 0.14], thumb: [[-0.0105, -0.004], [-0.018, -0.014], [-0.02, -0.024]] },
  open: { len: [0.033, 0.037, 0.034, 0.027], ang: [-0.32, -0.1, 0.1, 0.34], thumb: [[-0.0105, -0.004], [-0.022, -0.012], [-0.031, -0.02]] },
  point: { len: [0.043, 0.013, 0.012, 0.011], ang: [0, 0.08, 0.12, 0.16], thumb: [[-0.0105, -0.004], [-0.015, -0.013], [-0.013, -0.019]] },
  hold: { len: [0.016, 0.017, 0.016, 0.013], ang: [0.1, 0.1, 0.12, 0.15], thumb: [[-0.0105, -0.004], [-0.014, -0.015], [-0.006, -0.022]] },
}

function buildHands(parent: Group, side: -1 | 1): Record<HandPose, Group> {
  const hands = {} as Record<HandPose, Group>
  for (const pose of HAND_POSES) {
    const set = HAND_SETS[pose]
    const g = new Group()
    g.name = `hand-${pose}`
    const fingers = FX.map((x, i): Fin => ({ x, ang: set.ang[i], len: set.len[i] }))
    const palm = handOutline(fingers)
    const thumb = stroke(set.thumb, (t) => 0.0066 - 0.0028 * t)
    // the thumb faces the body: -x on the audience's right arm, mirrored on the left
    cut(g, { name: 'palm', outline: side > 0 ? palm : mirrorX(palm), paper: skinArm(240), t: 0.002, wob: 0.0003, seed: 240 })
    cut(g, { name: 'thumb', outline: side > 0 ? thumb : mirrorX(thumb), paper: skinArm(241), z: 0.0022, t: 0.002, wob: 0.0003, seed: 241 })
    g.visible = pose === 'relaxed'
    parent.add(g)
    hands[pose] = g
  }
  return hands
}

/* ------------------------------------------------------------------- arms */

function buildArm(torso: Group, side: -1 | 1): ArmRig {
  const shoulder = new Group()
  shoulder.name = side < 0 ? 'arm-L' : 'arm-R'
  shoulder.position.set(side * DIM.shoulderX, DIM.shoulderRel, side < 0 ? ZT.armL : ZT.armR)
  shoulder.rotation.order = 'ZXY'
  torso.add(shoulder)

  // a slim ivory sleeve, softly rounded at the shoulder and ending in a rounded edge at the elbow
  const sleeve: Pt[] = [
    [0, 0.017], [0.019, 0.013], [0.0235, 0], [0.0225, -0.03], [0.02, -0.075], [0.0165, -0.112], [0.01, -0.124], [0, -0.127],
    [-0.01, -0.124], [-0.0165, -0.112], [-0.02, -0.075], [-0.0225, -0.03], [-0.0235, 0], [-0.019, 0.013],
  ]
  cut(shoulder, { name: 'sleeve', outline: smoothClosed(sleeve, 5), paper: blouse(250 + side), z: 0, t: 0.003, wob: 0.0007, seed: 250 + side })
  for (const [i, x] of [-0.008, 0.008].entries()) {
    cut(shoulder, { name: 'sleeve-fold', outline: stroke([[x, 0.01], [x * 1.25, -0.05], [x * 0.9, -0.108]], () => 0.0009), paper: fine('#cfc3a6', 252 + i), z: 0.0017, t: 0.0008, wob: 0, cast: false })
  }
  cut(shoulder, { name: 'shoulder-ring', outline: circle(0, 0, 0.0068, 16), paper: fine(COL.brassDark, 254), z: 0.0035, t: 0.0012, wob: 0, cast: false })
  cut(shoulder, { name: 'shoulder-fastener', outline: circle(0, 0, 0.0051, 16), paper: brass(255), z: 0.0052, t: 0.0015, wob: 0, cast: false })

  const elbow = new Group()
  elbow.name = 'elbow'
  elbow.position.set(0, -DIM.upperArm, 0.004)
  shoulder.add(elbow)
  // the forearm is pale peach, slim, and narrows toward the wrist, where an ivory cuff band closes it
  const fore: Pt[] = [[-0.0145, 0.006], [0, 0.01], [0.0145, 0.006], [0.0138, -0.03], [0.0122, -0.07], [0.0108, -0.1], [-0.0108, -0.1], [-0.0122, -0.07], [-0.0138, -0.03]]
  cut(elbow, { name: 'forearm', outline: smoothClosed(fore, 4), paper: skinArm(256 + side), z: 0, t: 0.003, wob: 0.0006, seed: 256 + side })
  cut(elbow, { name: 'elbow-ring', outline: circle(0, 0, 0.0064, 16), paper: fine(COL.brassDark, 258), z: 0.0035, t: 0.0012, wob: 0, cast: false })
  cut(elbow, { name: 'elbow-fastener', outline: circle(0, 0, 0.0048, 16), paper: brass(259), z: 0.0052, t: 0.0015, wob: 0, cast: false })
  cut(elbow, { name: 'cuff', outline: [[-0.0146, -0.077], [0.0146, -0.077], [0.0158, -0.099], [-0.0158, -0.099]], paper: blouse(260 + side), z: 0.0035, t: 0.0025, wob: 0.0003, seed: 260 + side })
  for (const [i, y] of [-0.084, -0.093].entries()) {
    cut(elbow, { name: 'cuff-fold', outline: stroke([[-0.0142, y], [0.0142, y]], () => 0.0007), paper: fine('#cfc3a6', 262 + i), z: 0.0052, t: 0.0008, wob: 0, cast: false })
  }

  const wrist = new Group()
  wrist.position.set(0, -DIM.foreArm + 0.004, -0.001)
  elbow.add(wrist)
  const hands = buildHands(wrist, side)
  return { shoulder, elbow, hands }
}

/* ------------------------------------------------------------------- legs */

/** A Mary Jane in profile, drawn with the toe toward +x, the heel toward -x and the ankle at the origin. */
const SHOE: Pt[] = [
  [-0.015, 0], [-0.0175, -0.02], [-0.0185, -0.036], [-0.0165, -0.0455], [0, -0.047], [0.02, -0.0465], [0.04, -0.045], [0.055, -0.0445],
  [0.0605, -0.039], [0.058, -0.0325], [0.044, -0.029], [0.03, -0.0275], [0.018, -0.022], [0.012, -0.01], [0.012, 0],
]

function buildLeg(pelvis: Group, side: -1 | 1): LegRig {
  const hip = new Group()
  hip.name = side < 0 ? 'leg-L' : 'leg-R'
  hip.position.set(side * DIM.hipX, 0, -0.006)
  hip.rotation.order = 'ZXY'
  pelvis.add(hip)
  cut(hip, { name: 'thigh', outline: [[-0.021, 0], [0.021, 0], [0.018, -DIM.thigh], [-0.018, -DIM.thigh]], paper: stocking(270 + side), t: 0.003, wob: 0.0006, seed: 270 + side })
  // The skirt's cloth over the thigh. It is glued to the leg, so when the knee comes up it comes up too and the thigh is never
  // bare; at rest it hides behind the skirt. Two overlapping strips, with a hem just below the knee.
  for (let k = 0; k < 2; k++) {
    const x0 = k === 0 ? -0.036 : -0.004
    const x1 = k === 0 ? 0.004 : 0.036
    const hem = -(DIM.thigh + 0.03)
    const drop = (x: number) => 0.005 * (1 - Math.pow(x / 0.036, 2))
    cut(hip, {
      name: 'thigh-cloth',
      outline: [[x0, 0.012], [x1, 0.012], [x1 * 1.08, hem + 0.01], [x1 * 1.04, hem - drop(x1)], [(x0 + x1) / 2, hem - drop((x0 + x1) / 2)], [x0 * 1.04, hem - drop(x0)], [x0 * 1.08, hem + 0.01]],
      paper: pleatPaper(60 + k + (side > 0 ? 2 : 0)),
      z: 0.0034 + k * 0.0005,
      t: 0.002,
      wob: 0.0003,
      seed: 350 + k + (side > 0 ? 2 : 0),
    })
  }

  const knee = new Group()
  knee.name = 'knee'
  knee.position.set(0, -DIM.thigh, 0)
  hip.add(knee)
  cut(knee, { name: 'shin', outline: [[-0.018, 0.004], [0.018, 0.004], [0.0172, -0.045], [0.0148, -0.105], [0.0118, -DIM.shin], [-0.0118, -DIM.shin], [-0.0148, -0.105], [-0.0172, -0.045]], paper: stocking(272 + side), z: 0.001, t: 0.003, wob: 0.0006, seed: 272 + side })

  const ankle = new Group()
  ankle.name = 'ankle'
  ankle.position.set(0, -DIM.shin, 0.003)
  knee.add(ankle)
  // toes point outward: +x on the audience's right foot, -x on the left
  const o = (p: Poly): Poly => (side > 0 ? p : mirrorX(p))
  const ox = (x: number) => side * x
  cut(ankle, { name: 'heel', outline: o([[-0.0185, -0.034], [-0.004, -0.042], [-0.004, -0.05], [-0.0185, -0.05]]), paper: fine('#2f1a12', 274, { roughness: 0.5 }), z: -0.0015, t: 0.003, wob: 0.0003, cast: false })
  cut(ankle, { name: 'shoe', outline: o(SHOE), paper: solid(COL.shoe, 275 + side, { roughness: 0.45, wash: 0.06, grain: 0.3 }), z: 0, t: 0.003, wob: 0.0004, seed: 275 + side })
  cut(ankle, { name: 'strap', outline: o(stroke([[0, -0.016], [0.0135, -0.0225]], () => 0.0052)), paper: fine('#6e4130', 277, { roughness: 0.45 }), z: 0.003, t: 0.0015, wob: 0, cast: false })
  cut(ankle, { name: 'buckle', outline: circle(ox(0.0045), -0.0175, 0.0028, 12), paper: brass(278), z: 0.0048, t: 0.0015, wob: 0, cast: false })
  cut(ankle, { name: 'ankle-eyelet-ring', outline: circle(0, -0.004, 0.0055, 14), paper: fine(COL.brassDark, 279), z: 0.0035, t: 0.0012, wob: 0, cast: false })
  cut(ankle, { name: 'ankle-eyelet', outline: circle(0, -0.004, 0.0037, 14), paper: brass(280), z: 0.005, t: 0.0014, wob: 0, cast: false })
  return { hip, knee, ankle }
}

/* ------------------------------------------------------------------ skirt */

/** Half the skirt's width at depth v (0 = waist, 1 = hem): a waist, a gentle swell over the hips, then a long A-line flare. */
const skirtHalf = (v: number) => DIM.skirtWaistHalf + (DIM.skirtHemHalf - DIM.skirtWaistHalf) * v + 0.004 * Math.sin(Math.PI * Math.min(1, v / 0.45))

/** The hem is a soft curve: lowest at the centre, rising toward the sides. */
const HEM_DROP = 0.017
const hemDrop = (xs: number, v: number) => {
  const q = Math.min(1, Math.abs(xs) / skirtHalf(v))
  return HEM_DROP * Math.pow(v, 3) * (1 - q * q)
}

/** Three overlapping flat pleats per panel, each a layer of card tipped slightly so its right edge tucks under the next one. */
const PLEATS_PER_PANEL = 3
const PLEAT_OVERLAP = 1.28
const PLEAT_TILT = 0.2

/** The pleated cloth's paper. `shade` darkens it (the back of the skirt sits in the front's shadow). */
const pleatPaper = (idx: number, shade = '#ffffff') => ({ color: shade, map: cached('skirt-pleat', paintPleat), roughness: 0.86, wash: 0.06, grain: 0.5, core: '#5d9677', seed: 290 + idx })

function buildSkirt(pelvis: Group): Group[] {
  const L = DIM.skirtLen
  // An under-layer of plain green card, so not a hair of the wall shows through the gaps between the pleats.
  // Nothing in the skirt is ever dark or hollow: wherever the front lifts, what shows is more of the same green cloth.
  const outline: Pt[] = []
  for (let j = 0; j <= 8; j++) {
    const v = j / 8
    const x = -(skirtHalf(v) + 0.002)
    outline.push([x, DIM.waistRel - v * L - hemDrop(x, v)])
  }
  const hem = skirtHalf(1) + 0.002
  for (let k = 1; k < 8; k++) {
    const x = -hem + (2 * hem * k) / 8
    outline.push([x, DIM.waistRel - L - hemDrop(x, 1)])
  }
  for (let j = 8; j >= 0; j--) {
    const v = j / 8
    const x = skirtHalf(v) + 0.002
    outline.push([x, DIM.waistRel - v * L - hemDrop(x, v)])
  }
  cut(pelvis, { name: 'skirt-underlay', outline, paper: solid('#2a5340', 280, { roughness: 0.9 }), z: -0.003, t: 0.003, wob: 0.0008, seed: 280 })

  const panels: Group[] = []
  const N = 5
  const total = N * PLEATS_PER_PANEL
  const rows = [0, 0.2, 0.4, 0.6, 0.8, 1]
  const xs = (f: number, v: number) => (f - 0.5) * 2 * skirtHalf(v)

  // The back of the skirt: the same pleats, hung straight from the waist and a shade darker. The front panels swing up with a
  // knee and leave this showing, so what is seen under a lifted hem is the back of the skirt, never an empty inside.
  for (let idx = 0; idx < total; idx++) {
    const f0 = idx / total
    const f1 = Math.min(1, f0 + PLEAT_OVERLAP / total)
    const x0 = xs(f0, 0)
    const pt = (f: number, v: number): Pt => [xs(f, v) - x0, -v * L - hemDrop(xs(f, v), v)]
    const poly: Poly = [
      ...rows.map((v) => pt(f0, v)),
      ...[1, 2, 3].map((m) => pt(f0 + ((f1 - f0) * m) / 4, 1)),
      ...rows.slice().reverse().map((v) => pt(f1, v)),
    ]
    const back = cut(pelvis, { name: 'skirt-back', outline: poly, paper: pleatPaper(idx + 40, '#bcd0c4'), x: x0, y: DIM.waistRel, z: -0.0012 + (idx % 2) * 0.0005, t: 0.0022, wob: 0.0004, seed: 340 + idx })
    back.rotation.y = PLEAT_TILT
  }
  for (let i = 0; i < N; i++) {
    const c = (i + 0.5) / N - 0.5
    const pivotX = c * 2 * DIM.skirtWaistHalf
    const pivot = new Group()
    pivot.name = `skirt-panel-${i}`
    pivot.position.set(pivotX, DIM.waistRel, 0.0065)
    for (let j = 0; j < PLEATS_PER_PANEL; j++) {
      const idx = i * PLEATS_PER_PANEL + j
      const f0 = idx / total
      const f1 = Math.min(1, f0 + PLEAT_OVERLAP / total)
      const x0 = xs(f0, 0)
      const pt = (f: number, v: number): Pt => [xs(f, v) - x0, -v * L - hemDrop(xs(f, v), v)]
      const poly: Poly = [
        ...rows.map((v) => pt(f0, v)),
        ...[1, 2, 3].map((m) => pt(f0 + ((f1 - f0) * m) / 4, 1)),
        ...rows.slice().reverse().map((v) => pt(f1, v)),
      ]
      const mesh = cut(pivot, {
        name: 'pleat',
        outline: poly,
        paper: pleatPaper(idx),
        x: x0 - pivotX,
        z: (idx % 2) * 0.0006,
        t: 0.0022,
        wob: 0.0004,
        seed: 290 + idx,
      })
      mesh.rotation.y = PLEAT_TILT
    }
    pelvis.add(pivot)
    panels.push(pivot)
  }
  return panels
}

/** Everything below the head and above the knees: torso costume, skirt panels, arms, hands and legs. */
export function buildBody(pelvis: Group, torso: Group): BodyRig {
  buildTorso(torso)
  const panels = buildSkirt(pelvis)
  const armL = buildArm(torso, -1)
  const armR = buildArm(torso, 1)
  const legL = buildLeg(pelvis, -1)
  const legR = buildLeg(pelvis, 1)
  return { armL, armR, legL, legR, panels }
}
