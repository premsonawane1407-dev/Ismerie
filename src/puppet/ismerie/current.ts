import type { PuppetRig } from '../buildPuppet'

/**
 * Where the textured librarian is kept once she is built. It is a module of its own, with nothing heavy imported, so the stage can ask for her
 * without pulling in the code that builds her (loader.ts and what it imports are fetched only when she is first asked for).
 */
let rig: PuppetRig | null = null

/** The textured librarian, once she has been fetched and built; null before that (or if her pictures are missing). */
export const getIsmerieRig = () => rig

export function setIsmerieRig(r: PuppetRig | null) {
  rig = r
}
