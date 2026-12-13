import { create } from 'zustand'
import type { ClipName } from '../animation/clips'
import { CONTROL_KEYS, CONTROL_PRESETS, CONTROL_RANGE, REST_CONTROL, type ControlKey, type ControlPose } from '../rig/control'
import { EXPRESSION_NAMES, PRESETS, REST_POSE, type ExpressionName, type HandPose, type Pose, type PoseKey } from '../puppet/spec'

/** 'strings': hung from the control bar and moved by the solver. 'pose': the paper joints driven directly (for checking the art). */
export type DriveMode = 'strings' | 'pose'

/** How often the paper pieces update (D12): every frame, about 24 times a second with a little irregularity, or about 12 times a second. */
export type Cadence = 'smooth' | 'handmade' | 'stopMotion'

interface PuppetState {
  mode: DriveMode
  /** Where the puppet is heading; the rig eases toward these values (in 'pose' mode). */
  pose: Pose
  /** What the puppeteer is doing with the bar and strings (in 'strings' mode). */
  control: ControlPose
  /** The move asked for; each request bumps `id`, so the same move can be asked for twice. `null` asks to stop. */
  clipReq: { id: number; name: ClipName | null }
  /** The move being performed right now. */
  playing: ClipName | null
  cadence: Cadence
  /** The card of moves and the paper's cadence. */
  moves: boolean
  /** The card for the performance. */
  show: boolean
  /** The card for working the strings with your hands in front of the camera. */
  hands: boolean
  /** Draw the control bar and strings. */
  showRig: boolean
  /** How many hands (mouse, fingers) are holding the bar or a string right now. */
  grabbing: number
  /** The keys and gestures card. */
  help: boolean
  /** The camera has moved in on the bar and the puppet, so the handles are big enough to take hold of. */
  closeIn: boolean
  /** The camera has come right in on her, whole and large, and follows her about the stage. Takes the place of `closeIn` while it is on. */
  superClose: boolean
  /** A shove request: each one bumps `id`, so the sim can tell a new shove from an old one. */
  shove: { id: number; vx: number; vz: number }
  expr: ExpressionName
  handL: HandPose
  handR: HandPose
  /** Debug helpers: sweep the head left and right, and idle breathing/blinking. */
  autoTurn: boolean
  idle: boolean
  panelOpen: boolean
  setMode: (m: DriveMode) => void
  setPose: (k: PoseKey, v: number) => void
  setControl: (k: ControlKey, v: number) => void
  controlPreset: (name: string) => void
  playClip: (n: ClipName | null) => void
  /** A move that finished somewhere new (a walk) hands that place to the control pose. */
  commitControl: (patch: Partial<ControlPose>) => void
  setCadence: (c: Cadence) => void
  nudge: (vx: number, vz?: number) => void
  /** Lets go of everything: the bar and strings return to where she simply hangs. */
  letGo: () => void
  /** Puts away whichever card is open (help, moves, the show, hands). */
  closeCards: () => void
  grab: (delta: 1 | -1) => void
  setExpr: (e: ExpressionName) => void
  setHand: (side: 'L' | 'R', p: HandPose) => void
  preset: (name: string) => void
  toggle: (k: 'autoTurn' | 'idle' | 'panelOpen' | 'showRig' | 'help' | 'closeIn' | 'superClose' | 'moves' | 'show' | 'hands') => void
}

const CARDS: readonly string[] = ['help', 'moves', 'show', 'hands']

export const usePuppet = create<PuppetState>((set) => ({
  mode: 'strings',
  pose: { ...REST_POSE },
  control: { ...REST_CONTROL },
  clipReq: { id: 0, name: null },
  playing: null,
  cadence: 'handmade',
  moves: false,
  show: false,
  hands: false,
  showRig: true,
  grabbing: 0,
  help: false,
  closeIn: false,
  superClose: false,
  shove: { id: 0, vx: 0, vz: 0 },
  expr: EXPRESSION_NAMES[0],
  handL: 'relaxed',
  handR: 'relaxed',
  autoTurn: false,
  idle: true,
  panelOpen: false,
  setMode: (mode) => set({ mode }),
  setPose: (k, v) => set((s) => ({ pose: { ...s.pose, [k]: v } })),
  setControl: (k, v) => set((s) => ({ control: { ...s.control, [k]: v } })),
  controlPreset: (name) => set((s) => ({ control: { ...REST_CONTROL, ...CONTROL_PRESETS[name] }, clipReq: { id: s.clipReq.id + 1, name: null } })),
  playClip: (name) => set((s) => ({ clipReq: { id: s.clipReq.id + 1, name } })),
  commitControl: (patch) =>
    set((s) => {
      const control = { ...s.control }
      for (const k of CONTROL_KEYS) {
        if (patch[k] === undefined) continue
        const [lo, hi] = CONTROL_RANGE[k]
        control[k] = Math.min(hi, Math.max(lo, control[k] + patch[k]))
      }
      return { control }
    }),
  setCadence: (cadence) => set({ cadence }),
  letGo: () => set((s) => ({ control: { ...REST_CONTROL }, clipReq: { id: s.clipReq.id + 1, name: null } })),
  grab: (delta) => set((s) => ({ grabbing: Math.max(0, s.grabbing + delta) })),
  nudge: (vx, vz = 0) => set((s) => ({ shove: { id: s.shove.id + 1, vx, vz } })),
  setExpr: (expr) => set({ expr }),
  setHand: (side, p) => set(side === 'L' ? { handL: p } : { handR: p }),
  preset: (name) =>
    set((s) => {
      const p = PRESETS[name]
      if (!p) return s
      return {
        pose: { ...REST_POSE, ...p.pose },
        expr: p.expr ?? s.expr,
        handL: p.handL ?? s.handL,
        handR: p.handR ?? s.handR,
      }
    }),
  // the cards share the dock, so opening one puts the others away
  closeCards: () => set(Object.fromEntries(CARDS.map((c) => [c, false])) as Partial<PuppetState>),
  toggle: (k) =>
    set((s) => ({ [k]: !s[k], ...(!s[k] && CARDS.includes(k) ? Object.fromEntries(CARDS.filter((c) => c !== k).map((c) => [c, false])) : {}) }) as Pick<PuppetState, typeof k>),
}))
