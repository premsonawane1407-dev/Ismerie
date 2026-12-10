import { paintWood, PALETTE } from '../art/painters'
import { cached } from '../art/textures'
import type { PaperSpec } from '../paper/material'

/** Gold-foil paper: the one deliberately glossy material. */
export const foil = (seed = 1): PaperSpec => ({
  color: PALETTE.gold,
  metalness: 0.5,
  roughness: 0.42,
  grain: 0.12,
  wash: 0.05,
  core: '#e8d4a2',
  seed,
})

/** Flat painted cardstock in one colour. */
export const solid = (color: string, seed = 1, extra: Partial<PaperSpec> = {}): PaperSpec => ({
  color,
  wash: 0.14,
  seed,
  ...extra,
})

/** Lit paper: backlit windows, lanterns, candle flames. */
export const glow = (color: string, intensity = 1.6, seed = 1): PaperSpec => ({
  color,
  emissive: color,
  emissiveIntensity: intensity,
  roughness: 0.9,
  grain: 0.4,
  wash: 0.05,
  seed,
})

/** Walnut cardboard: the desk, the chair legs and the reading tables. */
export const walnutPaper = (seed: number, tone: 'dark' | 'light' = 'dark'): PaperSpec => ({
  color: '#ffffff',
  map: cached(tone === 'dark' ? 'walnut' : 'walnut-light', () => paintWood(tone === 'dark' ? 31 : 32, tone === 'dark' ? PALETTE.walnut : '#6a4528')),
  wash: 0.1,
  core: '#caa982',
  seed,
})
