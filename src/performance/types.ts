import type { ClipName } from '../animation/clips'
import type { ControlPose } from '../rig/control'
import type { ExpressionName, HandPose } from '../puppet/spec'

export type SoundName = 'chime' | 'swish' | 'page' | 'thud' | 'tap'

/** Everything a cue can ask the theatre to do. The director knows none of the details: it only says when. */
export type Action =
  /** She performs one of her moves. */
  | { k: 'clip'; name: ClipName }
  | { k: 'stopClips' }
  /** The bar and strings go back to where she simply hangs, and the books to where they started: a clean start. */
  | { k: 'reset' }
  | { k: 'tidy' }
  /** The curtain, the house lights and the key spot move to a level over the length of the cue. */
  | { k: 'curtain'; to: number }
  | { k: 'house'; to: number }
  | { k: 'spot'; to: number }
  /** The puppeteer's hand eases the bar, paddle or strings by these amounts, over the length of the cue. */
  | { k: 'move'; by: Partial<ControlPose> }
  /** Eases back everything `move` has added. */
  | { k: 'settle' }
  | { k: 'expr'; name: ExpressionName }
  | { k: 'hand'; side: 'L' | 'R'; pose: HandPose }
  /** A line of dialogue, shown on a paper slip for the length of the cue. */
  | { k: 'say'; text: string }
  | { k: 'sound'; name: SoundName }
  /** Takes the book in reach, trying for the length of the cue; and puts down what she holds. */
  | { k: 'take' }
  | { k: 'put' }
  /** The camera moves in on the puppeteer's view, or back to the whole stage. */
  | { k: 'view'; close: boolean }

/** One thing to do: at `at` seconds, for `dur` seconds (0 for a thing that happens at once). */
export interface Cue {
  at: number
  dur: number
  a: Action
}

/** A piece of script. It lasts `dur` seconds and puts its cues on the timeline when it is given a start. */
export interface Node {
  dur: number
  place: (at: number, out: Cue[]) => void
}

export interface Show {
  id: string
  title: string
  blurb: string
  /** The cues in order of start. */
  cues: Cue[]
  /** Seconds from the first cue to the last thing finishing. */
  duration: number
}
