/**
 * What a puppeteer does: the control pose. It never names a joint angle. It says where the control bar is, how its
 * head paddle is turned, and how far each hand and knee string has been drawn in. The strings and the solver
 * decide what the body does. Manual play, clips and scripted shows all produce this same thing.
 */
export const CONTROL_KEYS = [
  'x',
  'y',
  'z',
  'roll',
  'pitch',
  'yaw',
  'headTurn',
  'headNod',
  'headTilt',
  'handL',
  'handR',
  'kneeL',
  'kneeR',
  'bow',
] as const

export type ControlKey = (typeof CONTROL_KEYS)[number]
export type ControlPose = Record<ControlKey, number>

export const REST_CONTROL: ControlPose = {
  x: 0,
  y: 0,
  z: 0,
  roll: 0,
  pitch: 0,
  yaw: 0,
  headTurn: 0,
  headNod: 0,
  headTilt: 0,
  handL: 0,
  handR: 0,
  kneeL: 0,
  kneeR: 0,
  bow: 0,
}

/** Bar movement in metres from where it hangs at rest, rotations in radians, string pulls in metres drawn in. */
export const CONTROL_RANGE: Record<ControlKey, [number, number]> = {
  x: [-0.7, 0.7],
  y: [-0.26, 0.5],
  z: [-0.35, 0.35],
  roll: [-0.5, 0.5],
  pitch: [-0.5, 0.5],
  yaw: [-0.9, 0.9],
  headTurn: [-0.6, 0.6],
  headNod: [-0.42, 0.42],
  headTilt: [-0.42, 0.42],
  handL: [-0.12, 0.45],
  handR: [-0.12, 0.45],
  kneeL: [-0.04, 0.14],
  kneeR: [-0.04, 0.14],
  bow: [-0.02, 0.26],
}

export const CONTROL_LABEL: Record<ControlKey, string> = {
  x: 'Bar left / right',
  y: 'Bar height',
  z: 'Bar forward / back',
  roll: 'Bar tilt sideways',
  pitch: 'Bar tilt forward',
  yaw: 'Bar turn',
  headTurn: 'Head paddle: turn',
  headNod: 'Head paddle: nod',
  headTilt: 'Head paddle: tilt',
  handL: 'Left hand string',
  handR: 'Right hand string',
  kneeL: 'Left knee string',
  kneeR: 'Right knee string',
  bow: 'Back string (bow)',
}

export const CONTROL_PRESETS: Record<string, Partial<ControlPose>> = {
  Hang: {},
  Lift: { y: 0.16 },
  'Wave hello': { handR: 0.34, roll: -0.05, headTilt: 0.12 },
  'Raise both': { handL: 0.32, handR: 0.32 },
  'Lift a knee': { kneeL: 0.12 },
  'Look aside': { headTurn: 0.5, headTilt: 0.08 },
  'Lean in': { z: 0.1, pitch: 0.12, headNod: 0.2 },
}

/** The tiny, slow unsteadiness of a hand holding the bar: the puppet never stands perfectly still. */
export function addTremor(c: ControlPose, t: number) {
  c.x += 0.006 * Math.sin(t * 0.55)
  c.roll += 0.012 * Math.sin(t * 0.7 + 1)
  c.pitch += 0.008 * Math.sin(t * 0.43 + 2)
  c.y += 0.004 * Math.sin(t * 1.1)
}
