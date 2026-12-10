import { ok, done } from './harness.ts'
import { FrameMonitor } from '../../src/engine/frameMonitor.ts'

/** Feeds `seconds` of frames of `ms` each; gives the second at which it said "down", or null. */
function feed(m: FrameMonitor, ms: number, seconds: number): number | null {
  let t = 0
  while (t < seconds) {
    t += ms / 1000
    if (m.frame(ms) === 'down') return t
  }
  return null
}

{
  const m = new FrameMonitor()
  ok(feed(m, 8, 30) === null, 'a stage at 125 frames a second is never lowered')
  ok(feed(m, 16.7, 30) === null, 'a stage at 60 frames a second is never lowered')
}
{
  const m = new FrameMonitor()
  const at = feed(m, 40, 30)
  ok(at !== null, 'a stage at 25 frames a second is lowered')
  ok(at !== null && at >= 7 && at <= 8.5, `it takes the warm-up and two windows to say so (${at?.toFixed(1)} s, wanted about 7)`)
  // after saying so it starts over: the lowered picture gets its own warm-up and its own two windows
  const again = feed(m, 40, 30)
  ok(again !== null && again >= 7, `and a second time only after a fresh warm-up (${again?.toFixed(1)} s)`)
}
{
  // one slow window is not enough, and a good one clears the count
  const m = new FrameMonitor()
  feed(m, 8, 3) // warm-up
  ok(feed(m, 40, 2.05) === null, 'one slow window alone does nothing')
  feed(m, 8, 2.05) // a fast window clears it
  ok(feed(m, 40, 2.05) === null, 'a slow window after a fast one starts the count again')
}
{
  // stalls (the page was hidden, the camera started) say nothing about speed
  const m = new FrameMonitor()
  let said = false
  for (let i = 0; i < 400; i++) if (m.frame(i % 10 === 0 ? 900 : 8) === 'down') said = true
  ok(!said, 'a frame of 900 ms now and then is not counted')
  ok(m.frame(0) === null && m.frame(-5) === null && m.frame(NaN) === null, 'nonsense frame times are ignored')
}
{
  // a machine so slow that every frame is over the stall limit is slow, not stalled: it is still lowered
  const m = new FrameMonitor()
  const at = feed(m, 400, 60)
  ok(at !== null, `a machine at 2.5 frames a second is lowered (${at?.toFixed(1)} s)`)
  // while isolated long frames are still ignored among good ones (a hidden tab coming back)
  const n = new FrameMonitor()
  let said = false
  for (let i = 0; i < 600; i++) if (n.frame(i % 5 === 4 ? 600 : 8) === 'down') said = true
  ok(!said, 'a long frame every fifth frame, among fast ones, is still ignored')
}
{
  const m = new FrameMonitor({ warmup: 0, window: 1, slowMs: 20, windows: 1, stallMs: 250, stallRun: 4 })
  ok(feed(m, 30, 5) !== null, 'the limits can be set')
}

done('frameMonitor')
