// @ts-nocheck -- plain JavaScript in a .ts file; it is run, not type-checked
// Every move she knows: played on the real solver, it stays stable, inside the strings' ranges, and ends when it should.
import { ok, done } from './harness.ts'
import { Marionette } from '../../src/rig/marionette.ts'
import { REST_CONTROL, CONTROL_KEYS, CONTROL_RANGE } from '../../src/rig/control.ts'
import { CLIPS, CLIP_ORDER } from '../../src/animation/clips.ts'
import { ClipPlayer } from '../../src/animation/player.ts'

const DT = 1 / 60

for (const name of CLIP_ORDER) {
  const m = new Marionette()
  const control = { ...REST_CONTROL }
  let playing = null
  const player = new ClipPlayer({
    commit: (p) => {
      for (const k in p) control[k] = Math.min(CONTROL_RANGE[k][1], Math.max(CONTROL_RANGE[k][0], control[k] + p[k]))
    },
    playing: (n) => {
      playing = n
    },
  })
  for (let i = 0; i < 120; i++) m.step(DT, control)
  player.play(name)
  const clip = CLIPS[name]
  const total = clip.loop ? 3 * clip.duration : clip.duration + 3.5
  const c = { ...REST_CONTROL }
  let inRange = true
  let finite = true
  for (let i = 0; i < Math.round(total / DT); i++) {
    for (const k of CONTROL_KEYS) c[k] = control[k]
    player.update(DT, c)
    for (const k of CONTROL_KEYS) {
      if (c[k] < CONTROL_RANGE[k][0] - 1e-6 || c[k] > CONTROL_RANGE[k][1] + 1e-6) inRange = false
      c[k] = Math.min(CONTROL_RANGE[k][1], Math.max(CONTROL_RANGE[k][0], c[k]))
    }
    m.step(DT, c)
    if (i % 30 === 0) for (let q = 0; q < m.world.n * 3; q++) if (!Number.isFinite(m.world.x[q])) finite = false
  }
  ok(finite, `${name}: every position stays a real number`)
  ok(m.recoveries === 0, `${name}: the solver never had to recover (${m.recoveries})`)
  ok(inRange, `${name}: the strings are never asked for more than they can give`)
  if (clip.loop) ok(playing === name, `${name}: a looping move is still going`)
  else ok(playing === null, `${name}: a one-off move ends by itself`)
}

done('clips')
