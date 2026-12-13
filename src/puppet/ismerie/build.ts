import { type BufferAttribute, CircleGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type Object3D, type Texture } from 'three'
import type { ArmRig, LegRig } from '../Costume'
import type { PuppetRig } from '../buildPuppet'
import type { FaceRig } from '../Face'
import type { HairRig } from '../Hair'
import { DIM, HAND_POSES, HEAD_SCALE, ZT, type ExprValues, type HandPose, type MouthId } from '../spec'
import { GRAIN_TILE, getGrainTexture } from '../../paper/grain'
import type { IsmerieAssets, Joint } from './assets'
import { FaceSequencer, GENTLE } from './faces'

/**
 * The textured librarian ("Ismerie"): the same joints, the same hooks for the strings and the moves as the paper puppet, but every
 * piece is a transparent picture cut from the painted part sheets. She is built to stand where the paper one stands, so the strings,
 * the books, the moves and the show all work on her unchanged.
 */

/** The face picture's width on the head (in the head stack's own units). Its eye line is measured on the picture when it is cut. */
const FACE_W = 0.185
const FACE_PX_W = 256
/** The hair, a little wider than the face, hung from just above the top of the head. */
const HAIR_W = 0.252
const HAIR_OVER = 0.016
/** Metres per pixel of the hands (they are drawn on their own sheet, at their own scale). */
const HAND_S = 0.00036
/** Metres per pixel of a shoe, chosen so that its sole meets the floor where the paper shoe's does. */
const SHOE_S = 0.0007
/** The skirt's hem width and length. */
const HEM_W = 0.27
/** The painted sheets already carry their own light, so under the stage lights they are shown a little darker than they were painted. */
const TINT = 0.7

/** A fine paper grain over a piece, so the light rakes across a surface with fibre in it and not a flat print (the same grain as the paper puppet's). */
function grained(m: MeshStandardMaterial, w: number, h: number): MeshStandardMaterial {
  const grain = getGrainTexture().clone()
  grain.repeat.set(Math.max(0.2, w / GRAIN_TILE) * 2, Math.max(0.2, h / GRAIN_TILE) * 2)
  grain.needsUpdate = true
  m.bumpMap = grain
  m.bumpScale = 0.12
  return m
}

function material(tex: Texture, tint = 1, size?: { w: number; h: number }): MeshStandardMaterial {
  tint *= TINT
  // alpha-tested, so a cut edge casts a true shadow and pieces need no sorting (the strings are drawn over her correctly)
  const m = new MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.9, metalness: 0, side: DoubleSide })
  m.color.setScalar(tint)
  return size ? grained(m, size.w, size.h) : m
}

interface PartOpts {
  /** Metres per pixel; or give a height or a width in metres instead. */
  scale?: number
  height?: number
  width?: number
  /** The pixel that sits at the origin: the top middle, or a given pixel. The default is the middle. */
  anchor?: 'top' | { x: number; y: number }
  at?: [number, number, number]
  rz?: number
  sx?: number
  tint?: number
}

/** One flat picture of a part, hung from its anchor. */
function part(parent: Object3D, a: IsmerieAssets, name: string, o: PartOpts = {}): Mesh {
  const info = a.info(name)
  const s = o.scale ?? (o.height ? o.height / info.h : o.width ? o.width / info.w : 0.001)
  const geo = new PlaneGeometry(info.w * s, info.h * s)
  const ax = o.anchor === 'top' || !o.anchor ? info.w / 2 : o.anchor.x
  const ay = o.anchor === 'top' ? 0 : !o.anchor ? info.h / 2 : o.anchor.y
  geo.translate((info.w / 2 - ax) * s, (ay - info.h / 2) * s, 0)
  const m = new Mesh(geo, material(a.tex(name), o.tint, { w: info.w * s, h: info.h * s }))
  m.name = name
  m.castShadow = true
  // her pieces lie a few millimetres apart, where a shadow map can only stipple them, so they cast shadows onto the set but not onto each other
  m.receiveShadow = false
  if (o.at) m.position.set(...o.at)
  m.rotation.z = o.rz ?? 0
  if (o.sx) m.scale.x = o.sx
  parent.add(m)
  return m
}

