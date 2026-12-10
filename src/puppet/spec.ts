/**
 * The paper librarian's measurements, colours, expressions and pose vocabulary.
 * Units are metres at miniature scale; the puppet stands about 0.95 m tall.
 * "L" and "R" are always as the audience sees them (L = the audience's left).
 */

export const COL = {
  skin: '#f3d6c2',
  skinLid: '#e6b9a4',
  skinArm: '#f1dcc7',
  hairDark: '#2c1b1e',
  hair: ['#3a2629', '#4a302f', '#5d3d3b', '#2d1c20'],
  blouse: '#e0d4b8',
  lace: '#efe6cf',
  waistcoat: '#511f3a',
  waistcoatDeep: '#431a2b',
  skirt: '#2f5a44',
  skirtDeep: '#1f3a2c',
  stocking: '#ecd3bd',
  shoe: '#53301f',
  brass: '#d6a94c',
  brassDark: '#7a5a1e',
  lash: '#2a1914',
  brow: '#4a2c24',
  lips: '#c15f6a',
  lipLine: '#8a3340',
  mouthIn: '#4a1c26',
  teeth: '#f3ead9',
  sclera: '#f2e9d8',
  pearl: '#f3ecdc',
} as const

/** Vertical layout. The pelvis is the root; every joint is measured from its parent. */
export const DIM = {
  pelvisY: 0.42,
  /** Torso pivot (the waist) above the pelvis. */
  waistRel: 0.095,
  /** Head pivot (the neck) above the waist. */
  neckTopRel: 0.22,
  /** The eye line of the head plate above the head pivot. The head stack's origin is the eye line. */
  headCentre: 0.053,
  shoulderRel: 0.123,
  shoulderX: 0.086,
  upperArm: 0.122,
  foreArm: 0.102,
  hipX: 0.036,
  thigh: 0.19,
  shin: 0.18,
  skirtLen: 0.35,
  skirtWaistHalf: 0.054,
  skirtHemHalf: 0.155,
} as const

/** Metres per pixel of the R15 design sheet. Used to author the head and hair by eye, in "sheet pixels" (x right, y up, origin at the eye line). */
export const PX = 0.000911

/** The head and hair are drawn a touch smaller than the design sheet, so the face does not dominate the figure. */
export const HEAD_SCALE = 0.94

/** The face is built on the eye line: y = 0 is the line through the middle of both eyes. */
export const EYE = { w: 0.05, hTop: 0.0138, hBot: 0.01, x: 0.0445, y: 0, tilt: 0.1, irisR: 0.0122 } as const
export const BROW_Y = 0.0275

export type MouthId = 'smile' | 'smirk' | 'neutral' | 'pursed' | 'o' | 'openSmile'
export const MOUTHS: MouthId[] = ['smile', 'smirk', 'neutral', 'pursed', 'o', 'openSmile']

export type HandPose = 'relaxed' | 'open' | 'point' | 'hold'
export const HAND_POSES: HandPose[] = ['relaxed', 'open', 'point', 'hold']

export interface ExprValues {
  /** 0 closed .. 1 open .. 1.3 wide. */
  open: number
  gazeX: number
  gazeY: number
  /** Brow lift in metres, and tilt in radians (positive = inner end up). */
  browLRaise: number
  browLTilt: number
  browRRaise: number
  browRTilt: number
  mouth: MouthId
}

export type ExpressionName = 'gentleSmile' | 'curious' | 'focusedReading' | 'surprise' | 'delight' | 'thoughtful'

export const EXPRESSION_NAMES: ExpressionName[] = ['gentleSmile', 'curious', 'focusedReading', 'surprise', 'delight', 'thoughtful']

export const EXPRESSION_LABEL: Record<ExpressionName, string> = {
  gentleSmile: 'Gentle smile',
  curious: 'Curious',
  focusedReading: 'Reading',
  surprise: 'Surprise',
  delight: 'Delight',
  thoughtful: 'Thoughtful',
}

export const EXPRESSIONS: Record<ExpressionName, ExprValues> = {
  gentleSmile: { open: 0.95, gazeX: 0, gazeY: 0, browLRaise: 0.002, browLTilt: 0.04, browRRaise: 0.002, browRTilt: 0.04, mouth: 'smile' },
  curious: { open: 1.08, gazeX: 0.004, gazeY: 0.002, browLRaise: 0.009, browLTilt: 0.18, browRRaise: 0.001, browRTilt: -0.04, mouth: 'smirk' },
  focusedReading: { open: 0.5, gazeX: 0, gazeY: -0.0045, browLRaise: -0.003, browLTilt: -0.1, browRRaise: -0.003, browRTilt: -0.1, mouth: 'pursed' },
  surprise: { open: 1.3, gazeX: 0, gazeY: 0, browLRaise: 0.012, browLTilt: 0.15, browRRaise: 0.012, browRTilt: 0.15, mouth: 'o' },
  delight: { open: 0.85, gazeX: 0, gazeY: 0.0015, browLRaise: 0.006, browLTilt: 0.1, browRRaise: 0.006, browRTilt: 0.1, mouth: 'openSmile' },
  thoughtful: { open: 0.88, gazeX: -0.005, gazeY: 0.004, browLRaise: 0, browLTilt: -0.05, browRRaise: 0.008, browRTilt: 0.14, mouth: 'neutral' },
}

