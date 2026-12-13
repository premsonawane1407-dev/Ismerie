import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { disposeObject } from '../engine/disposal'
import { reducedMotion } from '../engine/motion'
import { paperStepped } from '../engine/paperClock'
import { useLook } from '../state/look'
import { usePuppet, type Cadence } from '../state/puppet'
import { PUPPET_ORIGIN } from '../theatre/stageConfig'
import { getMarionette } from '../rig/instance'
import { stringEnds } from '../strings/stringEnds'
import { applyPose, setHandPose } from './applyPose'
import { applyMarionette } from './applyMarionette'
import { buildPuppet } from './buildPuppet'
import { getIsmerieRig } from './ismerie/current'
import { setRig } from './rigRef'
import { EXPRESSIONS, POSE_KEYS, REST_POSE, type ExprValues, type Pose } from './spec'

/**
 * The cadence setting (D12): how often the paper pieces update, in seconds between updates (0 is every frame), how often while a
 * hand holds the bar or a string (a little faster, so the puppet answers the hand), and how much each gap varies by chance.
 */
const CADENCE: Record<Cadence, { step: number; held: number; jitter: number }> = {
  smooth: { step: 0, held: 0, jitter: 0 },
  handmade: { step: 1 / 24, held: 1 / 36, jitter: 0.12 },
  stopMotion: { step: 1 / 12, held: 1 / 24, jitter: 0.1 },
}

/** A blink lasts about a quarter of a second: the lid drops fast, then lifts a little more slowly. */
const BLINK_TIME = 0.26
const blinkCurve = (ph: number) => (ph < 0.38 ? Math.sin((Math.PI / 2) * (ph / 0.38)) : Math.cos((Math.PI / 2) * ((ph - 0.38) / 0.62)))

/** `?blink=0..1` holds the eyes at that blink amount, for checking the lid shapes. */
let holdBlink = typeof window === 'undefined' ? NaN : parseFloat(new URLSearchParams(window.location.search).get('blink') ?? '')
// development only: hold the eyes at a blink amount from the console or a test (NaN lets her blink on her own)
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __holdBlink: (v: number) => void }).__holdBlink = (v) => (holdBlink = v)


/**
 * The paper librarian, standing in the clear centre of the stage. Her pieces update at the chosen cadence (by default about
 * 24 times a second with a little timing irregularity); the targets are eased smoothly. Reduced motion forces smooth.
 */
export function Puppet() {
  const paper = useMemo(() => buildPuppet(), [])
  // the textured librarian is built the first time she is asked for; until then, and if her pictures are missing, the paper one stays
  const look = useLook((s) => s.look)
  const ready = useLook((s) => s.status === 'ready')
  const textured = ready ? getIsmerieRig() : null
  const rig = look === 'textured' && textured ? textured : paper
  useEffect(() => {
    setRig(rig)
    return () => setRig(null)
  }, [rig])
  useEffect(() => () => disposeObject(paper.root), [paper])

  const cur = useRef<Pose>({ ...REST_POSE })
  const curExpr = useRef<ExprValues>({ ...EXPRESSIONS.gentleSmile })
  const acc = useRef(0)
  const nextStep = useRef(0)
  const blink = useRef({ next: 2.5, t: -1 })
  const lastHands = useRef('')
  useFrame(({ clock }, dt) => {
    const st = usePuppet.getState()
    const calm = reducedMotion()
    const cad = calm ? CADENCE.smooth : CADENCE[st.cadence]
    acc.current += Math.min(dt, 0.1)
    if (cad.step > 0 && acc.current < nextStep.current) return
    const d = acc.current
    // keep the part of the wait that ran over, so the average rate stays true on any screen (a 60 Hz one steps on 2 and 3 frames alternately)
    acc.current = cad.step > 0 ? Math.min(acc.current - nextStep.current, cad.step) : 0
    // for tests in development: how many times the paper has updated
    if (import.meta.env.DEV) (window as unknown as { __paperSteps: number }).__paperSteps = ((window as unknown as { __paperSteps?: number }).__paperSteps ?? 0) + 1
    const t = clock.elapsedTime
    nextStep.current = cad.step > 0 ? (st.grabbing > 0 ? cad.held : cad.step) * (1 - cad.jitter + Math.random() * 2 * cad.jitter) : 0
    const k = 1 - Math.exp(-d * 9)
    const idle = st.idle && !calm

    // 'strings': the paper follows the marionette solver (stepped every frame by MarionetteRig).
    // 'pose': ease the joints toward the slider values directly.
    let headYaw: number
    if (st.mode === 'strings') {
      applyMarionette(rig, getMarionette(), stringEnds)
      headYaw = rig.headPivot.rotation.y
    } else {
      const target: Pose = { ...st.pose }
      if (st.autoTurn) target.headYaw = Math.sin(t * 0.9) * 0.6
      for (const key of POSE_KEYS) cur.current[key] += (target[key] - cur.current[key]) * k

      const shown: Pose = { ...cur.current }
      if (idle) {
        shown.hover += Math.sin(t * 1.1) * 0.004
        shown.torsoLean += Math.sin(t * 0.6) * 0.012
        shown.armLRaise += Math.sin(t * 0.9) * 0.02
        shown.armRRaise += Math.sin(t * 0.9 + 1.2) * 0.02
        shown.headRoll += Math.sin(t * 0.7 + 0.5) * 0.015
      }
      applyPose(rig, shown)
      headYaw = shown.headYaw
    }
    rig.torso.scale.y = idle ? 1 + Math.sin(t * 1.7) * 0.005 : 1

    // ease the expression, and blink now and then
    const goal = EXPRESSIONS[st.expr]
    const e = curExpr.current
    e.open += (goal.open - e.open) * k
    e.gazeX += (goal.gazeX - e.gazeX) * k
    e.gazeY += (goal.gazeY - e.gazeY) * k
    e.browLRaise += (goal.browLRaise - e.browLRaise) * k
    e.browLTilt += (goal.browLTilt - e.browLTilt) * k
    e.browRRaise += (goal.browRRaise - e.browRRaise) * k
    e.browRTilt += (goal.browRTilt - e.browRTilt) * k
    e.mouth = goal.mouth

    const b = blink.current
    let blinkAmt = 0
    if (idle) {
      if (b.t < 0 && t > b.next) b.t = t
      if (b.t >= 0) {
        const ph = (t - b.t) / BLINK_TIME
        if (ph >= 1) {
          b.t = -1
          // now and then she blinks twice in a row
          b.next = Math.random() < 0.18 ? t + 0.14 : t + 2.4 + Math.random() * 3.2
        } else blinkAmt = blinkCurve(ph)
      }
    }
    if (!Number.isNaN(holdBlink)) blinkAmt = holdBlink
    rig.face.setExpression(e, blinkAmt, d)

    // loose locks sway a little
    rig.hair.lockL.rotation.z = idle ? Math.sin(t * 1.3) * 0.05 + headYaw * 0.15 : 0
    rig.hair.lockR.rotation.z = idle ? Math.sin(t * 1.1 + 1) * 0.05 - headYaw * 0.15 : 0

    if (lastHands.current !== st.handL + st.handR) {
      lastHands.current = st.handL + st.handR
      setHandPose(rig.armL.hands, st.handL)
      setHandPose(rig.armR.hands, st.handR)
    }
    // everything else made of paper steps in time with her
    paperStepped()
  })

  const at = PUPPET_ORIGIN as unknown as [number, number, number]
  return (
    <>
      <primitive object={paper.root} position={at} visible={rig === paper} />
      {textured && <primitive object={textured.root} position={at} visible={rig === textured} />}
    </>
  )
}
