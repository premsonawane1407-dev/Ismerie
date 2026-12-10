import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { World } from '../physics/xpbd'
import { STRINGS } from '../rig/bar'
import type { Marionette } from '../rig/marionette'
import { P } from '../rig/skeleton'
import { swingPanels } from './applyPose'
import type { PuppetRig } from './buildPuppet'

/**
 * The retarget: reads where the solver has put the body's particles and sets the paper joints to match. The
 * paper pieces keep their place in their parent's frame (so they can never come apart); only joint rotations and
 * the pelvis position are written. This runs at the paper's own cadence, not at the solver's rate.
 */

const MAX_ELBOW = 2.3

const qp = new Quaternion()
const qt = new Quaternion()
const qh = new Quaternion()
const qs = new Quaternion()
const qa = new Quaternion()
const qb = new Quaternion()
const qc = new Quaternion()
const ex = new Vector3()
const ey = new Vector3()
const ez = new Vector3()
const va = new Vector3()
const mat = new Matrix4()
const eul = new Euler()
const bodyQ = [qp, qt, qh]
const AXIS_X = new Vector3(1, 0, 0)
/** How much of the head paddle's nod the paper head shows. Its two strings hang at the same depth, so the strings alone cannot tip it. */
const NOD_SHOWN = 1.25

/** The turn that takes the rest frame to the body's current one, from three of its particles (origin, a point on its x axis, a point up). */
function frameOf(w: World, o: number, a: number, b: number, c: number, out: Quaternion) {
  const x = w.x
  ex.set(x[b * 3] - x[a * 3], x[b * 3 + 1] - x[a * 3 + 1], x[b * 3 + 2] - x[a * 3 + 2]).normalize()
  ey.set(x[c * 3] - x[o * 3], x[c * 3 + 1] - x[o * 3 + 1], x[c * 3 + 2] - x[o * 3 + 2])
  ey.addScaledVector(ex, -ey.dot(ex)).normalize()
  ez.crossVectors(ex, ey)
  mat.makeBasis(ex, ey, ez)
  return out.setFromRotationMatrix(mat)
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** The direction from particle `a` to `b`, seen from inside the frame `q`. */
function localDir(w: World, a: number, b: number, q: Quaternion, out: Vector3) {
  const x = w.x
  out.set(x[b * 3] - x[a * 3], x[b * 3 + 1] - x[a * 3 + 1], x[b * 3 + 2] - x[a * 3 + 2]).normalize()
  return out.applyQuaternion(qa.copy(q).invert())
}

export interface LegAngles {
  lift: number
  spread: number
}

/** Sets the paper joints from the solver's particles, and writes where each drawn string meets the paper into `ends` (three numbers per string). */
export function applyMarionette(rig: PuppetRig, m: Marionette, ends: Float64Array) {
  const w = m.world
  const x = w.x

  // pelvis, waist, neck: each body's frame comes from its own particles
  frameOf(w, P.pel, P.hipL, P.hipR, P.W, qp)
  rig.pelvis.position.set(x[P.pel * 3], x[P.pel * 3 + 1], x[P.pel * 3 + 2])
  rig.pelvis.quaternion.copy(qp)

  frameOf(w, P.W, P.shL, P.shR, P.N, qt)
  rig.torso.quaternion.copy(qa.copy(qp).invert().multiply(qt))

  frameOf(w, P.N, P.earL, P.earR, P.hC, qh)
  rig.headPivot.quaternion.copy(qa.copy(qt).invert().multiply(qh))
  // nodding: the paddle's tilt is passed to the head, nose down when the paddle's front goes down
  rig.headPivot.quaternion.multiply(qa.setFromAxisAngle(AXIS_X, NOD_SHOWN * m.bar.value.headNod))

  // arms: the upper arm's direction gives the shoulder's raise and swing forward; the forearm's gives the elbow
  for (const s of [-1, 1] as const) {
    const arm = s < 0 ? rig.armL : rig.armR
    const sh = s < 0 ? P.shL : P.shR
    const el = s < 0 ? P.elbL : P.elbR
    const wr = s < 0 ? P.wrL : P.wrR
    localDir(w, sh, el, qt, va)
    const fwd = Math.asin(clamp(va.z, -1, 1))
    const raise = Math.atan2(va.x, -va.y)
    arm.shoulder.rotation.set(-fwd, 0, raise)
    qs.copy(qt).multiply(arm.shoulder.quaternion)
    localDir(w, el, wr, qs, va)
    arm.elbow.rotation.set(0, 0, clamp(Math.atan2(va.x, -va.y), -MAX_ELBOW, MAX_ELBOW))
  }

  // legs: thigh direction gives lift and spread, the shin gives the knee; the foot is kept level on the floor
  const yaw = Math.atan2(-(2 * (qp.x * qp.z - qp.w * qp.y)), 1 - 2 * (qp.y * qp.y + qp.z * qp.z))
  const angles: LegAngles[] = []
  for (const s of [-1, 1] as const) {
    const leg = s < 0 ? rig.legL : rig.legR
    const hip = s < 0 ? P.hipL : P.hipR
    const kn = s < 0 ? P.knL : P.knR
    const an = s < 0 ? P.anL : P.anR
    localDir(w, hip, kn, qp, va)
    const c = Math.asin(clamp(va.x, -1, 1))
    const lift = Math.atan2(va.z, -va.y)
    leg.hip.rotation.set(-lift, 0, c)
    qb.copy(qp).multiply(leg.hip.quaternion)
    localDir(w, kn, an, qb, va)
    const knee = clamp(Math.atan2(-va.z, -va.y), -0.1, 1.7)
    leg.knee.rotation.set(knee, 0, 0)
    qb.multiply(leg.knee.quaternion)
    qc.setFromEuler(eul.set(0, yaw, 0))
    leg.ankle.quaternion.copy(qb.invert().multiply(qc))
    angles.push({ lift, spread: s * c })
  }
  swingPanels(rig, { legLLift: angles[0].lift, legRLift: angles[1].lift, legLSpread: angles[0].spread, legRSpread: angles[1].spread })

  // where each string meets the paper: at its particle, a hair in front of the piece it is tied to
  STRINGS.forEach((str, i) => {
    const q = bodyQ[str.end.body === 'pelvis' ? 0 : str.end.body === 'torso' ? 1 : 2]
    va.set(...str.end.at).applyQuaternion(q)
    ends[i * 3] = x[str.particle * 3] + va.x
    ends[i * 3 + 1] = x[str.particle * 3 + 1] + va.y
    ends[i * 3 + 2] = x[str.particle * 3 + 2] + va.z
  })
}
