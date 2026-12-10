import type { GripId } from './grips'

/** The grips a hand is holding right now (read every frame to light the knobs, so it is not reactive state). */
export const activeGrips = new Set<GripId>()
