import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { CONTROL_RANGE, type ControlKey, type ControlPose } from '../rig/control'
import { usePuppet } from '../state/puppet'
import { useProps } from '../state/props'
import { toggleShow } from '../performance/instance'
import { useLook } from '../state/look'

/** A held key moves one control at this rate: metres per second for the bar, radians per second for turns. */
const HOLD: Record<string, [ControlKey, number]> = {
  arrowleft: ['x', -0.5],
  arrowright: ['x', 0.5],
  arrowup: ['y', 0.4],
  arrowdown: ['y', -0.4],
  w: ['z', -0.35],
  s: ['z', 0.35],
  q: ['roll', 1.2],
  e: ['roll', -1.2],
  r: ['pitch', 0.8],
  f: ['pitch', -0.8],
  z: ['yaw', 1.2],
  x: ['yaw', -1.2],
  j: ['headTurn', -1.5],
  l: ['headTurn', 1.5],
  i: ['headNod', -1.2],
  k: ['headNod', 1.2],
  u: ['headTilt', -1.2],
  o: ['headTilt', 1.2],
}

/** The number keys draw a string in while held and let it out when released: where it is drawn to, and how fast. */
const PULL: Record<string, { key: ControlKey; to: number; rate: number }> = {
  '1': { key: 'handL', to: 0.34, rate: 1.4 },
  '2': { key: 'handR', to: 0.34, rate: 1.4 },
  '3': { key: 'kneeL', to: 0.12, rate: 0.5 },
  '4': { key: 'kneeR', to: 0.12, rate: 0.5 },
  '5': { key: 'bow', to: 0.18, rate: 0.4 },
}

const typing = (t: EventTarget | null) => {
  const tag = (t as HTMLElement | null)?.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

/** Keyboard control of the bar, the head paddle and the strings. See the "How to play" card for the keys. */
export function KeyboardInput() {
  const held = useRef(new Set<string>())
  /** Keys pressed since the last frame, so a tap shorter than a frame still counts for one. */
  const tapped = useRef(new Set<string>())
  /** Strings the keys have drawn in, so they can be let out again when the key lifts. */
  const lifted = useRef(new Set<string>())

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === 'escape') {
        const s = usePuppet.getState()
        if (s.help || s.moves || s.show || s.hands) {
          s.closeCards()
          e.preventDefault()
        }
      } else if (k === ' ') {
        // a focused button would also take the space as a click
        if ((e.target as HTMLElement | null)?.tagName === 'BUTTON') return
        usePuppet.getState().letGo()
        e.preventDefault()
      } else if (k === 'h' || k === '?') {
        if (!e.repeat) usePuppet.getState().toggle('help')
      } else if (k === 'c') {
        if (!e.repeat) usePuppet.getState().toggle('closeIn')
      } else if (k === 'b') {
        if (!e.repeat) usePuppet.getState().toggle('superClose')
      } else if (k === 'm') {
        if (!e.repeat) usePuppet.getState().toggle('moves')
      } else if (k === 'v') {
        if (!e.repeat) useLook.getState().toggle()
      } else if (k === 'p') {
        if (!e.repeat) toggleShow()
      } else if (k === 'g') {
        if (!e.repeat) useProps.getState().hold()
      } else if (k === 't') {
        if (!e.repeat) useProps.getState().tidy()
      } else if (HOLD[k] || PULL[k]) {
        held.current.add(k)
        tapped.current.add(k)
        e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => held.current.delete(e.key.toLowerCase())
    const blur = () => held.current.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])

  useFrame((_, dt) => {
    const st = usePuppet.getState()
    if (st.mode !== 'strings') return
    const step = Math.min(dt, 0.05)
    const patch: Partial<ControlPose> = {}
    let any = false
    const add = (key: ControlKey, v: number) => {
      const [lo, hi] = CONTROL_RANGE[key]
      patch[key] = Math.min(hi, Math.max(lo, (patch[key] ?? st.control[key]) + v))
      any = true
    }
    const down = new Set([...held.current, ...tapped.current])
    tapped.current.clear()
    for (const k of down) {
      const h = HOLD[k]
      if (h) add(h[0], h[1] * step)
    }
    for (const [k, p] of Object.entries(PULL)) {
      const cur = patch[p.key] ?? st.control[p.key]
      if (down.has(k)) {
        lifted.current.add(k)
        if (cur < p.to) add(p.key, Math.min(p.rate * step, p.to - cur))
      } else if (lifted.current.has(k)) {
        if (cur > 0) add(p.key, -Math.min(p.rate * step, cur))
        else lifted.current.delete(k)
      }
    }
    if (any) usePuppet.setState({ control: { ...st.control, ...patch } })
  })
  return null
}
