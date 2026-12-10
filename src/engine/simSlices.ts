/**
 * How the simulations (the marionette, her moves, the books) spend one frame's time. In use, a frame is one slice of at most 50 ms:
 * a slow frame slows the show a little rather than breaking it. In development a slow frame is simulated in full (up to about
 * 0.6 s, in slices of at most 50 ms), so the show can still be checked on a machine that is struggling.
 */
export function simSlices(dt: number): { n: number; h: number } {
  if (!import.meta.env.DEV || dt <= 0.05) return { n: 1, h: Math.min(dt, 0.05) }
  const n = Math.min(13, Math.ceil(dt / 0.05))
  return { n, h: Math.min(0.05, dt / n) }
}
