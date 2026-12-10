/**
 * The paper's heartbeat. The puppet's pieces update at the chosen cadence (see the cadence setting); everything else that is made
 * of paper and moves (the books) listens here so it steps in time with her. A frame that is not a paper step sends nothing.
 */
const listeners = new Set<() => void>()

/** Calls `fn` on every paper step. Returns the function that stops listening. */
export function onPaperStep(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** Called by the puppet when she has just updated her pieces. */
export function paperStepped(): void {
  for (const fn of listeners) fn()
}