/** Every pose value, in radians except `hover` (metres). Sliders, presets and animation all speak this. */
export const POSE_KEYS = [
  'hover',
  'torsoLean',
  'torsoTwist',
  'torsoBow',
  'headYaw',
  'headPitch',
  'headRoll',
  'armLRaise',
  'armLFwd',
  'armLElbow',
  'armRRaise',
  'armRFwd',
  'armRElbow',
  'legLLift',
  'legLKnee',
  'legLSpread',
  'legRLift',
  'legRKnee',
  'legRSpread',
] as const

export type PoseKey = (typeof POSE_KEYS)[number]
export type Pose = Record<PoseKey, number>

export const REST_POSE: Pose = {
  hover: 0,
  torsoLean: 0,
  torsoTwist: 0,
  torsoBow: 0,
  headYaw: 0,
  headPitch: 0,
  headRoll: 0,
  armLRaise: 0.13,
  armLFwd: 0,
  armLElbow: -0.05,
  armRRaise: 0.13,
  armRFwd: 0,
  armRElbow: -0.05,
  legLLift: 0,
  legLKnee: 0,
  legLSpread: 0.03,
  legRLift: 0,
  legRKnee: 0,
  legRSpread: 0.03,
}

export const POSE_RANGE: Record<PoseKey, [number, number]> = {
  hover: [-0.08, 0.12],
  torsoLean: [-0.3, 0.3],
  torsoTwist: [-0.6, 0.6],
  torsoBow: [-0.2, 0.9],
  headYaw: [-0.7, 0.7],
  headPitch: [-0.5, 0.5],
  headRoll: [-0.4, 0.4],
  armLRaise: [-0.1, 2.9],
  armLFwd: [-0.6, 1.6],
  armLElbow: [-2.3, 2.3],
  armRRaise: [-0.1, 2.9],
  armRFwd: [-0.6, 1.6],
  armRElbow: [-2.3, 2.3],
  legLLift: [-0.5, 1.2],
  legLKnee: [0, 1.6],
  legLSpread: [-0.1, 0.6],
  legRLift: [-0.5, 1.2],
  legRKnee: [0, 1.6],
  legRSpread: [-0.1, 0.6],
}

export const POSE_LABEL: Record<PoseKey, string> = {
  hover: 'Height',
  torsoLean: 'Lean',
  torsoTwist: 'Twist',
  torsoBow: 'Bow',
  headYaw: 'Head turn',
  headPitch: 'Head nod',
  headRoll: 'Head tilt',
  armLRaise: 'Raise',
  armLFwd: 'Forward',
  armLElbow: 'Elbow',
  armRRaise: 'Raise',
  armRFwd: 'Forward',
  armRElbow: 'Elbow',
  legLLift: 'Lift',
  legLKnee: 'Knee',
  legLSpread: 'Spread',
  legRLift: 'Lift',
  legRKnee: 'Knee',
  legRSpread: 'Spread',
}

export interface Preset {
  pose: Partial<Pose>
  expr?: ExpressionName
  handL?: HandPose
  handR?: HandPose
}

export const PRESETS: Record<string, Preset> = {
  Rest: { pose: {}, expr: 'gentleSmile', handL: 'relaxed', handR: 'relaxed' },
  Wave: { pose: { armRRaise: 2.35, armRElbow: -0.8, headRoll: 0.07, torsoLean: -0.03 }, expr: 'delight', handR: 'open', handL: 'relaxed' },
  Reach: { pose: { armRRaise: 1.0, armRFwd: 0.9, armRElbow: 0.35, torsoLean: 0.05, headPitch: 0.08 }, expr: 'curious', handR: 'open', handL: 'relaxed' },
  Point: { pose: { armLRaise: 1.55, armLFwd: 0.2, armLElbow: 0.1, headYaw: -0.3 }, expr: 'curious', handL: 'point', handR: 'relaxed' },
  Bow: { pose: { torsoBow: 0.7, headPitch: 0.25, armLRaise: 0.25, armRRaise: 0.25, hover: -0.01 }, expr: 'gentleSmile', handL: 'relaxed', handR: 'relaxed' },
  Curtsy: { pose: { hover: -0.06, legLKnee: 0.7, legRKnee: 0.95, legRLift: 0.35, legLLift: 0.1, headPitch: 0.12, armLRaise: 0.5, armRRaise: 0.5, armLElbow: 0.5, armRElbow: 0.5 }, expr: 'gentleSmile', handL: 'hold', handR: 'hold' },
  Think: { pose: { armRRaise: 0.3, armRFwd: 1.25, armRElbow: 2.3, headYaw: -0.25, headRoll: 0.1 }, expr: 'thoughtful', handR: 'point', handL: 'relaxed' },
}

/** Stack order inside the torso frame (metres in front of the blouse, which sits at 0). */
export const ZT = {
  neck: 0.009,
  collar: 0.012,
  head: 0.016,
  bow: 0.018,
  waistcoat: 0.02,
  waistcoatL: 0.023,
  button: 0.0275,
  armL: 0.026,
  armR: 0.03,
} as const
