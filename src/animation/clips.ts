import { CONTROL_KEYS, type ControlKey, type ControlPose } from '../rig/control'

/**
 * Moves the librarian can perform. A clip never names a joint: like a puppeteer's hands it says where the bar goes, how the
 * head paddle is turned and how far each string is drawn in, as offsets from simply hanging. The strings and the solver
 * decide what the body does. Plain TypeScript, no React.
 */

export type ClipName = 'idle' | 'lookAround' | 'wave' | 'bow' | 'march' | 'strollR' | 'strollL' | 'sit' | 'reach'

export interface Clip {
  label: string
  /** Seconds; for a looping clip, one cycle. */
  duration: number
  loop: boolean
  /** Channels that stay where the clip leaves them (the bar's new place after a walk) instead of springing back. */
  persist?: ControlKey[]
  /** Adds what this clip asks of the bar and strings at time `t` into `out`. */
  sample: (t: number, out: ControlPose) => void
}

export const CLIP_ORDER: ClipName[] = ['idle', 'lookAround', 'wave', 'bow', 'march', 'strollL', 'strollR', 'sit', 'reach']

/* ------------------------------------------------------------------ keyframes */

type Key = readonly [t: number, v: Partial<ControlPose>]

interface Track {
  key: ControlKey
  t: number[]
  v: number[]
  m: number[]
}

/** A smooth curve through the values without overshooting them (a monotone cubic), so a hold stays a hold. */
function track(keys: readonly Key[], key: ControlKey): Track {
  const t = keys.map((k) => k[0])
  const v = keys.map((k) => k[1][key] ?? 0)
  const n = t.length
  const d: number[] = []
  for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (t[i + 1] - t[i]))
  const m = new Array<number>(n).fill(0)
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  m[0] = n > 1 ? d[0] : 0
  m[n - 1] = n > 1 ? d[n - 2] : 0
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
      continue
    }
    const a = m[i] / d[i]
    const b = m[i + 1] / d[i]
    const s = a * a + b * b
    if (s > 9) {
      const k = 3 / Math.sqrt(s)
      m[i] = k * a * d[i]
      m[i + 1] = k * b * d[i]
    }
  }
  // the clip starts and ends at rest, at a standstill
  m[0] = 0
  m[n - 1] = 0
  return { key, t, v, m }
}

