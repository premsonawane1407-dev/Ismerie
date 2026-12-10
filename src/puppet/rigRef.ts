import type { PuppetRig } from './buildPuppet'

let current: PuppetRig | null = null

/** The paper puppet on stage right now, for things that need her hands (the books). Null before she is built. */
export const getRig = () => current
export const setRig = (r: PuppetRig | null) => {
  current = r
}
