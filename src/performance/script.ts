import { CLIPS, type ClipName } from '../animation/clips'
import type { ControlPose } from '../rig/control'
import type { ExpressionName, HandPose } from '../puppet/spec'
import type { Action, Cue, Node, Show, SoundName } from './types'

/**
 * A small language for writing a performance. A show is made of pieces; `seq` puts pieces one after another and `par` starts them
 * together, so a script reads like the plan for a scene:
 *
 *   seq(par(lights(1, 3), curtain(0, 3)), clip('wave'), say('Hello.', 2))
 *
 * `compile` turns it into a flat list of timed cues, which is all the director needs.
 */

const leaf = (dur: number, a: Action, cueDur = dur): Node => ({
  dur,
  place: (at, out) => {
    out.push({ at, dur: cueDur, a })
  },
})

/** Does nothing for `s` seconds. */
export const wait = (s: number): Node => ({ dur: s, place: () => undefined })

/** Pieces one after another. */
export const seq = (...nodes: Node[]): Node => ({
  dur: nodes.reduce((t, n) => t + n.dur, 0),
  place: (at, out) => {
    let t = at
    for (const n of nodes) {
      n.place(t, out)
      t += n.dur
    }
  },
})

/** Pieces started together; this one lasts as long as the longest. */
export const par = (...nodes: Node[]): Node => ({
  dur: nodes.reduce((m, n) => Math.max(m, n.dur), 0),
  place: (at, out) => {
    for (const n of nodes) n.place(at, out)
  },
})

/** Starts a piece `s` seconds into the stretch it is given, without making the stretch any shorter. */
export const after = (s: number, n: Node): Node => ({ dur: s + n.dur, place: (at, out) => n.place(at + s, out) })

/** She performs a move. It lasts as long as the move does, or `hold` seconds for one that loops. */
export const clip = (name: ClipName, hold?: number): Node => {
  const c = CLIPS[name]
  if (c.loop && hold === undefined) throw new Error(`"${name}" loops, so say how long: clip("${name}", seconds)`)
  return leaf(hold ?? c.duration, { k: 'clip', name }, 0)
}
export const stopClips = (): Node => leaf(0, { k: 'stopClips' })
/** A clean start: the bar and strings let go, the books back on their tables. */
export const reset = (): Node => leaf(0, { k: 'reset' })
export const tidy = (): Node => leaf(0, { k: 'tidy' })

/** The curtain, drawn (1) or tied back (0), reached over `over` seconds. */
export const curtain = (to: number, over = 0): Node => leaf(over, { k: 'curtain', to })
/** The house and fill lights. */
export const house = (to: number, over = 0): Node => leaf(over, { k: 'house', to })
/** The warm key spot. */
export const spot = (to: number, over = 0): Node => leaf(over, { k: 'spot', to })

/** The puppeteer eases the bar, paddle or strings by these amounts over `over` seconds. */
export const move = (by: Partial<ControlPose>, over: number): Node => leaf(over, { k: 'move', by })
/** Eases the bar, paddle and strings back to where `move` found them. */
export const settle = (over: number): Node => leaf(over, { k: 'settle' })

export const expr = (name: ExpressionName): Node => leaf(0, { k: 'expr', name })
export const hand = (side: 'L' | 'R', pose: HandPose): Node => leaf(0, { k: 'hand', side, pose })

/** A line of dialogue on the paper slip for `hold` seconds. */
export const say = (text: string, hold = 2.5): Node => leaf(hold, { k: 'say', text })
export const sound = (name: SoundName): Node => leaf(0, { k: 'sound', name })

/** Takes the book in reach. It tries for `within` seconds, so a hand that is still arriving is not missed. */
export const take = (within = 2): Node => leaf(within, { k: 'take' })
export const put = (): Node => leaf(0, { k: 'put' })

/** The camera moves in to the puppeteer's view (true), or back to the whole stage (false). */
export const view = (close: boolean): Node => leaf(0, { k: 'view', close })

export function show(id: string, title: string, blurb: string, root: Node): Show {
  const cues: Cue[] = []
  root.place(0, cues)
  // a stable sort: cues that start together keep the order they were written in
  const ordered = cues.map((c, i) => ({ c, i })).sort((a, b) => a.c.at - b.c.at || a.i - b.i).map((x) => x.c)
  const end = ordered.reduce((m, c) => Math.max(m, c.at + c.dur), root.dur)
  return { id, title, blurb, cues: ordered, duration: end }
}
