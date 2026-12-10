/** One of the 21 points MediaPipe finds on a hand, as a fraction of the picture (x across, y down). */
export interface Lm {
  x: number
  y: number
  z: number
}

/**
 * What a hand is doing, in the picture as the user sees it in a mirror, with both distances in picture heights (so a step to the right
 * and a step up are the same size). Everything the puppet needs and nothing else: the picture itself is never kept.
 */
export interface HandFeatures {
  /** The palm: x to the user's right, y down. */
  x: number
  y: number
  /** Wrist to middle knuckle. Gets smaller as the hand moves away from the camera. */
  size: number
  /** How far the hand is tilted, in radians: 0 with the fingers up, positive with the fingers to the user's right. */
  roll: number
  /** Thumb tip to index tip, in hand sizes: near 0.1 pinched, 0.6 or more open. */
  pinch: number
}

const WRIST = 0
const THUMB_TIP = 4
const INDEX_KNUCKLE = 5
const INDEX_TIP = 8
const MIDDLE_KNUCKLE = 9
const RING_KNUCKLE = 13
const LITTLE_KNUCKLE = 17

/** Reads the hand from its 21 landmarks. `aspect` is the picture's width over its height. */
export function handFeatures(lm: readonly Lm[], aspect: number): HandFeatures {
  const palm = [WRIST, INDEX_KNUCKLE, MIDDLE_KNUCKLE, RING_KNUCKLE, LITTLE_KNUCKLE]
  let px = 0
  let py = 0
  for (const i of palm) {
    px += lm[i].x
    py += lm[i].y
  }
  px /= palm.length
  py /= palm.length
  const dx = (lm[MIDDLE_KNUCKLE].x - lm[WRIST].x) * aspect
  const dy = lm[MIDDLE_KNUCKLE].y - lm[WRIST].y
  const size = Math.max(1e-4, Math.hypot(dx, dy))
  const pinch = Math.hypot((lm[THUMB_TIP].x - lm[INDEX_TIP].x) * aspect, lm[THUMB_TIP].y - lm[INDEX_TIP].y) / size
  return {
    x: (1 - px) * aspect,
    y: py,
    size,
    // seen in the mirror, a knuckle to the picture's right is to the user's left
    roll: Math.atan2(-dx, -dy),
    pinch,
  }
}
