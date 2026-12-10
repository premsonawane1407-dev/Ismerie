import { ConeLimit, PlanarLimit, PlaneLimit, SeparationLimit, SideLimit, TwistLimit, YawSpring, Basis, headingOf, type AxisFn } from '../physics/limits'
import { Distance, Floor, rotateAbout, type Constraint, type Vec3, type World } from '../physics/xpbd'
import { DIM, REST_POSE } from '../puppet/spec'

/**
 * The marionette's skeleton as particles. Rigid bodies are small clusters of particles held at fixed distances;
 * joints are particles two bodies share; ranges of movement are limits that swing whole body parts. The paper
 * pieces are then driven from the bodies' frames (see puppet/applyMarionette.ts), never from the solver directly.
 *
 * Axes are in the puppet's own space: x to the audience's right, y up from the floor, z toward the audience.
 * L and R are as the audience sees them.
 */
export const P = {
  hipL: 0,
  hipR: 1,
  pel: 2,
  W: 3,
  pF: 4,
  shL: 5,
  shR: 6,
  N: 7,
  tF: 8,
  hC: 9,
  earL: 10,
  earR: 11,
  hF: 12,
  hTL: 13,
  hTR: 14,
  elbL: 15,
  elbR: 16,
  wrL: 17,
  wrR: 18,
  knL: 19,
  knR: 20,
  anL: 21,
  anR: 22,
} as const

export const PARTICLE_COUNT = 23

/** The rest elbow bend toward the body, in radians. */
const ELBOW_REST = 0.12

/** How far the thigh leans forward and the shin back at rest (radians), keeping the ankle under the hip. */
const KNEE_REST_BEND = { thigh: 0.034, shin: 0.036 }

/** Where the soles meet the floor: the ankle's height above the ground, in the puppet's space. */
export const ANKLE_FLOOR = 0.0498

const PELVIS = [P.hipL, P.hipR, P.pel, P.W, P.pF]
const TORSO = [P.W, P.shL, P.shR, P.N, P.tF]
const HEAD = [P.N, P.hC, P.earL, P.earR, P.hF, P.hTL, P.hTR]
const ARM_L = [P.elbL, P.wrL]
const ARM_R = [P.elbR, P.wrR]
const LEG_L = [P.knL, P.anL]
const LEG_R = [P.knR, P.anR]

