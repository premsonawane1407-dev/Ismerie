import { Vector3 } from 'three'
import { getRig } from '../puppet/rigRef'
import { getMarionette } from '../rig/instance'
import { P } from '../rig/skeleton'
import { usePuppet } from '../state/puppet'
import type { Hands, Side } from './hold'

const v = new Vector3()
const u = new Vector3()

/** Where each of her hands is, from the paper pieces as they are drawn (so a book follows what is seen), and how fast the wrist is moving. */
export function readHands(): Hands {
  const rig = getRig()
  if (!rig || usePuppet.getState().mode !== 'strings') return { L: null, R: null }
  const w = getMarionette().world
  const frame = (side: Side) => {
    const wrist = (side === 'L' ? rig.armL : rig.armR).wrist
    wrist.updateWorldMatrix(true, false)
    // the palm is a little way down from the wrist
    v.set(0, -0.02, 0).applyMatrix4(wrist.matrixWorld)
    u.set(0, 1, 0).transformDirection(wrist.matrixWorld)
    const i = (side === 'L' ? P.wrL : P.wrR) * 3
    return { x: v.x, y: v.y, z: v.z, phi: Math.atan2(-u.x, u.y), vx: w.v[i], vy: w.v[i + 1] }
  }
  return { L: frame('L'), R: frame('R') }
}
