import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { usePuppet } from '../state/puppet'
import { FIT } from './stageConfig'

const FULL_TARGET = new Vector3(0, 1.0, -0.2)

/** Named shots. `dist` closes in on a part of the set; they also serve as fixed views for visual checks. */
export const SHOTS = {
  window: { target: [0, 0.95, -1.2], dist: 2.4 },
  puppet: { target: [0, 0.5, -0.3], dist: 2.0 },
  strings: { target: [0, 0.74, -0.3], dist: 2.7 },
  /** The puppeteer's view: the bar, its handles and the puppet, large enough to take hold of. */
  play: { target: [0, 0.9, -0.3], dist: 3.4 },
  upper: { target: [0, 0.72, -0.3], dist: 1.2 },
  face: { target: [0, 0.83, -0.3], dist: 0.8 },
  desk: { target: [1.12, 0.4, -0.6], dist: 2.0 },
  chair: { target: [-1.14, 0.4, -0.6], dist: 2.0 },
  curtain: { target: [-1.18, 1.7, 0.05], dist: 2.2 },
  valance: { target: [0, 2.0, 0.1], dist: 2.4 },
  floor: { target: [0, 0.15, -0.4], dist: 2.6 },
  shelf: { target: [1.1, 0.75, -1.2], dist: 2.2 },
  rig: { target: [0, 1.65, -0.3], dist: 2.4 },
} as const

export type ShotName = keyof typeof SHOTS

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function requestedShot(): ShotName | null {
  const s = new URLSearchParams(window.location.search).get('shot')
  return s && s in SHOTS ? (s as ShotName) : null
}

/**
 * Fits the proscenium to any viewport (the narrow lens keeps proportions steady while preserving real
 * depth), then adds a small pointer-driven sway so the paper layers show parallax.
 */
export function CameraManager() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const state = useRef({ yaw: 0, pitch: 0 })
  /** 0 for the whole stage, 1 for the puppeteer's view. */
  const blend = useRef(0)
  const reduced = useRef(false)
  const shot = useMemo(requestedShot, [])
  const target = useMemo(() => (shot ? new Vector3(...SHOTS[shot].target) : FULL_TARGET.clone()), [shot])

  useEffect(() => {
    reduced.current = prefersReducedMotion()
  }, [])

  useFrame(({ pointer }, dt) => {
    const aspect = size.width / Math.max(1, size.height)
    const tanHalf = Math.tan(MathUtils.degToRad(FIT.fov) / 2)
    const fitDist = Math.max((FIT.yMax - FIT.yMin) / (2 * tanHalf), FIT.width / (2 * tanHalf * aspect))
    const baseDist = shot ? SHOTS[shot].dist : fitDist
    blend.current += ((!shot && usePuppet.getState().closeIn ? 1 : 0) - blend.current) * (1 - Math.exp(-dt * 4))
    const e = blend.current
    const play = SHOTS.play
    const dist = baseDist + (play.dist - baseDist) * e

    const k = 1 - Math.exp(-dt * 3)
    // the view holds steady while a hand is on the bar, so the hand and the puppet do not slide against each other
    const still = reduced.current || !!shot || usePuppet.getState().grabbing > 0
    const tYaw = still ? 0 : -pointer.x * 0.05
    const tPitch = still ? 0 : pointer.y * 0.02
    state.current.yaw += (tYaw - state.current.yaw) * k
    state.current.pitch += (tPitch - state.current.pitch) * k

    const { yaw, pitch } = state.current
    const lift = (shot ? 0.08 : 0.28) * (1 - e) + 0.08 * e
    const tx = target.x + (play.target[0] - target.x) * e
    const ty = target.y + (play.target[1] - target.y) * e
    const tz = target.z + (play.target[2] - target.z) * e
    camera.position.set(tx + Math.sin(yaw) * dist, ty + lift + Math.sin(pitch) * dist, tz + Math.cos(yaw) * dist)
    camera.lookAt(tx, ty + (shot ? 0 : 0.05) * (1 - e), tz)

    // keep the depth range tight so thin stacked layers never z-fight
    const near = Math.max(0.3, dist - 2.4)
    const far = dist + 3.6
    if (camera.fov !== FIT.fov || camera.near !== near || camera.far !== far) {
      camera.fov = FIT.fov
      camera.near = near
      camera.far = far
      camera.updateProjectionMatrix()
    }
  })
  return null
}
