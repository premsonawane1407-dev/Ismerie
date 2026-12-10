import { create } from 'zustand'

export type QualityTier = 'low' | 'medium' | 'high'
/** What the person chose: a fixed tier, or "auto", which starts high and steps down if the stage cannot keep up. */
export type QualityChoice = 'auto' | QualityTier

const ORDER: QualityTier[] = ['high', 'medium', 'low']

export interface QualityState {
  /** The tier in use now. */
  tier: QualityTier
  choice: QualityChoice
  /** A line to tell the person that auto lowered the picture, shown for a few seconds. */
  notice: string
  setTier: (t: QualityTier) => void
  choose: (c: QualityChoice) => void
  /** Called by the frame monitor in auto mode: one step lower, if there is one. Never goes back up by itself. */
  lower: () => void
  clearNotice: () => void
}

function fromAddress(): QualityTier | null {
  const q = new URLSearchParams(window.location.search).get('q')
  return q === 'low' || q === 'medium' || q === 'high' ? q : null
}

const forced = fromAddress()

export const useQuality = create<QualityState>((set, get) => ({
  tier: forced ?? 'high',
  choice: forced ?? 'auto',
  notice: '',
  setTier: (tier) => set({ tier, choice: tier }),
  choose: (choice) => set(choice === 'auto' ? { choice } : { choice, tier: choice, notice: '' }),
  lower: () => {
    const s = get()
    if (s.choice !== 'auto') return
    const next = ORDER[ORDER.indexOf(s.tier) + 1]
    if (next) set({ tier: next, notice: `The picture was lowered to ${next} to keep the show smooth. You can change this in Moves.` })
  },
  clearNotice: () => set({ notice: '' }),
}))

// development only: lets the browser tests reach the store
if (import.meta.env.DEV) (window as unknown as { __quality: typeof useQuality }).__quality = useQuality

export const QUALITY = {
  low: { dprMax: 1.25, shadowMap: 1024, motes: 40, postFx: false },
  medium: { dprMax: 1.75, shadowMap: 2048, motes: 80, postFx: true },
  high: { dprMax: 2, shadowMap: 2048, motes: 140, postFx: true },
} as const
