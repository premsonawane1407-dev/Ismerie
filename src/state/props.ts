import { create } from 'zustand'

interface PropsState {
  /** The physics has loaded and the books are on the tables. */
  ready: boolean
  /** The hand that could take a book right now, if any. */
  reach: 'L' | 'R' | null
  /** How many books she is holding. */
  holding: number
  /** Each request bumps its counter, so the same request can be made twice. */
  holdReq: number
  tidyReq: number
  /** Take the book in reach, or let go of the ones she holds. */
  hold: () => void
  /** Put every book back where it started. */
  tidy: () => void
}

export const useProps = create<PropsState>((set) => ({
  ready: false,
  reach: null,
  holding: 0,
  holdReq: 0,
  tidyReq: 0,
  hold: () => set((s) => ({ holdReq: s.holdReq + 1 })),
  tidy: () => set((s) => ({ tidyReq: s.tidyReq + 1 })),
}))
