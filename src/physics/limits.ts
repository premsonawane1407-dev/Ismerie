import { cross, dir, dot, massOf, normalize, swingPair, swingParticles, type Constraint, type Vec3, type World } from './xpbd'

/** Writes a unit vector derived from the current particle positions (an axis of some body part). */
export type AxisFn = (w: World, out: Vec3) => Vec3

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** The distal body's share of a correction between two bodies: the heavier the other side, the more it turns. */
function shareOf(w: World, distal: readonly number[], proximal: readonly number[]) {
  if (!proximal.length) return 1
  const d = massOf(w, distal)
  const p = massOf(w, proximal)
  return p / (d + p)
}

/** An orthonormal frame read off four particles: X from one pair, Y hinted by another, Z = X × Y. */
export class Basis {
  readonly x: Vec3 = [1, 0, 0]
  readonly y: Vec3 = [0, 1, 0]
  readonly z: Vec3 = [0, 0, 1]

  update(w: World, xa: number, xb: number, ya: number, yb: number) {
    dir(w, xa, xb, this.x)
    dir(w, ya, yb, this.y)
    cross(this.x, this.y, this.z)
    if (Math.hypot(this.z[0], this.z[1], this.z[2]) < 1e-9) return this
    normalize(this.z)
    cross(this.z, this.x, this.y)
    return this
  }
}

/**
 * A ball joint's range: the bone from `joint` to `to` may lean at most `max` from the reference axis. When it
 * leans farther, the limb is swung back as a rigid piece, and (if given) the other side swings a little too.
 */
export class ConeLimit implements Constraint {
  private readonly d: Vec3 = [0, 0, 0]
  private readonly r: Vec3 = [0, 0, 0]
  private readonly a: Vec3 = [0, 0, 0]

  constructor(
    readonly joint: number,
    readonly to: number,
    readonly ref: AxisFn,
    readonly max: number,
    readonly distal: readonly number[],
    readonly proximal: readonly number[] = [],
  ) {}

  /** The distal side's share of a correction: the lighter side turns more (set on first use from the masses). */
  private share = -1

  solve(w: World) {
    const { d, r, a } = this
    dir(w, this.joint, this.to, d)
    this.ref(w, r)
    const ang = Math.acos(clamp(dot(d, r), -1, 1))
    if (ang <= this.max) return
    cross(d, r, a)
    if (Math.hypot(a[0], a[1], a[2]) < 1e-9) {
      // pointing exactly away: any axis square to the bone will do
      a[0] = d[1]
      a[1] = -d[0]
      a[2] = 0
      if (Math.hypot(a[0], a[1]) < 1e-9) a[0] = 1
    }
    normalize(a)
    const ex = ang - this.max
    if (this.share < 0) this.share = shareOf(w, this.distal, this.proximal)
    swingPair(w, this.distal, this.proximal, this.joint, a, ex * this.share, -ex * (1 - this.share))
  }
}

/** A twist range about an axis: the child's forward direction may turn at most `max` from the parent's. */
export class TwistLimit implements Constraint {
  private readonly a: Vec3 = [0, 0, 0]
  private readonly fp: Vec3 = [0, 0, 0]
  private readonly fc: Vec3 = [0, 0, 0]
  private readonly c: Vec3 = [0, 0, 0]

  constructor(
    readonly joint: number,
    readonly axis: AxisFn,
    readonly forwardParent: AxisFn,
    readonly forwardChild: AxisFn,
    readonly max: number,
    readonly distal: readonly number[],
    readonly proximal: readonly number[] = [],
  ) {}

  private share = -1

  solve(w: World) {
    const { a, fp, fc, c } = this
    this.axis(w, a)
    this.forwardParent(w, fp)
    this.forwardChild(w, fc)
    const pa = dot(fp, a)
    const ca = dot(fc, a)
    for (let i = 0; i < 3; i++) {
      fp[i] -= a[i] * pa
      fc[i] -= a[i] * ca
    }
    if (Math.hypot(fp[0], fp[1], fp[2]) < 1e-6 || Math.hypot(fc[0], fc[1], fc[2]) < 1e-6) return
    normalize(fp)
    normalize(fc)
    cross(fp, fc, c)
    const psi = Math.atan2(dot(a, c), dot(fp, fc))
    const ex = psi - clamp(psi, -this.max, this.max)
    if (ex === 0) return
    if (this.share < 0) this.share = shareOf(w, this.distal, this.proximal)
    swingPair(w, this.distal, this.proximal, this.joint, a, -ex * this.share, ex * (1 - this.share))
  }
}

