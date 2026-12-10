/**
 * A small position-based solver for the marionette: particles, hard distance rods, one-sided string tethers and a
 * floor. Plain TypeScript with no engine imports, so it can be tested headlessly and run at a fixed rate.
 *
 * It uses many small sub-steps with one or two relaxation passes each ("small steps"), which keeps rods stiff
 * and hanging chains stable without a large iteration count.
 */

export type Vec3 = [number, number, number]

export interface Constraint {
  solve(w: World, h: number): void
  /** Called once at the start of every sub-step, before the passes (soft constraints reset their accumulated impulse). */
  begin?(): void
}

export class World {
  n = 0
  /** Positions, previous positions and velocities, three numbers per particle. */
  readonly x: Float64Array
  readonly prev: Float64Array
  readonly v: Float64Array
  /** Inverse masses (0 = pinned). */
  readonly w: Float64Array
  readonly constraints: Constraint[] = []
  gravity = -9.81
  /** Air drag as a rate, per second. */
  damping = 0.8
  /** Extra drag that grows with speed (air on paper): it tames a big swing without making a gentle one sluggish. */
  quadDrag = 0
  /** A safety cap on any particle's speed, in metres per second: nothing in a puppet show moves faster. */
  maxSpeed = 4
  /** The fastest any particle moved in the last sub-step (before the cap), for noticing a runaway. */
  peakSpeed = 0

  constructor(readonly capacity: number) {
    this.x = new Float64Array(capacity * 3)
    this.prev = new Float64Array(capacity * 3)
    this.v = new Float64Array(capacity * 3)
    this.w = new Float64Array(capacity)
  }

  add(x: number, y: number, z: number, mass: number): number {
    const i = this.n++
    this.x.set([x, y, z], i * 3)
    this.prev.set([x, y, z], i * 3)
    this.w[i] = mass > 0 ? 1 / mass : 0
    return i
  }

  setMass(i: number, mass: number) {
    this.w[i] = mass > 0 ? 1 / mass : 0
  }

  get(i: number, out: Vec3 = [0, 0, 0]): Vec3 {
    out[0] = this.x[i * 3]
    out[1] = this.x[i * 3 + 1]
    out[2] = this.x[i * 3 + 2]
    return out
  }

  /** One fixed sub-step of `h` seconds with `iterations` relaxation passes over every constraint. */
  step(h: number, iterations = 2) {
    const { x, prev, v, w, n } = this
    const g = this.gravity * h
    for (let i = 0; i < n; i++) {
      const k = i * 3
      prev[k] = x[k]
      prev[k + 1] = x[k + 1]
      prev[k + 2] = x[k + 2]
      if (w[i] === 0) continue
      v[k + 1] += g
      x[k] += v[k] * h
      x[k + 1] += v[k + 1] * h
      x[k + 2] += v[k + 2] * h
    }
    for (const c of this.constraints) c.begin?.()
    for (let it = 0; it < iterations; it++) for (const c of this.constraints) c.solve(this, h)
    const baseDrag = Math.exp(-this.damping * h)
    const quad = this.quadDrag * h
    const cap = this.maxSpeed
    let peak = 0
    for (let i = 0; i < n; i++) {
      const k = i * 3
      if (w[i] === 0) continue
      const ux = (x[k] - prev[k]) / h
      const uy = (x[k + 1] - prev[k + 1]) / h
      const uz = (x[k + 2] - prev[k + 2]) / h
      const drag = quad === 0 ? baseDrag : baseDrag * Math.exp(-quad * Math.hypot(ux, uy, uz))
      let vx = ux * drag
      let vy = uy * drag
      let vz = uz * drag
      const sp = Math.hypot(vx, vy, vz)
      if (sp > peak) peak = sp
      if (sp > cap) {
        const f = cap / sp
        vx *= f
        vy *= f
        vz *= f
        // the position follows the capped speed, so the clamp is real and not just in the bookkeeping
        x[k] = prev[k] + (vx * h) / drag
        x[k + 1] = prev[k + 1] + (vy * h) / drag
        x[k + 2] = prev[k + 2] + (vz * h) / drag
      }
      v[k] = vx
      v[k + 1] = vy
      v[k + 2] = vz
    }
    this.peakSpeed = peak
  }

  /** Shoves a particle: an instantaneous change of velocity. */
  impulse(i: number, dx: number, dy: number, dz: number) {
    this.v[i * 3] += dx
    this.v[i * 3 + 1] += dy
    this.v[i * 3 + 2] += dz
  }