/** A limb piece that runs from one joint to the next: scaled so the two joints are `length` apart, and turned so they line up downward. */
function limb(parent: Object3D, a: IsmerieAssets, name: string, length: number, o: { z?: number; sx?: number; from?: number; to?: number } = {}): Mesh {
  const holes = a.info(name).holes
  if (!holes || holes.length < 2) throw new Error(name + ' needs two joints')
  const h0: Joint = holes[o.from ?? 0]
  const h1: Joint = holes[o.to ?? 1]
  const dx = h1.x - h0.x
  const dy = h1.y - h0.y
  return part(parent, a, name, { scale: length / Math.hypot(dx, dy), anchor: h0, rz: Math.atan2(-dx, dy), sx: o.sx, at: [0, 0, o.z ?? 0] })
}

const brassMat = new MeshStandardMaterial({ color: '#d6a94c', metalness: 0.7, roughness: 0.38 })
const brassRim = new MeshStandardMaterial({ color: '#5d4216', metalness: 0.2, roughness: 0.6 })
/** A brass rivet where two pieces are pinned. */
function rivet(parent: Object3D, z: number, r = 0.0046): void {
  const rim = new Mesh(new CircleGeometry(r * 1.3, 20), brassRim)
  rim.position.z = z
  const disc = new Mesh(new CircleGeometry(r, 20), brassMat)
  disc.position.z = z + 0.0004
  rim.castShadow = disc.castShadow = false
  parent.add(rim, disc)
}

/* ------------------------------------------------------------------- head */

/** Which painted face shows each of the six moods (the same mapping as the paper puppet's mouths). */
const FACE_OF: Record<MouthId, string> = { smile: GENTLE, smirk: 'face-curious', pursed: 'face-reading', o: 'face-surprise', openSmile: 'face-delight', neutral: 'face-thoughtful' }
/** The eyelid strips go from the first stage (the lids just coming down) to the last (shut). */
const LID_STAGES = 4

/**
 * The face. One picture shows; when the mood changes, the pictures between the two are shown one after another (the stages painted on
 * the other sheets), each faded in over the one before, so nothing jumps. See faces.ts for which follows which.
 *
 * A blink is the eyelids laid over whatever face is showing: strips across the eyes, cut from the blink sheet, faded from one stage to the
 * next as the lids come down and up. The mouth and the brows stay as the mood has them, so she blinks in every mood without her face
 * changing into another, and the eyes close in the same place on every face.
 */