/**
 * Keeps a joint (the elbow) near the plane the paper arm is cut in. The joint is pulled along `axis` toward the
 * point on the line from `a` to `b` where it would sit if the limb were straight, so the elbow may swing round
 * freely in the plane but does not wander toward or away from the audience.
 */
export class PlanarLimit implements Constraint {
  private readonly n: Vec3 = [0, 0, 0]

  constructor(
    readonly p: number,
    readonly a: number,
    readonly b: number,
    readonly axis: AxisFn,
    /** How far along a-to-b the joint sits when the limb is straight (0 to 1). */
    readonly ratio: number,
    /** The fraction of the offset removed per pass. */
    readonly gain = 0.5,
  ) {}

  solve(w: World) {
    const { x } = w
    const n = this.axis(w, this.n)
    const k = this.p * 3
    const ka = this.a * 3
    const kb = this.b * 3
    const target =
      (x[ka] + (x[kb] - x[ka]) * this.ratio) * n[0] +
      (x[ka + 1] + (x[kb + 1] - x[ka + 1]) * this.ratio) * n[1] +
      (x[ka + 2] + (x[kb + 2] - x[ka + 2]) * this.ratio) * n[2]
    const off = (target - (x[k] * n[0] + x[k + 1] * n[1] + x[k + 2] * n[2])) * this.gain
    x[k] += n[0] * off
    x[k + 1] += n[1] * off
    x[k + 2] += n[2] * off
  }
}

/**
 * A one-sided bend limit for a joint a string is tied to (the knee). The joint may sit anywhere the rods and
 * strings allow, but never on the wrong side of the line between its neighbours: when it is, it is mirrored
 * across that line, which keeps both bone lengths exactly. A gentle pull also keeps it near the bending plane,
 * so the leg folds like a hinge rather than wandering sideways.
 */
export class SideLimit implements Constraint {
  private readonly u: Vec3 = [0, 0, 0]
  private readonly n: Vec3 = [0, 0, 0]
  private readonly p: Vec3 = [0, 0, 0]

  constructor(
    readonly upper: number,
    readonly joint: number,
    readonly lower: number,
    readonly axis: AxisFn,
    /** The side the joint must stay on, as +1 or -1 along (bone direction x axis). */
    readonly side: 1 | -1,
    /** How much of the sideways drift (along the axis) is removed per pass, 0 to 1. */
    readonly planar = 0.6,
  ) {}

  solve(w: World) {
    const { u, n, p } = this
    const { x } = w
    const s = this.upper * 3
    const e = this.joint * 3
    const t = this.lower * 3
    u[0] = x[t] - x[s]
    u[1] = x[t + 1] - x[s + 1]
    u[2] = x[t + 2] - x[s + 2]
    const d = Math.hypot(u[0], u[1], u[2])
    if (d < 1e-6) return
    u[0] /= d
    u[1] /= d
    u[2] /= d
    this.axis(w, n)
    const un = dot(u, n)
    for (let i = 0; i < 3; i++) n[i] -= u[i] * un
    if (Math.hypot(n[0], n[1], n[2]) < 1e-6) return
    normalize(n)
    cross(u, n, p)
    // the joint's offset from the line, split into the bending direction and the hinge-axis direction
    const rx = x[e] - x[s]
    const ry = x[e + 1] - x[s + 1]
    const rz = x[e + 2] - x[s + 2]
    const ra = rx * u[0] + ry * u[1] + rz * u[2]
    const px = rx - u[0] * ra
    const py = ry - u[1] * ra
    const pz = rz - u[2] * ra
    const bend = (px * p[0] + py * p[1] + pz * p[2]) * this.side
    const sway = px * n[0] + py * n[1] + pz * n[2]
    let dx = 0
    let dy = 0
    let dz = 0
    if (bend < 0) {
      // wrong side: mirror across the line
      const k = -2 * bend * this.side
      dx += p[0] * k
      dy += p[1] * k
      dz += p[2] * k
    }
    const q = -sway * this.planar
    dx += n[0] * q
    dy += n[1] * q
    dz += n[2] * q
    x[e] += dx
    x[e + 1] += dy
    x[e + 2] += dz
  }
}

