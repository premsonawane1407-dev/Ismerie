import { useLook } from '../../state/look'
import { loadIsmerieAssets, type IsmerieAssets } from './assets'
import { buildIsmerie } from './build'
import { getIsmerieRig, setIsmerieRig } from './current'

let assets: IsmerieAssets | null = null
let pending: Promise<void> | null = null

/** Fetches her pictures and builds her, once. Sets the look's status as it goes; on failure the paper puppet stays. */
export function ensureIsmerie(): Promise<void> {
  if (getIsmerieRig()) return Promise.resolve()
  if (pending) return pending
  useLook.setState({ status: 'loading', message: 'Fetching her pictures…' })
  pending = loadIsmerieAssets()
    .then((a) => {
      assets = a
      setIsmerieRig(buildIsmerie(a))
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
  setIsmerieRig(null)
  pending = null
}
