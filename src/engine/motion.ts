/**
 * Whether the person has asked their device for less motion (prefers-reduced-motion). Read live, so changing the setting while the
 * theatre is open takes effect at once. Drifting dust, curtain sway, camera parallax and the stepped cadence all stand down for it;
 * movement the person asks for themselves (her moves, the show, dragging the bar) still plays.
 */
let reduced = false

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = query.matches
  query.addEventListener?.('change', (e) => {
    reduced = e.matches
  })
}

export const reducedMotion = (): boolean => reduced
