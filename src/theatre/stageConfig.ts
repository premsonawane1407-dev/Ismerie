/**
 * Stage dimensions and depth slots, in scene units (metres at miniature scale).
 * x: right, y: up (stage floor is y = 0), z: toward the audience.
 * Values are starting points to be tuned visually (see ARCHITECTURE_AND_ROADMAP.md §5.4).
 */
export const STAGE = {
  /** Proscenium opening. */
  openingW: 3.0,
  openingH: 2.05,
  /** Painted set (walls, cornice) stops here; above it is the dark fly space with the rig hardware. */
  setH: 1.5,
  /** Frame stack width around the opening. */
  pillar: 0.35,
  header: 0.35,
  /** Front lip of the apron and the back wall. */
  apronZ: 0.3,
  backZ: -1.3,
  /** The area kept free of dressing for the puppet. */
  clearW: 1.2,
  clearH: 1.2,
} as const

/** Named depth slots. Pieces inside one slot are stacked a few millimetres apart. */
export const Z = {
  caseOuter: 0.64,
  caseInner: 0.5,
  apronFront: 0.31,
  footlights: 0.27,
  procBase: 0.1,
  procTrim: 0.116,
  procOrnament: 0.13,
  procCrest: 0.146,
  valance: 0.06,
  curtain: 0.03,
  rigBeam: -0.18,
  wing: -0.45,
  puppet: -0.3,
  furniture: -0.58,
  shelf: -1.22,
  backWall: -1.3,
  sky: -1.5,
} as const

/** Where the puppet's own space (floor at y = 0, centre at x = 0) sits on the stage: the puppet, her bar and her strings all hang from here. */
export const PUPPET_ORIGIN = [0, 0.02, Z.puppet] as const

/** Paper thicknesses, exaggerated so cut edges read at the viewing distance. */
export const PAPER = {
  tissue: 0.0015,
  sheet: 0.003,
  card: 0.006,
  board: 0.012,
} as const

/** The camera's fit box, at the proscenium plane (z = 0). */
export const FIT = {
  width: 4.0,
  yMin: -0.32,
  yMax: 2.6,
  fov: 28,
} as const

export const stackZ = (base: number, i: number, step = 0.004) => base + i * step
