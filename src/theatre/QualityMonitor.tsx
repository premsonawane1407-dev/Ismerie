import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { FrameMonitor } from '../engine/frameMonitor'
import { useQuality } from '../state/quality'

/** In auto mode, steps the picture down one tier when the stage cannot keep up (see engine/frameMonitor.ts), and tells the person. */
export function QualityMonitor() {
  const monitor = useRef(new FrameMonitor())
  const choice = useQuality((s) => s.choice)
  const tier = useQuality((s) => s.tier)
  const notice = useQuality((s) => s.notice)

  // a new tier, or a change of mode, gets its own fair test
  useEffect(() => {
    monitor.current.reset()
  }, [choice, tier])

  // the notice goes away by itself
  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => useQuality.getState().clearNotice(), 8000)
    return () => window.clearTimeout(id)
  }, [notice])

  useFrame((_, dt) => {
    if (choice !== 'auto') return
    if (monitor.current.frame(dt * 1000) === 'down') useQuality.getState().lower()
  })
  return null
}
