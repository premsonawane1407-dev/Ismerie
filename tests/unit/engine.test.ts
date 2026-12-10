import { ok, done } from './harness.ts'
import { onPaperStep, paperStepped } from '../../src/engine/paperClock.ts'
import { simSlices } from '../../src/engine/simSlices.ts'
import { reducedMotion } from '../../src/engine/motion.ts'

// the paper clock: listeners hear every step, and stop hearing when they stop listening
{
  let a = 0
  let b = 0
  const offA = onPaperStep(() => a++)
  const offB = onPaperStep(() => b++)
  paperStepped()
  paperStepped()
  offA()
  paperStepped()
  offB()
  paperStepped()
  ok(a === 2 && b === 3, `listeners hear the steps until they stop (a ${a}, b ${b})`)
}

// the simulation's slices (the tests are built as the shipped game is, not as the development server): a frame is one slice of at
// most 50 ms, so a slow frame slows the show a little rather than breaking it
{
  for (const dt of [1 / 144, 1 / 60, 1 / 30]) {
    const s = simSlices(dt)
    ok(s.n === 1 && Math.abs(s.h - dt) < 1e-9, `a frame of ${(dt * 1000).toFixed(1)} ms is one slice of the same length`)
  }
  const long = simSlices(2)
  ok(long.n === 1 && long.h === 0.05, `a two-second frame is one slice of 50 ms (${long.n} of ${long.h})`)
  const none = simSlices(0)
  ok(Number.isFinite(none.n) && Number.isFinite(none.h) && none.h === 0, 'a frame of no time does not break it')
}

// outside a browser nobody has asked for less motion
ok(reducedMotion() === false, 'reduced motion is off when there is no browser to ask')

done('engine')
