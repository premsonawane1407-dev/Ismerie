import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { simSlices } from '../engine/simSlices'
import { useDirector } from '../state/director'
import { usePuppet } from '../state/puppet'
import { director, pauseForHands, stagehand } from './instance'

let sinceShown = 0

/** Gives the director the time each frame, and steps aside when a hand takes the strings or asks for a move of its own. */
export function DirectorRunner() {
  const advance = useThree((s) => s.advance)
  const setFrameloop = useThree((s) => s.setFrameloop)
  const gl = useThree((s) => s.gl)
  const clock = useThree((s) => s.clock)

  // Development only: steps the whole scene by hand, so a show can be run and checked when the page is not being drawn (a hidden
  // tab, or a machine too slow to keep up). `window.__step(seconds, fps)` runs that many seconds, drawing only the last frame.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __step?: (seconds: number, fps?: number) => number }
    w.__step = (seconds, fps = 30) => {
      setFrameloop('never')
      const draw = gl.render.bind(gl)
      let t = clock.elapsedTime
      const n = Math.max(1, Math.round(seconds * fps))
      for (let i = 0; i < n; i++) {
        t += 1 / fps
        gl.render = i === n - 1 ? draw : () => undefined
        advance(t)
      }
      gl.render = draw
      setFrameloop('always')
      return t
    }
    return () => {
      delete w.__step
    }
  }, [advance, setFrameloop, gl, clock])

  useFrame((_, dt) => {
    const p = usePuppet.getState()
    if (p.mode !== 'strings') {
      if (director.mode !== 'idle') director.stop()
      return
    }
    // the show's clock is tied to the simulated time, so a slow frame slows the show a little rather than letting it run ahead
    const s = simSlices(dt)
    const step = s.n * s.h
    if (director.mode === 'playing') {
      if (p.grabbing > 0) pauseForHands()
      else if (p.clipReq.id !== stagehand.clipId) director.stop()
    }
    director.update(step)
    stagehand.update(step)
    sinceShown += step
    if (sinceShown > 0.1 && director.mode !== 'idle') {
      sinceShown = 0
      useDirector.setState({ t: director.t })
    }
  })
  return null
}