function at(tr: Track, time: number): number {
  const { t, v, m } = tr
  const n = t.length
  if (time <= t[0]) return v[0]
  if (time >= t[n - 1]) return v[n - 1]
  let i = 0
  while (time > t[i + 1]) i++
  const h = t[i + 1] - t[i]
  const u = (time - t[i]) / h
  const u2 = u * u
  const u3 = u2 * u
  return (2 * u3 - 3 * u2 + 1) * v[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * v[i + 1] + (u3 - u2) * h * m[i + 1]
}

/** A clip made of poses held at moments in time, with smooth movement between. */
function keyed(keys: readonly Key[]): (t: number, out: ControlPose) => void {
  const used = CONTROL_KEYS.filter((k) => keys.some((key) => key[1][k] !== undefined))
  const tracks = used.map((k) => track(keys, k))
  return (t, out) => {
    for (const tr of tracks) out[tr.key] += at(tr, t)
  }
}

const smooth = (u: number) => {
  const x = Math.min(1, Math.max(0, u))
  return x * x * (3 - 2 * x)
}
const TAU = Math.PI * 2

/* ------------------------------------------------------------------ the moves */

/** Breathing, a slow look about, the odd small shift of weight. Loops without a seam: every period divides 16 s. */
function idle(t: number, o: ControlPose) {
  const u = (TAU * t) / 16
  o.y += 0.006 * Math.sin(4 * u)
  o.x += 0.012 * Math.sin(u)
  o.roll += -0.02 * Math.sin(u)
  o.headTurn += 0.16 * Math.sin(u) + 0.05 * Math.sin(3 * u + 1)
  o.headTilt += 0.04 * Math.sin(2 * u + 0.5)
  o.handL += 0.012 * (1 + Math.sin(2 * u))
  o.handR += 0.012 * (1 + Math.sin(2 * u + 1.5))
}

const lookAround = keyed([
  [0, {}],
  [0.9, { headTurn: 0.5, headTilt: 0.06, yaw: 0.1 }],
  [2.4, { headTurn: 0.5, headTilt: 0.06, yaw: 0.1 }],
  [3.9, { headTurn: -0.5, headTilt: -0.06, yaw: -0.1 }],
  [5.4, { headTurn: -0.5, headTilt: -0.06, yaw: -0.1 }],
  [6.6, { headNod: 0.12 }],
  [7.4, {}],
])

const waveBase = keyed([
  [0, {}],
  [1, { handR: 0.32, roll: -0.05, headTilt: 0.12, headTurn: -0.1 }],
  [4, { handR: 0.32, roll: -0.05, headTilt: 0.12, headTurn: -0.1 }],
  [5, {}],
])
function wave(t: number, o: ControlPose) {
  waveBase(t, o)
  // the hand pumps while it is up
  const env = smooth((t - 1) / 0.4) * (1 - smooth((t - 3.7) / 0.4))
  o.handR += 0.06 * Math.sin(TAU * 2.2 * (t - 1)) * env
}

const bowKeys = keyed([
  [0, {}],
  [1.4, { z: 0.16, bow: 0.22, y: -0.05, headNod: 0.42 }],
  [2.8, { z: 0.16, bow: 0.22, y: -0.05, headNod: 0.42 }],
  [4.1, {}],
])

/** Steps in place: each knee draws up in turn while the bar rolls toward the foot that is down. */
function marchStep(phase: number, o: ControlPose, lift: number) {
  const s = Math.sin(phase)
  o.kneeL += lift * Math.max(0, s)
  o.kneeR += lift * Math.max(0, -s)
  o.roll += 0.05 * s
  // the bar is held a little low so her feet take some of her weight and stay planted while the other knee lifts
  o.y += -0.02 + 0.008 * (1 - Math.cos(2 * phase)) * 0.5
  o.x += 0.012 * s
}

function march(t: number, o: ControlPose) {
  marchStep((TAU * t) / 1.7, o, 0.085)
}

/** Walks across the stage in a few steps, leading with the foot on the side it is going; the bar stays where she ends up. */
function stroll(dir: 1 | -1) {
  const STEPS = 4
  const STEP_T = 0.85
  const LEAD = 0.5
  const duration = LEAD * 2 + STEPS * STEP_T
  const DIST = 0.5
  return {
    duration,
    sample(t: number, o: ControlPose) {
      // the bar travels evenly through the steps and eases in and out
      o.x += dir * DIST * smooth((t - 0.2) / (duration - 0.4))
      o.headTurn += dir * 0.22 * Math.min(smooth(t / 0.8), 1 - smooth((t - (duration - 0.8)) / 0.8))
      let rollTo = 0
      for (let k = 0; k < STEPS; k++) {
        const u = (t - LEAD - k * STEP_T) / STEP_T
        if (u < 0 || u > 1) continue
        const b = Math.sin(Math.PI * u)
        // the first step is taken by the foot on the side she is going toward
        const leftStep = (k % 2 === 0) === (dir < 0)
        if (leftStep) o.kneeL += 0.085 * b
        else o.kneeR += 0.085 * b
        rollTo += (leftStep ? 1 : -1) * b
      }
      o.roll += 0.045 * rollTo
      o.y += -0.02 * Math.min(smooth(t / LEAD), 1 - smooth((t - (duration - LEAD)) / LEAD))
    },
  }
}

const sitKeys = keyed([
  [0, {}],
  [2, { y: -0.2, kneeL: 0.14, kneeR: 0.14, bow: 0.08, headNod: 0.12 }],
  [3.8, { y: -0.2, kneeL: 0.14, kneeR: 0.14, bow: 0.08, headNod: 0.12 }],
  [5.6, {}],
])

const reachKeys = keyed([
  [0, {}],
  [1.2, { handR: 0.4, z: 0.07, bow: 0.08, y: 0.02, headTurn: -0.25, headNod: -0.12, roll: -0.04 }],
  [3, { handR: 0.4, z: 0.07, bow: 0.08, y: 0.02, headTurn: -0.25, headNod: -0.12, roll: -0.04 }],
  [4.3, {}],
])

const strollR = stroll(1)
const strollL = stroll(-1)

export const CLIPS: Record<ClipName, Clip> = {
  idle: { label: 'Idle', duration: 16, loop: true, sample: idle },
  lookAround: { label: 'Look around', duration: 7.4, loop: false, sample: lookAround },
  wave: { label: 'Wave', duration: 5, loop: false, sample: wave },
  bow: { label: 'Bow', duration: 4.1, loop: false, sample: bowKeys },
  march: { label: 'March', duration: 1.7, loop: true, sample: march },
  strollL: { label: '← Stroll', duration: strollL.duration, loop: false, persist: ['x'], sample: strollL.sample },
  strollR: { label: 'Stroll →', duration: strollR.duration, loop: false, persist: ['x'], sample: strollR.sample },
  sit: { label: 'Sit', duration: 5.6, loop: false, sample: sitKeys },
  reach: { label: 'Reach', duration: 4.3, loop: false, sample: reachKeys },
}
