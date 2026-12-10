import { Tether, World } from '../physics/xpbd'
import { Bar, STRINGS } from './bar'
import { REST_CONTROL, type ControlPose } from './control'
import { buildSkeleton, PARTICLE_COUNT, P, restPositions, type Skeleton } from './skeleton'

/** The solver runs at a fixed rate of small steps, whatever the frame rate. */
const DEFAULT_STEP = 1 / 480
const DEFAULT_ITERATIONS = 2
const MAX_SECONDS = 0.05

/**
 * The whole mechanical rig: the control bar, the strings and the body, simulated together. Feed it the control
 * pose every frame; read the particles back to pose the paper (puppet/applyMarionette.ts) and the strings.
 */
export class Marionette {
  readonly world = new World(PARTICLE_COUNT)
  readonly skeleton: Skeleton
  readonly bar = new Bar()
  readonly tethers: Tether[] = []
  /** Each string's length at rest, before any hand or knee string is drawn in. */
  readonly restLength: number[] = []
  private readonly rest = restPositions()
  private acc = 0
  private readonly h: number
  private readonly iterations: number
  /** Seconds the solver has spent at its speed cap, in a row. */
  private racing = 0
  /** How many times a runaway has had to be caught and the puppet set back on its strings. */
  recoveries = 0

  constructor(options: { step?: number; iterations?: number } = {}) {
    this.h = options.step ?? DEFAULT_STEP
    this.iterations = options.iterations ?? DEFAULT_ITERATIONS
    this.skeleton = buildSkeleton(this.world, {
      torso: () => this.bar.value.yaw,
      head: () => this.bar.value.yaw + this.bar.value.headTurn,
    })
    const w = this.world
    // air on paper: a gentle drag, and more of it the faster a part moves, so a big swing dies down quickly
    w.damping = 1.5
    w.quadDrag = 4
    STRINGS.forEach((s, i) => {
      const len = Math.hypot(
        this.bar.anchors[i * 3] - this.rest[s.particle * 3],
        this.bar.anchors[i * 3 + 1] - this.rest[s.particle * 3 + 1],
        this.bar.anchors[i * 3 + 2] - this.rest[s.particle * 3 + 2],
      )
      const l = len + (s.slack ?? 0)
      this.restLength.push(l)
      this.tethers.push(new Tether(s.particle, this.bar.anchors, l, i * 3))
    })
    const c = this.skeleton.constraints
    // order matters: strings pull first, ranges of movement next, and the rods have the last word
    w.constraints.push(...this.tethers, ...c.limits, ...c.floors, ...c.rods)
    this.calibrate()
  }

  /** Lets the puppet hang and come to rest, so the first frame is a still, hanging figure. */
  private settle() {
    for (let i = 0; i < Math.round(1 / this.h); i++) this.substep(REST_CONTROL)
  }

  /**
   * Strings give a little under the puppet's weight, so it would hang a few centimetres low (knees bent, feet
   * through the floor). Shorten the strings that carry the weight by the sag until it hangs at the height it was
   * built for; the strings that only steer a hand or a knee keep their slack.
   */
  private calibrate() {
    const y = P.pel * 3 + 1
    for (let pass = 0; pass < 8; pass++) {
      this.settle()
      const sag = this.rest[y] - this.world.x[y]
      if (Math.abs(sag) < 2e-4) break
      STRINGS.forEach((s, i) => {
        if (!s.pull) this.restLength[i] -= sag
      })
    }
    this.world.reset(this.rest)
    this.bar.reset()
    this.settle()
  }

  reset() {
    this.world.reset(this.rest)
    this.bar.reset()
    this.acc = 0
    this.racing = 0
    this.settle()
  }

  /**
   * The last line of defence: if the body ever runs away (a shaken bar, a bad clip), hang it back under the bar
   * where it is now, rather than let a show end with a puppet flung across the stage.
   */
  private recover() {
    this.recoveries++
    const b = this.bar.value
    const dx = b.x
    const dy = b.y
    const dz = b.z
    const moved = Float64Array.from(this.rest)
    for (let i = 0; i < moved.length; i += 3) {
      moved[i] += dx
      moved[i + 1] += dy
      moved[i + 2] += dz
    }
    this.world.reset(moved)
    this.racing = 0
    const hold = { ...b }
    for (let i = 0; i < Math.round(0.5 / this.h); i++) this.substep(hold)
  }

  private substep(target: ControlPose) {
    this.bar.step(this.h, target)
    const v = this.bar.value
    STRINGS.forEach((s, i) => {
      // a string cannot move a limb past the end of its range, so never ask it to
      const pull = s.pull ? Math.min(v[s.pull], s.maxPull ?? Infinity) : 0
      this.tethers[i].rest = Math.max(0.05, this.restLength[i] - pull)
    })
    this.world.step(this.h, this.iterations)
  }

  /** Advances by `dt` real seconds (any amount: it is split into fixed steps). */
  step(dt: number, target: ControlPose) {
    const h = this.h
    this.acc += Math.min(dt, MAX_SECONDS)
    // a tiny tolerance so that a frame of exactly n steps does not leave a sliver behind
    while (this.acc >= h * 0.999999) {
      this.substep(target)
      this.acc -= h
      this.racing = this.world.peakSpeed >= this.world.maxSpeed * 0.98 ? this.racing + h : 0
    }
    if (this.acc < 0) this.acc = 0
    if (this.racing > 0.15 || !Number.isFinite(this.world.x[P.pel * 3])) this.recover()
  }

  /** A shove, for showing how the body swings and settles: sideways speed in metres per second. */
  nudge(vx: number, vz = 0) {
    this.world.impulse(P.W, vx, 0, vz)
    this.world.impulse(P.N, vx * 1.3, 0, vz * 1.3)
    this.world.impulse(P.hC, vx * 1.5, 0, vz * 1.5)
    this.world.impulse(P.wrL, vx * 1.6, 0, 0)
    this.world.impulse(P.wrR, vx * 1.6, 0, 0)
  }
}