/** Rest positions, three numbers per particle, from the same measurements and rest pose the paper rig uses. */
export function restPositions(): Float64Array {
  const r = new Float64Array(PARTICLE_COUNT * 3)
  const set = (i: number, x: number, y: number, z: number) => r.set([x, y, z], i * 3)
  const py = DIM.pelvisY
  const wy = py + DIM.waistRel
  const sy = wy + DIM.shoulderRel
  const ny = wy + DIM.neckTopRel
  const hy = ny + DIM.headCentre

  set(P.hipL, -DIM.hipX, py, 0)
  set(P.hipR, DIM.hipX, py, 0)
  set(P.pel, 0, py, 0)
  set(P.W, 0, wy, 0)
  set(P.pF, 0, py + 0.035, 0.045)
  set(P.shL, -DIM.shoulderX, sy, 0)
  set(P.shR, DIM.shoulderX, sy, 0)
  set(P.N, 0, ny, 0)
  set(P.tF, 0, wy + 0.075, 0.045)
  set(P.hC, 0, hy, 0)
  set(P.earL, -0.06, hy, 0)
  set(P.earR, 0.06, hy, 0)
  set(P.hF, 0, hy, 0.06)
  // the two head-string tabs sit near the top of the hair (drawn a little forward, but held in the puppet's plane)
  set(P.hTL, -0.05, hy + 0.112, 0)
  set(P.hTR, 0.05, hy + 0.112, 0)

  const v: Vec3 = [0, 0, 0]
  for (const s of [-1, 1] as const) {
    const sh = s < 0 ? P.shL : P.shR
    const raise = s < 0 ? REST_POSE.armLRaise : REST_POSE.armRRaise
    // hang the arm with a slight bend toward the body (the only way an elbow folds), so it is never at full stretch
    const elbow = ELBOW_REST
    const phi = s * raise
    // upper arm hangs down, swung out by the raise; the forearm is bent about the arm's own z by -s * elbow
    const el = s < 0 ? P.elbL : P.elbR
    const wr = s < 0 ? P.wrL : P.wrR
    const ex = r[sh * 3] + DIM.upperArm * Math.sin(phi)
    const ey = r[sh * 3 + 1] - DIM.upperArm * Math.cos(phi)
    set(el, ex, ey, 0)
    const psi = -s * elbow
    rotateAbout([Math.sin(psi), -Math.cos(psi), 0], [0, 0, 1], phi, v)
    set(wr, ex + v[0] * DIM.foreArm, ey + v[1] * DIM.foreArm, 0)

    const hip = s < 0 ? P.hipL : P.hipR
    const kn = s < 0 ? P.knL : P.knR
    const an = s < 0 ? P.anL : P.anR
    const spread = s * (s < 0 ? REST_POSE.legLSpread : REST_POSE.legRSpread)
    // the knees hang a hair forward of the hip-to-ankle line (about 4 degrees of bend), so a pull on a knee string
    // always has one clear way to fold the leg, instead of a straight leg with no preferred direction
    const c1 = Math.cos(KNEE_REST_BEND.thigh)
    const c2 = Math.cos(KNEE_REST_BEND.shin)
    const kx = r[hip * 3] + DIM.thigh * Math.sin(spread) * c1
    const ky = py - DIM.thigh * Math.cos(spread) * c1
    const kz = DIM.thigh * Math.sin(KNEE_REST_BEND.thigh)
    set(kn, kx, ky, kz)
    set(an, kx + DIM.shin * Math.sin(spread) * c2, ky - DIM.shin * Math.cos(spread) * c2, kz - DIM.shin * Math.sin(KNEE_REST_BEND.shin))
  }
  return r
}

/** Approximate masses, in kilograms at miniature scale: only the proportions matter. */
const MASS = { pelvis: 0.45, torso: 0.7, head: 0.4, upperArm: 0.07, foreArm: 0.07, thigh: 0.22, shin: 0.22, foot: 0.2, hand: 0.05 }

export interface Skeleton {
  /** Every particle that is part of the upper body (torso, head and arms), for swinging it as one. */
  upper: number[]
  /** Everything below the waist. */
  lower: number[]
  constraints: {
    /** Range-of-movement limits, applied before the rods so the rods have the last word. */
    limits: Constraint[]
    floors: Constraint[]
    rods: Constraint[]
  }
}

function pairs(ids: readonly number[], rest: Float64Array): Distance[] {
  const out: Distance[] = []
  for (let a = 0; a < ids.length; a++)
    for (let b = a + 1; b < ids.length; b++) {
      const i = ids[a] * 3
      const j = ids[b] * 3
      out.push(new Distance(ids[a], ids[b], Math.hypot(rest[i] - rest[j], rest[i + 1] - rest[j + 1], rest[i + 2] - rest[j + 2])))
    }
  return out
}

function assign(masses: Float64Array, ids: readonly number[], total: number) {
  for (const i of ids) masses[i] += total / ids.length
}

/** The headings (turn about the vertical axis) the bar asks of the body, in radians. */
export interface Headings {
  torso: () => number
  head: () => number
}