function buildFace(a: IsmerieAssets): { rig: FaceRig; top: number } {
  const g = new Group()
  g.name = 'face'
  const s = FACE_W / FACE_PX_W
  const eyeY = a.info('blink-0').eyeY ?? a.info('blink-0').h * 0.5
  // the top of the picture, so that the eye line sits at the origin
  const top = eyeY * s
  const base = part(g, a, GENTLE, { scale: s, anchor: 'top', at: [0, top, 0] })
  const ref = a.info(GENTLE)
  // a picture fading in over it: a hair in front, see-through, and it casts no shadow of its own
  const fader = (m: Mesh) => {
    const mat = m.material as MeshStandardMaterial
    mat.transparent = true
    mat.depthWrite = false
    mat.alphaTest = 0.01
    mat.opacity = 0
    m.castShadow = false
    m.visible = false
    return mat
  }
  const over = part(g, a, GENTLE, { scale: s, anchor: 'top', at: [0, top, 0.0007] })
  const overMat = fader(over)
  // the two eyelid strips: one shows a stage, the other fades the next stage in over it
  const lid = (): { mesh: Mesh; mat: MeshStandardMaterial } => {
    const info = a.info('lids-1')
    const [x0, y0] = info.at ?? [0, 0]
    const mesh = part(g, a, 'lids-1', { scale: s, anchor: { x: 0, y: 0 }, at: [(x0 - ref.w / 2) * s, top - y0 * s, 0.0014] })
    const mat = fader(mesh)
    // the paper grain carries on across the strip's edge, as one piece of paper
    const grain = mat.bumpMap
    if (grain) {
      const rx = Math.max(0.2, (ref.w * s) / GRAIN_TILE) * 2
      const ry = Math.max(0.2, (ref.h * s) / GRAIN_TILE) * 2
      grain.repeat.set((rx * info.w) / ref.w, (ry * info.h) / ref.h)
      grain.offset.set((rx * x0) / ref.w, ry * (1 - (y0 + info.h) / ref.h))
    }
    return { mesh, mat }
  }
  const lidA = lid()
  const lidB = lid()
  // the layers draw in order: the fading face, the lid stage, the next lid stage over it
  over.renderOrder = 1
  lidA.mesh.renderOrder = 2
  lidB.mesh.renderOrder = 3
  lidB.mesh.position.z += 0.0003
  const seq = new FaceSequencer(GENTLE)
  let shown = GENTLE
  let fading = ''
  const show = (mesh: Mesh, name: string) => {
    const mat = mesh.material as MeshStandardMaterial
    mat.map = a.tex(name)
    mat.needsUpdate = true
    // all the faces are cut to the same width, with the same top; the chin differs by a few pixels
    const info = a.info(name)
    mesh.scale.set(info.w / ref.w, info.h / ref.h, 1)
  }
  const lidStage = new Map<Mesh, number>()
  const showLid = (l: { mesh: Mesh; mat: MeshStandardMaterial }, stage: number, opacity: number) => {
    l.mesh.visible = opacity > 0.004
    l.mat.opacity = opacity
    if (lidStage.get(l.mesh) !== stage) {
      lidStage.set(l.mesh, stage)
      l.mat.map = a.tex('lids-' + stage)
      l.mat.needsUpdate = true
    }
  }
  const setExpression = (e: ExprValues, blink = 0, dt = 1 / 24) => {
    seq.setGoal(FACE_OF[e.mouth])
    seq.update(dt)
    if (seq.current !== shown) {
      shown = seq.current
      show(base, shown)
    }
    if (seq.next === null) {
      over.visible = false
      fading = ''
    } else {
      if (seq.next !== fading) {
        fading = seq.next
        show(over, fading)
      }
      over.visible = true
      overMat.opacity = seq.mix
    }
    // the lids: 0 is open, 4 is shut; the first stage fades in over the open eyes, and each stage after fades into the next
    const p = Math.min(1, Math.max(0, blink)) * LID_STAGES
    if (p < 0.004) {
      lidA.mesh.visible = lidB.mesh.visible = false
    } else if (p <= 1) {
      showLid(lidA, 1, p)
      lidB.mesh.visible = false
    } else {
      const i = Math.min(LID_STAGES - 1, Math.floor(p))
      showLid(lidA, i, 1)
      showLid(lidB, i + 1, p - i)
    }
  }
  return { rig: { group: g, setExpression }, top }
}

function buildHair(a: IsmerieAssets, faceTop: number): HairRig {
  const g = new Group()
  g.name = 'hair'
  const top = faceTop + HAIR_OVER
  part(g, a, 'hair-back', { width: HAIR_W, anchor: 'top', at: [0, top, -0.014], tint: 0.85 })
  part(g, a, 'hair-front', { width: HAIR_W, anchor: 'top', at: [0, top, 0.014], tint: 0.85 })
  part(g, a, 'hairpin', { width: 0.036, at: [-0.066, top - 0.034, 0.018], rz: 0.5 })
  // her hair is one piece, so there are no loose locks to sway; the hooks are kept so the same code can drive her
  const lockL = new Group()
  const lockR = new Group()
  g.add(lockL, lockR)
  return { group: g, lockL, lockR }
}

/* ------------------------------------------------------------------- arms */

function buildHands(parent: Object3D, a: IsmerieAssets, side: 'L' | 'R'): Record<HandPose, Group> {
  const hands = {} as Record<HandPose, Group>
  for (const pose of HAND_POSES) {
    const g = new Group()
    g.name = `hand-${pose}`
    const name = `hand-${pose}-${side}`
    const w = a.info(name).holes?.[0]
    // the painted hands are drawn fingers up with the wrist at the bottom: turn them over so the fingers hang down from the wrist (this
    // keeps the thumb on the same side), and tuck the wrist a little way under the cuff
    const hand = part(g, a, name, { scale: HAND_S, anchor: w ?? 'top', at: [0, 0.011, -0.0015] })
    hand.scale.y = -1
    g.visible = pose === 'relaxed'
    parent.add(g)
    hands[pose] = g
  }
  return hands
}

