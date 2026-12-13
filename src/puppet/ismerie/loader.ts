import { useLook } from '../../state/look'
import type { PuppetRig } from '../buildPuppet'
import { loadIsmerieAssets, type IsmerieAssets } from './assets'
import { buildIsmerie } from './build'

let rig: PuppetRig | null = null
let assets: IsmerieAssets | null = null
let pending: Promise<void> | null = null

/** The textured librarian, once she has been fetched and built; null before that (or if her pictures are missing). */
export const getIsmerieRig = () => rig

/** Fetches her pictures and builds her, once. Sets the look's status as it goes; on failure the paper puppet stays. */
export function ensureIsmerie(): Promise<void> {
  if (rig) return Promise.resolve()
  if (pending) return pending
  useLook.setState({ status: 'loading', message: 'Fetching her pictures…' })
  pending = loadIsmerieAssets()
    .then((a) => {
      assets = a
      rig = buildIsmerie(a)
      useLook.setState({ status: 'ready', message: '' })
    })
    .catch((e: Error) => {
      pending = null
      useLook.setState({ status: 'error', message: e.message || String(e), look: 'paper' })
    })
  return pending
}

/** Frees her pictures (the page is closing, or a test is starting over). */
export function disposeIsmerie() {
  assets?.dispose()
  assets = null
  rig = null
  pending = null
}