/** Adds the particles to `world` and builds the rods, limits and floor contacts. */
export function buildSkeleton(world: World, headings: Headings = { torso: () => 0, head: () => 0 }): Skeleton {
  const rest = restPositions()
  const masses = new Float64Array(PARTICLE_COUNT)
  assign(masses, PELVIS, MASS.pelvis)
  assign(masses, TORSO, MASS.torso)
  assign(masses, HEAD, MASS.head)
  for (const s of [-1, 1] as const) {
    const sh = s < 0 ? P.shL : P.shR
    const el = s < 0 ? P.elbL : P.elbR
    const wr = s < 0 ? P.wrL : P.wrR
    const hip = s < 0 ? P.hipL : P.hipR
    const kn = s < 0 ? P.knL : P.knR
    const an = s < 0 ? P.anL : P.anR
    assign(masses, [sh, el], MASS.upperArm)
    assign(masses, [el, wr], MASS.foreArm)
    assign(masses, [hip, kn], MASS.thigh)
    assign(masses, [kn, an], MASS.shin)
    // marionettes have weighted feet (and light weighted hands), which is what lets a leg swing without whipping
    masses[an] += MASS.foot
    masses[wr] += MASS.hand
  }
  for (let i = 0; i < PARTICLE_COUNT; i++) world.add(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2], masses[i])

  const rods: Constraint[] = [
    ...pairs(PELVIS, rest),
    ...pairs(TORSO, rest),
    ...pairs(HEAD, rest),
    ...pairs([P.shL, P.elbL], rest),
    ...pairs(ARM_L, rest),
    ...pairs([P.shR, P.elbR], rest),
    ...pairs(ARM_R, rest),
    ...pairs([P.hipL, P.knL], rest),
    ...pairs(LEG_L, rest),
    ...pairs([P.hipR, P.knR], rest),
    ...pairs(LEG_R, rest),
  ]

  // frames of the three bodies that have an orientation of their own
  const bp = new Basis()
  const bt = new Basis()
  const bh = new Basis()
  const copy = (b: Vec3, out: Vec3) => {
    out[0] = b[0]
    out[1] = b[1]
    out[2] = b[2]
    return out
  }
  const pelvisX: AxisFn = (w, o) => copy(bp.update(w, P.hipL, P.hipR, P.pel, P.W).x, o)
  const pelvisUp: AxisFn = (w, o) => copy(bp.update(w, P.hipL, P.hipR, P.pel, P.W).y, o)
  const pelvisDown: AxisFn = (w, o) => {
    copy(bp.update(w, P.hipL, P.hipR, P.pel, P.W).y, o)
    o[0] = -o[0]
    o[1] = -o[1]
    o[2] = -o[2]
    return o
  }
  const pelvisFwd: AxisFn = (w, o) => copy(bp.update(w, P.hipL, P.hipR, P.pel, P.W).z, o)
  const torsoUp: AxisFn = (w, o) => copy(bt.update(w, P.shL, P.shR, P.W, P.N).y, o)
  const torsoDown: AxisFn = (w, o) => {
    copy(bt.update(w, P.shL, P.shR, P.W, P.N).y, o)
    o[0] = -o[0]
    o[1] = -o[1]
    o[2] = -o[2]
    return o
  }
  const torsoFwd: AxisFn = (w, o) => copy(bt.update(w, P.shL, P.shR, P.W, P.N).z, o)
  const headFwd: AxisFn = (w, o) => copy(bh.update(w, P.earL, P.earR, P.N, P.hC).z, o)
  /** Outward from the body on the given side: audience-right is +x of the torso. */
  const torsoSide =
    (s: -1 | 1): AxisFn =>
    (w, o) => {
      copy(bt.update(w, P.shL, P.shR, P.W, P.N).x, o)
      o[0] *= s
      o[1] *= s
      o[2] *= s
      return o
    }

  /** Outward from the pelvis' centre on the given side. */
  const pelvisSide =
    (s: -1 | 1): AxisFn =>
    (w, o) => {
      pelvisX(w, o)
      o[0] *= s
      o[1] *= s
      o[2] *= s
      return o
    }

  const upper = [P.shL, P.shR, P.N, P.tF, P.hC, P.earL, P.earR, P.hF, P.hTL, P.hTR, P.elbL, P.elbR, P.wrL, P.wrR]
  const lower = [P.hipL, P.hipR, P.pel, P.pF, P.knL, P.knR, P.anL, P.anR]
  const headOnly = [P.hC, P.earL, P.earR, P.hF, P.hTL, P.hTR]
  /** Everything but the pivot and the listed particles: the body a limb hangs from. */
  const others = (pivot: number, ...groups: number[][]) =>
    Array.from({ length: PARTICLE_COUNT }, (_, i) => i).filter((i) => i !== pivot && !groups.some((g) => g.includes(i)))

  const limits: Constraint[] = [
    // waist: the upper body may bend and twist a little against the pelvis, and the lower body gives way a bit too
    new ConeLimit(P.W, P.N, pelvisUp, 0.42, upper, lower),
    new TwistLimit(P.W, pelvisUp, pelvisFwd, torsoFwd, 0.55, upper, lower),
    // neck: nodding and tilting up to about 28 degrees, turning up to about 34 degrees (the paper head's limit for parallax)
    new ConeLimit(P.N, P.hC, torsoUp, 0.5, headOnly, others(P.N, headOnly)),
    new TwistLimit(P.N, torsoUp, torsoFwd, headFwd, 0.62, headOnly, others(P.N, headOnly)),
  ]
  for (const s of [-1, 1] as const) {
    const sh = s < 0 ? P.shL : P.shR
    const el = s < 0 ? P.elbL : P.elbR
    const wr = s < 0 ? P.wrL : P.wrR
    const hip = s < 0 ? P.hipL : P.hipR
    const kn = s < 0 ? P.knL : P.knR
    const an = s < 0 ? P.anL : P.anR
    const ua = DIM.upperArm
    const fa = DIM.foreArm
    const th = DIM.thigh
    const sn = DIM.shin
    limits.push(
      // shoulder: almost the full circle
      new ConeLimit(sh, el, torsoDown, 2.75, [el, wr], others(sh, [el, wr])),
      // elbow: folds either way (the paper arm is flat), kept in the arm's plane; it cannot fold past about 140 degrees
      new PlanarLimit(el, sh, wr, torsoFwd, ua / (ua + fa)),
      new Distance(sh, wr, Math.sqrt(ua * ua + fa * fa + 2 * ua * fa * Math.cos(2.45)), 'min'),
      // the hand may cross toward the chest but not through the body
      new PlaneLimit(wr, sh, torsoSide(s), -0.1),
      // hip: the thigh may swing up about to the level of the pelvis, back about 30 degrees, outward about 50 degrees
      new PlaneLimit(kn, hip, pelvisDown, -0.03),
      new PlaneLimit(kn, hip, pelvisFwd, -0.1),
      new PlaneLimit(kn, hip, pelvisSide(-s as -1 | 1), -0.145),
      // knee: bends backward only (a string is tied here, so this limit only mirrors a hyperextended knee back)
      new SideLimit(hip, kn, an, pelvisX, 1),
      new Distance(hip, an, Math.sqrt(th * th + sn * sn + 2 * th * sn * Math.cos(2.5)), 'min'),
    )
  }
  // the legs may meet but not cross, and the two knees and the two feet keep a little apart
  limits.push(
    new Distance(P.knL, P.knR, 0.045, 'min'),
    new Distance(P.anL, P.anR, 0.06, 'min'),
    new SeparationLimit(P.knL, P.knR, pelvisX, 0.01),
    new SeparationLimit(P.anL, P.anR, pelvisX, 0.01),
  )
  // the paired strings keep the body facing where the bar faces, and the pelvis follows the torso (soft springs)
  limits.push(
    new YawSpring(P.shL, P.shR, upper, P.W, headings.torso, 0.006),
    new YawSpring(P.hipL, P.hipR, lower, P.W, () => headingOf(world, P.shL, P.shR), 0.004, upper),
    new YawSpring(P.earL, P.earR, headOnly, P.N, headings.head, 0.006),
  )

  const floors: Constraint[] = [new Floor(P.anL, ANKLE_FLOOR, 0.2), new Floor(P.anR, ANKLE_FLOOR, 0.2)]
  return { upper, lower, constraints: { limits, floors, rods } }
}