/**
 * Keeps two particles from changing places along an axis: `b` stays at least `gap` further along it than `a`.
 * Both are pushed, by their masses, so it shoves nothing that is not in the way (legs that meet, not cross).
 */
export class SeparationLimit implements Constraint {
  private readonly n: Vec3 = [0, 0, 0]

  constructor(
    readonly a: number,
    readonly b: number,
    readonly axis: AxisFn,
    readonly gap: number,
  ) {}

  solve(w: World) {
    const { x } = w
    const n = this.axis(w, this.n)
    const ka = this.a * 3
    const kb = this.b * 3
    const sd = (x[kb] - x[ka]) * n[0] + (x[kb + 1] - x[ka + 1]) * n[1] + (x[kb + 2] - x[ka + 2]) * n[2]
    if (sd >= this.gap) return
    const wa = w.w[this.a]
    const wb = w.w[this.b]
    const s = (this.gap - sd) / (wa + wb)
    x[ka] -= n[0] * wa * s
    x[ka + 1] -= n[1] * wa * s
    x[ka + 2] -= n[2] * wa * s
    x[kb] += n[0] * wb * s
    x[kb + 1] += n[1] * wb * s
    x[kb + 2] += n[2] * wb * s
  }
}

/**
 * Keeps `p` on the near side of a plane through `ref`: `(p - ref) . normal >= offset`. Both particles are moved,
 * in proportion to how light each is, so that a limit between two parts of the body never pushes the whole body.
 */
export class PlaneLimit implements Constraint {
  private readonly n: Vec3 = [0, 0, 0]

  constructor(
    readonly p: number,
    readonly ref: number,
    readonly normal: AxisFn,
    readonly offset: number,
  ) {}

  solve(w: World) {
    const { x } = w
    const n = this.normal(w, this.n)
    const k = this.p * 3
    const r = this.ref * 3
    const sd = (x[k] - x[r]) * n[0] + (x[k + 1] - x[r + 1]) * n[1] + (x[k + 2] - x[r + 2]) * n[2]
    if (sd >= this.offset) return
    const push = this.offset - sd
    const wp = w.w[this.p]
    const wr = w.w[this.ref]
    const s = push / (wp + wr)
    x[k] += n[0] * wp * s
    x[k + 1] += n[1] * wp * s
    x[k + 2] += n[2] * wp * s
    x[r] -= n[0] * wr * s
    x[r + 1] -= n[1] * wr * s
    x[r + 2] -= n[2] * wr * s
  }
}

const UP: Vec3 = [0, 1, 0]
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2))

/** The heading of the line from particle `a` to particle `b`, as the angle about the vertical axis (0 = along +x). */
export function headingOf(w: World, a: number, b: number): number {
  return Math.atan2(-(w.x[b * 3 + 2] - w.x[a * 3 + 2]), w.x[b * 3] - w.x[a * 3])
}

/**
 * A soft spring on how a body is turned about the vertical axis: the strings of a real marionette are tied in
 * pairs a hand apart, which keeps the body facing where the bar faces. This does the same, gently. The body is
 * the line `a`-`b` (shoulders, hips); it is turned about `pivot` toward the heading `target()` gives. With
 * `others`, the correction is shared with them (an internal spring between two bodies, which must not push the
 * pair anywhere); without, only `group` turns (a string pulling on it).
 */
export class YawSpring implements Constraint {
  private share = -1

  constructor(
    readonly a: number,
    readonly b: number,
    readonly group: readonly number[],
    readonly pivot: number,
    readonly target: () => number,
    /** The fraction of the heading error removed per pass. */
    readonly gain: number,
    readonly others: readonly number[] = [],
    /** The most a single pass may turn the body, in radians. */
    readonly maxStep = 0.03,
  ) {}

  solve(w: World) {
    const err = wrap(this.target() - headingOf(w, this.a, this.b))
    const turn = clamp(err * this.gain, -this.maxStep, this.maxStep)
    if (Math.abs(turn) < 1e-7) return
    if (this.others.length) {
      if (this.share < 0) this.share = shareOf(w, this.group, this.others)
      swingPair(w, this.group, this.others, this.pivot, UP, turn * this.share, -turn * (1 - this.share))
    } else swingParticles(w, this.group, this.pivot, UP, turn)
  }
}