  /** Puts every particle back where `rest` says (3 numbers per particle) and stops it. */
  reset(rest: ArrayLike<number>) {
    for (let k = 0; k < this.n * 3; k++) {
      this.x[k] = rest[k]
      this.prev[k] = rest[k]
      this.v[k] = 0
    }
  }
}

/** A rod: keeps two particles a fixed distance apart (`min` and `max` make it one-sided). */
export class Distance implements Constraint {
  constructor(
    readonly a: number,
    readonly b: number,
    public rest: number,
    readonly mode: 'eq' | 'min' | 'max' = 'eq',
  ) {}

  solve(w: World) {
    const { x } = w
    const ka = this.a * 3
    const kb = this.b * 3
    const dx = x[kb] - x[ka]
    const dy = x[kb + 1] - x[ka + 1]
    const dz = x[kb + 2] - x[ka + 2]
    const len = Math.hypot(dx, dy, dz)
    if (len < 1e-9) return
    const c = len - this.rest
    if (this.mode === 'max' && c <= 0) return
    if (this.mode === 'min' && c >= 0) return
    const wa = w.w[this.a]
    const wb = w.w[this.b]
    const ws = wa + wb
    if (ws === 0) return
    const s = c / (len * ws)
    x[ka] += wa * s * dx
    x[ka + 1] += wa * s * dy
    x[ka + 2] += wa * s * dz
    x[kb] -= wb * s * dx
    x[kb + 1] -= wb * s * dy
    x[kb + 2] -= wb * s * dz
  }
}

/**
 * A string: pulls a particle back whenever it gets farther than `rest` from an anchor that something else
 * moves (the control bar). A slack string does nothing, so it can never push. It is a very stiff spring rather
 * than an unstretchable rod (XPBD compliance, tension only), so the most it can ever do to the body is bounded:
 * asked for something the body cannot do, it stretches a little instead of tearing the puppet apart.
 */
export class Tether implements Constraint {
  /** The accumulated tension impulse this sub-step (zero or negative: it only pulls). */
  private lambda = 0

  constructor(
    readonly p: number,
    /** The anchor, three numbers, read every pass. */
    readonly anchor: Float64Array,
    public rest: number,
    readonly anchorOffset = 0,
    /** Metres of stretch per newton: about the give of a nylon thread at this scale. */
    public compliance = 2.5e-4,
    /** Damping along the string, in seconds: soaks up the ringing a taut thread would otherwise have. */
    public damping = 0.012,
  ) {}

  begin() {
    this.lambda = 0
  }

  solve(w: World, h: number) {
    const { x } = w
    const k = this.p * 3
    const dx = x[k] - this.anchor[this.anchorOffset]
    const dy = x[k + 1] - this.anchor[this.anchorOffset + 1]
    const dz = x[k + 2] - this.anchor[this.anchorOffset + 2]
    const len = Math.hypot(dx, dy, dz)
    if (len < 1e-9) return
    const c = len - this.rest
    const wi = w.w[this.p]
    const a = this.compliance / (h * h)
    // speed of the particle away from the anchor over this sub-step (for the damping term)
    const along = ((x[k] - w.prev[k]) * dx + (x[k + 1] - w.prev[k + 1]) * dy + (x[k + 2] - w.prev[k + 2]) * dz) / len
    const g = (a * this.damping) / h
    let dl = (-c - a * this.lambda - g * along) / ((1 + g) * wi + a)
    // a string only pulls: the impulse may shrink to zero but never turn into a push
    if (this.lambda + dl > 0) dl = -this.lambda
    if (dl === 0) return
    this.lambda += dl
    const s = (wi * dl) / len
    x[k] += dx * s
    x[k + 1] += dy * s
    x[k + 2] += dz * s
  }
}

/** The floor: keeps a particle above `y`, and scrubs some sideways motion off it while it touches. */
export class Floor implements Constraint {
  constructor(
    readonly p: number,
    readonly y: number,
    readonly friction = 0.6,
  ) {}

  solve(w: World) {
    const { x, prev } = w
    const k = this.p * 3
    if (x[k + 1] >= this.y) return
    x[k + 1] = this.y
    x[k] += (prev[k] - x[k]) * this.friction
    x[k + 2] += (prev[k + 2] - x[k + 2]) * this.friction
  }
}

/* ------------------------------------------------------------ vector helpers (plain arrays) */

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

