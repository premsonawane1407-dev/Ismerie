/**
 * The 1€ filter (Casiez, Roussel and Vogel, 2012): smooths a noisy signal hard while it is nearly still, so a hand held up does not
 * shake the puppet, and hardly at all while it moves fast, so a quick gesture does not lag. `minCutoff` (Hz) is how much it smooths
 * at rest; `beta` is how quickly that smoothing lifts as the speed rises.
 */
export class OneEuro {
  private x = 0
  private dx = 0
  private t = 0
  private primed = false

  constructor(
    private readonly minCutoff = 1.2,
    private readonly beta = 8,
    private readonly dCutoff = 1,
  ) {}

  private static alpha(cutoff: number, dt: number) {
    const tau = 1 / (2 * Math.PI * cutoff)
    return 1 / (1 + tau / dt)
  }

  /** `t` is in seconds. The first value goes straight through. */
  filter(v: number, t: number): number {
    if (!this.primed) {
      this.primed = true
      this.x = v
      this.dx = 0
      this.t = t
      return v
    }
    const dt = Math.max(1e-3, t - this.t)
    this.t = t
    const rate = (v - this.x) / dt
    this.dx += OneEuro.alpha(this.dCutoff, dt) * (rate - this.dx)
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx)
    this.x += OneEuro.alpha(cutoff, dt) * (v - this.x)
    return this.x
  }

  get value() {
    return this.x
  }

  reset() {
    this.primed = false
  }
}
