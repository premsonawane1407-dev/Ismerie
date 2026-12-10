import { create } from 'zustand'

export type ShowState = 'idle' | 'playing' | 'paused' | 'done'

/** What the screen shows of the performance. The director itself lives in `performance/`. */
interface DirectorState {
  state: ShowState
  /** Seconds into the show, updated a few times a second. */
  t: number
  duration: number
  title: string
  speed: number
  /** The line of dialogue on the paper slip, or null. */
  caption: string | null
  captionsOn: boolean
  soundOn: boolean
  /** Why it is paused: the button, or a hand that took the strings. */
  pausedBy: 'button' | 'hands' | null
}

export const useDirector = create<DirectorState>(() => ({
  state: 'idle',
  t: 0,
  duration: 0,
  title: '',
  speed: 1,
  caption: null,
  captionsOn: true,
  soundOn: true,
  pausedBy: null,
}))
