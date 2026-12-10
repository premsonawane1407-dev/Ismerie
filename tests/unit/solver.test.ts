// @ts-nocheck -- plain JavaScript in a .ts file; it is run, not type-checked
// The marionette solver: she hangs still, every demo of the strings stays stable and inside its limits, and the result does not
// depend on the frame rate.
import { ok, done } from './harness.ts'
import { Marionette } from '../../src/rig/marionette.ts'
import { REST_CONTROL } from '../../src/rig/control.ts'
import { P } from '../../src/rig/skeleton.ts'

const demos = {
  rest: () => ({ ...REST_CONTROL }),
  march: (t) => {
    const s = Math.sin(t * 3.4)
    return { ...REST_CONTROL, kneeL: 0.11 * Math.max(0, s), kneeR: 0.11 * Math.max(0, -s), y: 0.01, roll: 0.05 * s, x: 0.04 * Math.sin(t * 1.7) }
  },
  kneeBoth: () => ({ ...REST_CONTROL, kneeL: 0.14, kneeR: 0.14 }),
  kneeOver: () => ({ ...REST_CONTROL, kneeL: 0.5, kneeR: 0.5, handL: 0.9, handR: 0.9 }),
  wave: (t) => ({ ...REST_CONTROL, handR: 0.3 + 0.07 * Math.sin(t * 6.5), roll: -0.05, headTilt: 0.12, x: 0.03 * Math.sin(t * 1.3) }),
  sway: (t) => {
    const s = Math.sin(t * 1.5)
    return { ...REST_CONTROL, x: 0.15 * s, roll: -0.09 * s, headTurn: 0.35 * Math.sin(t * 0.8) }
  },
  brisk: (t) => ({ ...REST_CONTROL, x: 0.3 * Math.sin(t * 3), roll: 0.2 * Math.sin(t * 4), z: 0.15 * Math.sin(t * 2.3), y: 0.08 * Math.sin(t * 2), yaw: 0.5 * Math.sin(t * 3.3), handR: 0.2 + 0.2 * Math.sin(t * 5), kneeL: 0.07 + 0.07 * Math.sin(t * 4) }),
  wild: (t) => ({ ...REST_CONTROL, x: 0.5 * Math.sin(t * 5), roll: 0.4 * Math.sin(t * 7), z: 0.3 * Math.sin(t * 4.3), y: 0.2 * Math.sin(t * 3), yaw: 0.8 * Math.sin(t * 6) }),
  lookAround: (t) => ({ ...REST_CONTROL, headTurn: 0.6 * Math.sin(t * 1.2), headNod: 0.4 * Math.sin(t * 0.9), headTilt: 0.4 * Math.sin(t * 1.7) }),
  lift: (t) => ({ ...REST_CONTROL, y: 0.5 * (0.5 + 0.5 * Math.sin(t * 0.8)) }),
}

function kinetic(w) {
  let k = 0
  for (let q = 0; q < w.n; q++) k += (0.5 / w.w[q]) * (w.v[q * 3] ** 2 + w.v[q * 3 + 1] ** 2 + w.v[q * 3 + 2] ** 2)
  return k
}

for (const [name, fn] of Object.entries(demos)) {
  const m = new Marionette()
  const w = m.world
  w.damping = 1.5
  w.quadDrag = 4
  const rods = w.constraints.filter((c) => c.constructor.name === 'Distance' && c.mode === 'eq')
  let maxKE = 0
  let maxRod = 0
  let finite = true
  for (let i = 0; i < 60 * 12; i++) {
    m.step(1 / 60, fn(i / 60))
    maxKE = Math.max(maxKE, kinetic(w))
    for (const c of rods) {
      const a = c.a * 3
      const b = c.b * 3
      maxRod = Math.max(maxRod, Math.abs(Math.hypot(w.x[a] - w.x[b], w.x[a + 1] - w.x[b + 1], w.x[a + 2] - w.x[b + 2]) - c.rest))
    }
    if (i % 60 === 0) for (let q = 0; q < w.n * 3; q++) if (!Number.isFinite(w.x[q])) finite = false
  }
  ok(finite, `${name}: every position stays a real number`)
  ok(m.recoveries === 0, `${name}: the solver never had to recover (${m.recoveries})`)
  ok(maxRod < 0.008, `${name}: the rigid parts stay rigid (worst ${(maxRod * 1000).toFixed(1)} mm, limit 8)`)
  ok(maxKE < 30, `${name}: the energy stays bounded (peak ${maxKE.toFixed(1)}, limit 30)`)
}

// at rest she hangs still
{
  const m = new Marionette()
  for (let i = 0; i < 60 * 8; i++) m.step(1 / 60, REST_CONTROL)
  ok(kinetic(m.world) < 0.01, 'at rest she hangs still (energy ' + kinetic(m.world).toFixed(5) + ')')
}

// the same strings give the same pose at any frame rate
{
  const at = (hz) => {
    const m = new Marionette()
    for (let i = 0; i < hz * 6; i++) m.step(1 / hz, demos.sway(i / hz))
    return [m.world.x[P.pel * 3], m.world.x[P.pel * 3 + 1], m.world.x[P.hC * 3]]
  }
  const a = at(60)
  for (const hz of [30, 120, 144]) {
    const b = at(hz)
    const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    ok(d < 0.02, `${hz} Hz and 60 Hz agree on where she is after 6 s (${(d * 1000).toFixed(1)} mm apart, limit 20)`)
  }
}

done('solver')
