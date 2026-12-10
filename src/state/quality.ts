import { create } from 'zustand'

export type QualityTier = 'low' | 'medium' | 'high'

export interface QualityState {
  tier: QualityTier
  setTier: (t: QualityTier) => void
}

function initialTier(): QualityTier {
  const q = new URLSearchParams(window.location.search).get('q')
  return q === 'low' || q === 'medium' || q === 'high' ? q : 'high'
}

export const useQuality = create<QualityState>((set) => ({
  tier: initialTier(),
  setTier: (tier) => set({ tier }),
}))

export const QUALITY = {
  low: { dprMax: 1.25, shadowMap: 1024, motes: 40, postFx: false },
  medium: { dprMax: 1.75, shadowMap: 2048, motes: 80, postFx: true },
  high: { dprMax: 2, shadowMap: 2048, motes: 140, postFx: true },
} as const
