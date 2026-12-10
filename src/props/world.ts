import type * as Rapier from '@dimforge/rapier3d-compat'

/** The Rapier module, handed in once it has loaded (it is a large WebAssembly file, loaded when the props are first needed). */
export type RapierModule = typeof Rapier

/** Where something is in the plane of the stage: its centre, and how far it is turned (radians, anticlockwise as the audience sees). */
export interface Pose2 {
  x: number
  y: number
  a: number
}

/**
 * The rigid-body world for the props. The puppet is not in it (her strings have their own solver); a prop meets her only when a
 * hand takes hold of it. Everything lives in one plane, as paper cut-outs do: a body may slide up, down and across and turn about
 * the axis facing the audience, and nothing else. Gravity is a little gentler than real, so a book drops like a card, not a stone.
 */
const STEP = 1 / 120
const DEPTH = 0.3

const quatZ = (a: number) => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) })

export class PropWorld {
  private readonly world: Rapier.World
  private readonly bodies = new Map<string, Rapier.RigidBody>()
  private acc = 0

  constructor(
    private readonly R: RapierModule,
    gravity = 6,
  ) {
    this.world = new R.World({ x: 0, y: -gravity, z: 0 })
    this.world.timestep = STEP
  }

  /** A fixed box in the plane: a floor, a table top, a wall. */
  addStatic(cx: number, cy: number, hw: number, hh: number) {
    const body = this.world.createRigidBody(this.R.RigidBodyDesc.fixed().setTranslation(cx, cy, 0))
    this.world.createCollider(this.R.ColliderDesc.cuboid(hw, hh, DEPTH).setFriction(0.9).setRestitution(0.05), body)
  }

  /** A body that falls, slides, tumbles and comes to rest. `half` is half its size: across, up, and front to back. */
  addBody(id: string, half: readonly [number, number, number], density: number, at: Pose2) {
    const R = this.R
    const body = this.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(at.x, at.y, 0)
        .setRotation(quatZ(at.a))
        // it may not move in depth. (Locking its tilt as well would switch friction off in this Rapier version, and leaving its depth
        // free lets two overlapping books slide past each other front to back; so only the depth is locked, and the tilt is kept
        // flat by hand after every step.)
        .enabledTranslations(true, true, false)
        .setLinearDamping(0.08)
        .setAngularDamping(0.7)
        .setCcdEnabled(true),
    )
    this.world.createCollider(R.ColliderDesc.cuboid(half[0], half[1], half[2]).setDensity(density).setFriction(0.9).setRestitution(0.06), body)
    this.bodies.set(id, body)
  }

  /** Runs the world forward by `dt` seconds in fixed small steps. */
  step(dt: number) {
    this.acc = Math.min(this.acc + dt, 0.1)
    while (this.acc >= STEP) {
      this.world.step()
      this.acc -= STEP
      this.flatten()
    }
  }

  /** Every contact is symmetric front to back, so a book never really tips; this takes away any hair of tilt that rounding leaves. */
  private flatten() {
    for (const b of this.bodies.values()) {
      if (!b.isEnabled()) continue
      const q = b.rotation()
      if (Math.abs(q.x) + Math.abs(q.y) < 1e-6) continue
      b.setRotation(quatZ(2 * Math.atan2(q.z, q.w)), false)
      const av = b.angvel()
      b.setAngvel({ x: 0, y: 0, z: av.z }, false)
    }
  }

  pose(id: string, out: Pose2): Pose2 {
    const b = this.bodies.get(id)!
    const t = b.translation()
    const q = b.rotation()
    out.x = t.x
    out.y = t.y
    out.a = 2 * Math.atan2(q.z, q.w)
    if (out.a > Math.PI) out.a -= 2 * Math.PI
    else if (out.a < -Math.PI) out.a += 2 * Math.PI
    return out
  }

  speed(id: string): number {
    const v = this.bodies.get(id)!.linvel()
    return Math.hypot(v.x, v.y)
  }

  /** Takes a body out of the world while a hand (hers or yours) has it. */
  hold(id: string) {
    this.bodies.get(id)!.setEnabled(false)
  }

  /** Lets go of a body where it is, carrying on at the given speed and spin. */
  release(id: string, at: Pose2, vx: number, vy: number, spin: number) {
    const b = this.bodies.get(id)!
    b.setEnabled(true)
    b.setTranslation({ x: at.x, y: at.y, z: 0 }, true)
    b.setRotation(quatZ(at.a), true)
    b.setLinvel({ x: vx, y: vy, z: 0 }, true)
    b.setAngvel({ x: 0, y: 0, z: spin }, true)
  }

  dispose() {
    this.world.free()
    this.bodies.clear()
  }
}