export function cross(a: Vec3, b: Vec3, out: Vec3 = [0, 0, 0]): Vec3 {
  const x = a[1] * b[2] - a[2] * b[1]
  const y = a[2] * b[0] - a[0] * b[2]
  const z = a[0] * b[1] - a[1] * b[0]
  out[0] = x
  out[1] = y
  out[2] = z
  return out
}

export function normalize(a: Vec3): Vec3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  a[0] /= l
  a[1] /= l
  a[2] /= l
  return a
}

/** `from` to `to` as a unit vector. */
export function dir(w: World, from: number, to: number, out: Vec3 = [0, 0, 0]): Vec3 {
  const { x } = w
  out[0] = x[to * 3] - x[from * 3]
  out[1] = x[to * 3 + 1] - x[from * 3 + 1]
  out[2] = x[to * 3 + 2] - x[from * 3 + 2]
  return normalize(out)
}

/** Rotates `v` about the unit `axis` by `angle` (Rodrigues), writing into `out`. */
export function rotateAbout(v: Vec3, axis: Vec3, angle: number, out: Vec3 = [0, 0, 0]): Vec3 {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const d = dot(axis, v) * (1 - c)
  const cx = axis[1] * v[2] - axis[2] * v[1]
  const cy = axis[2] * v[0] - axis[0] * v[2]
  const cz = axis[0] * v[1] - axis[1] * v[0]
  const x = v[0] * c + cx * s + axis[0] * d
  const y = v[1] * c + cy * s + axis[1] * d
  const z = v[2] * c + cz * s + axis[2] * d
  out[0] = x
  out[1] = y
  out[2] = z
  return out
}

/** Rotates the listed particles about `pivot` along `axis` by `angle`: a rigid swing of a whole limb or body. */
export function swingParticles(w: World, ids: readonly number[], pivot: number, axis: Vec3, angle: number) {
  if (Math.abs(angle) < 1e-9) return
  const { x } = w
  const px = x[pivot * 3]
  const py = x[pivot * 3 + 1]
  const pz = x[pivot * 3 + 2]
  const r: Vec3 = [0, 0, 0]
  for (const i of ids) {
    const k = i * 3
    r[0] = x[k] - px
    r[1] = x[k + 1] - py
    r[2] = x[k + 2] - pz
    rotateAbout(r, axis, angle, r)
    x[k] = px + r[0]
    x[k + 1] = py + r[1]
    x[k + 2] = pz + r[2]
  }
}

const centre: Vec3 = [0, 0, 0]

/** The mass-weighted centre of the listed particles, written into `centre`; returns their total mass. */
function centreOf(w: World, lists: readonly (readonly number[])[]): number {
  let m = 0
  let cx = 0
  let cy = 0
  let cz = 0
  for (const ids of lists)
    for (const i of ids) {
      const mi = 1 / w.w[i]
      m += mi
      cx += w.x[i * 3] * mi
      cy += w.x[i * 3 + 1] * mi
      cz += w.x[i * 3 + 2] * mi
    }
  centre[0] = cx / m
  centre[1] = cy / m
  centre[2] = cz / m
  return m
}

/** Total mass of a group of particles. */
export function massOf(w: World, ids: readonly number[]): number {
  let m = 0
  for (const i of ids) m += 1 / w.w[i]
  return m
}

/**
 * A range-of-movement correction between two bodies that share `pivot`: the distal body turns by `angleDistal`
 * about the axis and the proximal one by `angleProximal`, then the pair is shifted so its centre of mass has not
 * moved. A limit is internal to the puppet, so it must never push the whole assembly anywhere; without this, a
 * limit that fights a string would act as a thruster.
 */
export function swingPair(
  w: World,
  distal: readonly number[],
  proximal: readonly number[],
  pivot: number,
  axis: Vec3,
  angleDistal: number,
  angleProximal: number,
) {
  const pivotOnly = [pivot]
  const lists = [distal, proximal, pivotOnly]
  centreOf(w, lists)
  const bx = centre[0]
  const by = centre[1]
  const bz = centre[2]
  swingParticles(w, distal, pivot, axis, angleDistal)
  if (proximal.length) swingParticles(w, proximal, pivot, axis, angleProximal)
  centreOf(w, lists)
  const dx = bx - centre[0]
  const dy = by - centre[1]
  const dz = bz - centre[2]
  const { x } = w
  for (const ids of lists)
    for (const i of ids) {
      x[i * 3] += dx
      x[i * 3 + 1] += dy
      x[i * 3 + 2] += dz
    }
}
