import { CONTROL_KEYS, type ControlKey, type ControlPose } from '../rig/control'
import { useDirector } from '../state/director'
import { useProps } from '../state/props'
import { usePuppet } from '../state/puppet'
import { REST_STAGE, useStage } from '../state/stage'
import type { Host } from './Director'
import { sound } from './sound'
import type { Cue } from './types'

const ease = (u: number) => u * u * (3 - 2 * u)

interface Scratch {
  /** For a level that moves: where it started. */
  from: number
  /** For an easing of the strings: how much of the whole it has already added (0 to 1). */
  prev: number
  by: Partial<ControlPose>
  done: boolean
}

/**
 * The real host: turns each cue into what the theatre already knows how to do. It only ever uses the doors the audience's own
 * hands use (the move requests, the control pose, the hold key), so a scripted show is the same puppet, played by a script.
 */
export class Stagehand implements Host {
  /** What `move` has added to the control pose, so `settle` can take back exactly that. */
  private applied: Partial<Record<ControlKey, number>> = {}
  private scratch = new WeakMap<Cue, Scratch>()
  /** The id of the last move request made here. A different id means a hand asked for one, and has taken over. */
  clipId = usePuppet.getState().clipReq.id
  private restoring = false

  private data(cue: Cue): Scratch {
    return this.scratch.get(cue) ?? this.fresh(cue)
  }

  /** A cue starts with a clean slate each time it begins: the same show can be played again. */
  private fresh(cue: Cue): Scratch {
    const s: Scratch = { from: 0, prev: 0, by: {}, done: false }
    this.scratch.set(cue, s)
    return s
  }

  /** Runs something that may ask for a move, and notes that the request was ours. */
  private asking(fn: () => void) {
    fn()
    this.clipId = usePuppet.getState().clipReq.id
  }

  begin(cue: Cue) {
    const a = cue.a
    const s = this.fresh(cue)
    switch (a.k) {
      case 'clip':
        this.asking(() => usePuppet.getState().playClip(a.name))
        break
      case 'stopClips':
        this.asking(() => usePuppet.getState().playClip(null))
        break
      case 'reset':
        this.applied = {}
        this.asking(() => usePuppet.getState().letGo())
        break
      case 'tidy':
        useProps.getState().tidy()
        break
      case 'curtain':
      case 'house':
      case 'spot':
        this.restoring = false
        s.from = useStage.getState()[a.k]
        break
      case 'move':
        s.by = a.by
        break
      case 'settle':
        s.by = {}
        for (const k of CONTROL_KEYS) if (this.applied[k]) s.by[k] = -this.applied[k]!
        break
      case 'expr':
        usePuppet.getState().setExpr(a.name)
        break
      case 'hand':
        usePuppet.getState().setHand(a.side, a.pose)
        break
      case 'say':
        useDirector.setState({ caption: a.text })
        break
      case 'sound':
        if (useDirector.getState().soundOn) sound.play(a.name)
        break
      case 'take':
        this.tryTake(s)
        break
      case 'put':
        if (useProps.getState().holding > 0) useProps.getState().hold()
        break
      case 'view':
        if (usePuppet.getState().closeIn !== a.close) usePuppet.getState().toggle('closeIn')
        break
    }
  }

  apply(cue: Cue, u: number) {
    const a = cue.a
    const s = this.data(cue)
    switch (a.k) {
      case 'curtain':
      case 'house':
      case 'spot':
        useStage.setState({ [a.k]: s.from + (a.to - s.from) * ease(u) })
        break
      case 'move':
      case 'settle':
        this.ease(s, u)
        break
      case 'take':
        this.tryTake(s)
        break
    }
  }

  end(cue: Cue) {
    const a = cue.a
    if (a.k === 'curtain' || a.k === 'house' || a.k === 'spot') {
      useStage.setState({ [a.k]: a.to })
    } else if (a.k === 'move' || a.k === 'settle') {
      this.ease(this.data(cue), 1)
    } else if (a.k === 'say') {
      // a later line may already have taken the slip
      if (useDirector.getState().caption === a.text) useDirector.setState({ caption: null })
    }
  }

  /** The show was stopped part-way: the strings let go of what the script held, the slip clears, and the stage comes back up. */
  abort() {
    const undo: Partial<ControlPose> = {}
    for (const k of CONTROL_KEYS) if (this.applied[k]) undo[k] = -this.applied[k]!
    this.applied = {}
    usePuppet.getState().commitControl(undo)
    this.asking(() => usePuppet.getState().playClip(null))
    useDirector.setState({ caption: null, pausedBy: null })
    this.restoring = true
  }

  /** Eases the stage back to how it is lit for play. Called every frame by the runner. */
  update(dt: number) {
    if (!this.restoring) return
    const k = 1 - Math.exp(-dt * 3)
    const st = useStage.getState()
    const next = { curtain: st.curtain, house: st.house, spot: st.spot }
    let settled = true
    for (const key of ['curtain', 'house', 'spot'] as const) {
      next[key] += (REST_STAGE[key] - next[key]) * k
      if (Math.abs(REST_STAGE[key] - next[key]) < 0.004) next[key] = REST_STAGE[key]
      else settled = false
    }
    useStage.setState(next)
    if (settled) this.restoring = false
  }

  /** Adds this cue's share of the way from `prev` to `u`, and keeps count of what has really been added (the strings have limits). */
  private ease(s: Scratch, u: number) {
    const e = ease(u)
    const d = e - s.prev
    if (d === 0) return
    s.prev = e
    const keys = Object.keys(s.by) as ControlKey[]
    if (!keys.length) return
    const patch: Partial<ControlPose> = {}
    const before = usePuppet.getState().control
    for (const k of keys) patch[k] = s.by[k]! * d
    const was = keys.map((k) => before[k])
    usePuppet.getState().commitControl(patch)
    const after = usePuppet.getState().control
    keys.forEach((k, i) => {
      this.applied[k] = (this.applied[k] ?? 0) + (after[k] - was[i])
    })
  }

  private tryTake(s: Scratch) {
    if (s.done) return
    const p = useProps.getState()
    if (p.holding === 0 && p.reach) {
      p.hold()
      s.done = true
    }
  }
}
