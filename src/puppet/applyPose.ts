import type { ArmRig, LegRig } from './Costume'
import type { PuppetRig } from './buildPuppet'
import { DIM, HAND_POSES, type HandPose, type Pose } from './spec'

/**
 * How much each skirt panel, counting from the leg's own side, follows that leg. The whole front over a leg rides up with its
 * knee, and the cloth eases off toward the far side, so neighbours never differ by much and no slit opens between them.
 */
const LIFT_FOLLOW = [1, 1, 0.85, 0.25, 0.04]
const SPREAD_FOLLOW = [1, 0.7, 0.3, 0.06, 0]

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
  const last = rig.panels.length - 1
  rig.panels.forEach((panel, i) => {
    const j = last - i // the same panel counted from the other side
    const lift = Math.max(p.legLLift * LIFT_FOLLOW[i], p.legRLift * LIFT_FOLLOW[j])
    const out = (spread: number, w: number) => Math.max(0, spread - 0.03) * 0.8 * w
    panel.rotation.set(-lift * 0.95, 0, out(p.legRSpread, SPREAD_FOLLOW[j]) - out(p.legLSpread, SPREAD_FOLLOW[i]))
  })
}
