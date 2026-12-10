import type { ArmRig, LegRig } from './Costume'
import type { PuppetRig } from './buildPuppet'
import { DIM, HAND_POSES, type HandPose, type Pose } from './spec'

/** Fraction of a leg's motion that each skirt panel follows (outer panels most, the centre least). */
const PANEL_FOLLOW = [1, 0.95, 0.9, 0.95, 1]

function arm(a: ArmRig, s: -1 | 1, raise: number, fwd: number, elbow: number) {
  // outward is -x on the audience's left arm and +x on the right; forward is +z
  a.shoulder.rotation.set(-fwd, 0, s * raise)
  a.elbow.rotation.set(0, 0, -s * elbow)
}

function leg(l: LegRig, s: -1 | 1, lift: number, knee: number, spread: number) {
  l.hip.rotation.set(-lift, 0, s * spread)
  l.knee.rotation.set(knee, 0, 0)
  l.ankle.rotation.set(lift - knee, 0, 0)
}

export function setHandPose(hands: Record<HandPose, { visible: boolean }>, pose: HandPose) {
  for (const p of HAND_POSES) hands[p].visible = p === pose
}

/** Writes a pose (radians, and `hover` in metres) onto the rig's joints. */
export function applyPose(rig: PuppetRig, p: Pose) {
  // the pelvis is where the pose puts it: no sideways offset or turn left over from hanging on strings
  rig.pelvis.position.set(0, DIM.pelvisY + p.hover, 0)
  rig.pelvis.rotation.set(0, 0, 0)
  rig.torso.rotation.set(p.torsoBow, p.torsoTwist, p.torsoLean)
  rig.headPivot.rotation.set(p.headPitch, p.headYaw, p.headRoll)
  arm(rig.armL, -1, p.armLRaise, p.armLFwd, p.armLElbow)
  arm(rig.armR, 1, p.armRRaise, p.armRFwd, p.armRElbow)
  leg(rig.legL, -1, p.legLLift, p.legLKnee, p.legLSpread)
  leg(rig.legR, 1, p.legRLift, p.legRKnee, p.legRSpread)

  swingPanels(rig, p)
}

/** Skirt panels follow the legs: they swing out with a spread and swing forward with a lifted knee. */
export function swingPanels(rig: PuppetRig, p: Pick<Pose, 'legLLift' | 'legRLift' | 'legLSpread' | 'legRSpread'>) {
  rig.panels.forEach((panel, i) => {
    const left = i < 2 ? p.legLLift : i > 2 ? p.legRLift : Math.max(p.legLLift, p.legRLift)
    const spread = i < 2 ? p.legLSpread : i > 2 ? p.legRSpread : 0
    const sgn = i < 2 ? -1 : 1
    const w = PANEL_FOLLOW[i]
    panel.rotation.set(-left * 0.95 * w, 0, sgn * Math.max(0, spread - 0.03) * 0.8 * w)
  })
}