function buildArm(torso: Group, a: IsmerieAssets, side: -1 | 1): ArmRig {
  const L = side < 0 ? 'L' : 'R'
  const shoulder = new Group()
  shoulder.name = side < 0 ? 'arm-L' : 'arm-R'
  shoulder.position.set(side * DIM.shoulderX, DIM.shoulderRel, side < 0 ? ZT.armL : ZT.armR)
  shoulder.rotation.order = 'ZXY'
  torso.add(shoulder)
  limb(shoulder, a, 'sleeve-' + L, DIM.upperArm)
  rivet(shoulder, 0.0035)

  const elbow = new Group()
  elbow.name = 'elbow'
  elbow.position.set(0, -DIM.upperArm, 0.004)
  shoulder.add(elbow)
  limb(elbow, a, 'forearm-' + L, DIM.foreArm - 0.004)
  rivet(elbow, 0.0035)

  const wrist = new Group()
  wrist.position.set(0, -DIM.foreArm + 0.004, -0.001)
  elbow.add(wrist)
  return { shoulder, elbow, wrist, hands: buildHands(wrist, a, L) }
}

/* ------------------------------------------------------------------- legs */

function buildLeg(pelvis: Group, a: IsmerieAssets, side: -1 | 1): LegRig {
  const L = side < 0 ? 'L' : 'R'
  const hip = new Group()
  hip.name = side < 0 ? 'leg-L' : 'leg-R'
  hip.position.set(side * DIM.hipX, 0, -0.006)
  hip.rotation.order = 'ZXY'
  pelvis.add(hip)
  // her legs are drawn a little slimmer than the picture, which is wider than the paper design's
  limb(hip, a, 'thigh-' + L, DIM.thigh, { sx: 0.82 })
  // the inner layer: a fitted green panel over the thigh, under the pleated skirt. It is what shows when a knee lifts a panel of the skirt.
  part(hip, a, 'legwear-' + L, { height: 0.215, anchor: 'top', at: [0, 0.012, 0.0035], sx: 0.88, tint: 0.82 })

  const knee = new Group()
  knee.name = 'knee'
  knee.position.set(0, -DIM.thigh, 0)
  hip.add(knee)
  limb(knee, a, 'shin-' + L, DIM.shin, { z: 0.001, sx: 0.82 })

  const ankle = new Group()
  ankle.name = 'ankle'
  ankle.position.set(0, -DIM.shin, 0.003)
  knee.add(ankle)
  const hole = a.info('shoe-' + L).holes?.[0]
  part(ankle, a, 'shoe-' + L, { scale: SHOE_S, anchor: hole ?? 'top', at: [0, 0, 0.001] })
  rivet(ankle, 0.0035, 0.0036)
  return { hip, knee, ankle }
}

/* ------------------------------------------------------------------ skirt */

/** How far a row of the skirt picture is drawn in towards the middle, at `v` (0 at the waist, 1 at the hem). */
const WAIST_IN = 0.9
/** How far (in panel widths) each panel's lining reaches under its neighbours. */
const LINING_REACH = 1.1
const ROWS = 16
function waistDraw(v: number): number {
  const u = Math.min(1, v / 0.55)
  return WAIST_IN + (1 - WAIST_IN) * u * u * (3 - 2 * u)
}

/**
 * Lets a skirt strip bend with its panel: the panel's pivot swings with the leg, but the strip's top rows, at the waist, stay where the waist is and
 * the swing builds up lower down (none above a tenth of the way down, all of it by two thirds), so nothing swings out over the waistcoat or opens a
 * gap at the waist, and there is no seam to see because it is all one piece of cloth. The rows are moved each time the strip is drawn.
 */
