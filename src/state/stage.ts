import { create } from 'zustand'

/**
 * The parts of the theatre a performance can work: the curtain, and the lights. Plain numbers that the curtain and the lights read
 * every frame, so a cue can move them without the scene re-rendering.
 */
interface StageState {
  /** 0 for the curtains tied back, 1 for them drawn shut. */
  curtain: number
  /** The house and fill lights, 0 (dark) to 1 (as lit for play). */
  house: number
  /** The warm key spot that casts the shadows, 0 to 1. */
  spot: number
}

export const REST_STAGE: StageState = { curtain: 0, house: 1, spot: 1 }

export const useStage = create<StageState>(() => ({ ...REST_STAGE }))