function bendWithPanel(mesh: Mesh, pivot: Object3D, length: number): void {
  const pos = mesh.geometry.getAttribute('position') as BufferAttribute
  const base = Float32Array.from(pos.array as Float32Array)
  const weight = new Float32Array(pos.count)
  for (let k = 0; k < pos.count; k++) {
    const u = Math.min(1, Math.max(0, (-base[k * 3 + 1] / length - 0.1) / 0.55))
    weight[k] = u * u * (3 - 2 * u)
  }
  const q = new Quaternion()
  const inv = new Quaternion()
  const part = new Quaternion()
  const id = new Quaternion()
  const p = new Vector3()
  let rested = false
  mesh.frustumCulled = false
  mesh.onBeforeRender = () => {
    q.copy(pivot.quaternion)
    const rest = Math.abs(q.w) > 0.999999
    if (rest && rested) return
    rested = rest
    inv.copy(q).invert()
    for (let k = 0; k < pos.count; k++) {
      // what the vertex should do is the fraction of the panel's swing that its row follows; the strip already follows all of it, so give back the rest
      part.copy(id).slerp(q, weight[k]).premultiply(inv)
      p.set(base[k * 3], base[k * 3 + 1], base[k * 3 + 2]).applyQuaternion(part)
      pos.setXYZ(k, p.x, p.y, p.z)
    }
    pos.needsUpdate = true
  }
}

/** The skirt: the big pleated picture cut into five panels that hang from the waist and swing with the legs, over a darker copy behind. */
function buildSkirt(pelvis: Group, a: IsmerieAssets): Group[] {
  const info = a.info('skirt-center')
  const tex = a.tex('skirt-center')
  const L = DIM.skirtLen
  // the darker back of the skirt, seen under a lifted hem
  const back = part(pelvis, a, 'skirt-center', { width: HEM_W * 1.02, height: L * 1.01, anchor: 'top', at: [0, DIM.waistRel, -0.003], tint: 0.5 })
  back.name = 'skirt-back'
  // the back, behind the panels, is drawn in at the waist in the same way
  {
    const geo = new PlaneGeometry(HEM_W * 1.02, L * 1.01, 1, ROWS)
    const pos = geo.getAttribute('position')
    const uv = geo.getAttribute('uv')
    for (let k = 0; k < pos.count; k++) {
      const v = 1 - uv.getY(k)
      pos.setX(k, (uv.getX(k) - 0.5) * HEM_W * 1.02 * waistDraw(v))
      pos.setY(k, -v * L * 1.01)
    }
    back.geometry.dispose()
    back.geometry = geo
    back.userData.noBake = true
  }
  void info
  // the inside of the skirt: one still green piece of the whole skirt, behind the panels and in front of the blouse and the legs. It is hidden by
  // the panels at rest; whenever they swing or part, the waist and the gaps show green cloth from the inside, never the blouse's edge or a leg
  {
    const hv = 1
    const geo = new PlaneGeometry(HEM_W, L * hv, 1, ROWS)
    const pos = geo.getAttribute('position')
    const uv = geo.getAttribute('uv')
    for (let k = 0; k < pos.count; k++) {
      const v = (1 - uv.getY(k)) * hv
      uv.setY(k, 1 - v)
      pos.setX(k, (uv.getX(k) - 0.5) * HEM_W * waistDraw(v))
      pos.setY(k, -v * L)
    }
    const inside = new Mesh(geo, material(tex, 0.68, { w: HEM_W, h: L * hv }))
    inside.name = 'skirt-waist-inside'
    inside.castShadow = false
    inside.receiveShadow = false
    inside.position.set(0, DIM.waistRel, 0.0035)
    pelvis.add(inside)
  }
  const panels: Group[] = []
  const N = 5
  for (let i = 0; i < N; i++) {
    const c = (i + 0.5) / N - 0.5
    const pivotX = c * 2 * DIM.skirtWaistHalf
    const hemX = c * HEM_W
    const pivot = new Group()
    pivot.name = `skirt-panel-${i}`
    pivot.position.set(pivotX, DIM.waistRel, 0.0065)
    const w = HEM_W / N
    const geo = new PlaneGeometry(w, L, 1, ROWS)
    // this panel's slice of the picture, with the skirt drawn in at the waist: the picture's own top is a little wider than her waist, so each
    // row is brought in towards the middle (most at the waist, none from a third of the way down) and the skirt leaves the waistcoat the way
    // her waist does, then opens into its pleats
    const uv = geo.getAttribute('uv')
    const pos = geo.getAttribute('position')
    for (let k = 0; k < uv.count; k++) {
      const u = (i + uv.getX(k)) / N
      const v = 1 - uv.getY(k)
      uv.setX(k, u)
      pos.setX(k, (u - 0.5) * HEM_W * waistDraw(v) - pivotX)
      pos.setY(k, -v * L)
    }
    void hemX
    const m = new Mesh(geo, material(tex, 0.82, { w, h: L }))
    bendWithPanel(m, pivot, L)
    m.name = 'skirt-slab'
    m.castShadow = true
    m.receiveShadow = false
    m.position.z = (i % 2) * 0.0004
    pivot.add(m)
    // the lining: a strip of the skirt's inside behind this panel, reaching sideways under its neighbours (not past the skirt's own edge). When the
    // panels swing apart the seam between them shows green cloth from the inside, not the leg or the wall; it swings with its panel
    {
      const u0 = (i - (i === 0 ? 0 : LINING_REACH)) / N
      const u1 = (i + 1 + (i === N - 1 ? 0 : LINING_REACH)) / N
      const lg = new PlaneGeometry(1, L, 1, ROWS)
      const lp = lg.getAttribute('position')
      const lu = lg.getAttribute('uv')
      for (let k = 0; k < lu.count; k++) {
        const u = u0 + lu.getX(k) * (u1 - u0)
        const v = 1 - lu.getY(k)
        lu.setX(k, u)
        lp.setX(k, (u - 0.5) * HEM_W * waistDraw(v) - pivotX)
        lp.setY(k, -v * L)
      }
      const lining = new Mesh(lg, material(tex, 0.7, { w: (u1 - u0) * HEM_W, h: L }))
      lining.name = 'skirt-lining'
      bendWithPanel(lining, pivot, L)
      lining.castShadow = false
      lining.receiveShadow = false
      lining.position.z = -0.0017
      pivot.add(lining)
    }
    pelvis.add(pivot)
    panels.push(pivot)
  }
  return panels
}

/* -------------------------------------------------------------- the puppet */

export function buildIsmerie(a: IsmerieAssets): PuppetRig {
  const root = new Group()
  root.name = 'librarian-textured'

  const pelvis = new Group()
  pelvis.name = 'pelvis'
  pelvis.position.y = DIM.pelvisY
  root.add(pelvis)

  const torso = new Group()
  torso.name = 'torso'
  torso.position.y = DIM.waistRel
  pelvis.add(torso)

  const headPivot = new Group()
  headPivot.name = 'head-pivot'
  headPivot.position.y = DIM.neckTopRel
  headPivot.rotation.order = 'YXZ'
  torso.add(headPivot)

  const headStack = new Group()
  headStack.name = 'head'
  headStack.position.set(0, DIM.headCentre, ZT.head)
  headStack.scale.setScalar(HEAD_SCALE)
  headPivot.add(headStack)

  const { rig: face, top: faceTop } = buildFace(a)
  const hair = buildHair(a, faceTop)
  headStack.add(face.group, hair.group)

  // the torso: the blouse, the collar (with the neck and the brooch) and the waistcoat over it
  // the blouse sits a little lower and narrower than its picture suggests, so its shoulder flaps tuck under the waistcoat's straps and the tops of the sleeves
  part(torso, a, 'blouse', { height: 0.27, anchor: 'top', at: [0, 0.166, 0], sx: 0.92 })
  part(torso, a, 'collar', { width: 0.098, anchor: 'top', at: [0, 0.194, ZT.collar] })
  part(torso, a, 'vest', { height: 0.24, anchor: 'top', at: [0, 0.158, ZT.waistcoat], tint: 0.62 })

  const panels = buildSkirt(pelvis, a)
  const armL = buildArm(torso, a, -1)
  const armR = buildArm(torso, a, 1)
  const legL = buildLeg(pelvis, a, -1)
  const legR = buildLeg(pelvis, a, 1)
  return { root, pelvis, torso, headPivot, headStack, face, hair, armL, armR, legL, legR, panels }
}
