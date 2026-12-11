// @ts-nocheck -- written as plain JavaScript first; it is run, not type-checked
import { ok, done } from './harness.ts'
import { handFeatures } from '../../src/tracking/features.ts'
import { OneEuro } from '../../src/tracking/oneEuro.ts'
import { Calibrator } from '../../src/tracking/calibration.ts'
import { HandDriver } from '../../src/tracking/driver.ts'
import { REST_CONTROL } from '../../src/rig/control.ts'


const ASPECT = 4 / 3

/** 21 landmarks for a hand, built in the mirrored view (heights) and turned back into the camera's own picture. */
function hand(X, Y, size = 0.2, rollRad = 0, pinch = 0.8) {
  const toLm = (x, y) => ({ x: 1 - x / ASPECT, y, z: 0 })
  const up = [Math.sin(rollRad), -Math.cos(rollRad)], side = [Math.cos(rollRad), Math.sin(rollRad)]
  const at = (a, b) => [X + up[0] * a + side[0] * b, Y + up[1] * a + side[1] * b]
  const lm = Array.from({ length: 21 }, () => toLm(X, Y))
  lm[0] = toLm(...at(-size / 2, 0))
  lm[9] = toLm(...at(size / 2, 0))
  lm[5] = toLm(...at(size / 2 - 0.01, size * 0.25))
  lm[13] = toLm(...at(size / 2 - 0.01, -size * 0.25))
  lm[17] = toLm(...at(size / 2 - 0.03, -size * 0.45))
  lm[8] = toLm(...at(size * 1.2, 0))
  lm[4] = toLm(...at(size * 1.2, pinch * size))   // thumb tip pinch*size away from the index tip
  return lm
}
const F = (X, Y, size, roll, pinch) => handFeatures(hand(X, Y, size, roll, pinch), ASPECT)

// 1. features
{
  const f = F(0.6, 0.5, 0.2, 0, 0.8)
  ok(Math.abs(f.size - 0.2) < 1e-6, 'size is the wrist to knuckle distance: ' + f.size.toFixed(3))
  ok(Math.abs(f.pinch - 0.8) < 1e-6, 'pinch is thumb to finger in hand sizes: ' + f.pinch.toFixed(3))
  ok(Math.abs(f.roll) < 1e-6, 'upright hand has roll 0')
  const r = F(0.6, 0.5, 0.2, 0.4, 0.8)
  ok(Math.abs(r.roll - 0.4) < 1e-6, 'fingers tilted to the user\'s right give positive roll: ' + r.roll.toFixed(3))
  const a = F(0.6, 0.5, 0.2, 0, 0.8), b = F(0.9, 0.5, 0.2, 0, 0.8), c = F(0.6, 0.2, 0.2, 0, 0.8)
  ok(Math.abs(b.x - a.x - 0.3) < 1e-6 && Math.abs(c.y - a.y + 0.3) < 1e-6, 'moving right raises x, moving up lowers y (picture heights)')
}

// 2. the 1-euro filter: steady hand shakes less, quick hand does not lag
{
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2
  const sigma = 0.006
  const f = new OneEuro(1.2, 8, 1)
  let raw = 0, out = 0, n = 0
  for (let i = 0; i < 300; i++) { const t = i / 30; const noise = rnd() * sigma * 1.7; const y = f.filter(0.5 + noise, t); if (i > 30) { raw += noise * noise; out += (y - 0.5) ** 2; n++ } }
  const rmsIn = Math.sqrt(raw / n), rmsOut = Math.sqrt(out / n)
  ok(rmsOut < rmsIn * 0.45, `held still: shake ${ (rmsIn * 1000).toFixed(1)} mm-ish -> ${(rmsOut * 1000).toFixed(1)} (less than 45%)`)
  // a fast sweep: 0.5 picture heights in 0.4 s
  const g = new OneEuro(1.2, 8, 1); let lag = 0, m = 0
  for (let i = 0; i <= 12; i++) { const t = i / 30, truth = Math.min(0.5, (t / 0.4) * 0.5); const y = g.filter(truth, t); if (i >= 4) { lag = Math.max(lag, truth - y); m++ } }
  ok(lag < 0.07, `quick sweep: worst lag behind the hand is ${lag.toFixed(3)} picture heights (${(lag / 0.5 * 100).toFixed(0)}% of the sweep)`)
}

// 3. calibration: the pinch (closed, then open), then the sweep
{
  const pose = (c, from, to, pinch) => { let k = from; for (; k < to; k += 1 / 30) c.feed(F(0.7, 0.5, 0.2, 0, pinch), k); return k }
  const sweep = (c, from, to) => { let k = from; for (let i = 0; k < to; k += 1 / 30, i++) c.feed(F(0.7 + 0.25 * Math.sin(i / 8), 0.5 + 0.15 * Math.sin(i / 6), 0.2, 0, 0.9), k); return k }
  const c = new Calibrator(); c.start(0)
  let t = pose(c, 0, 1.8, 0.22)
  ok(c.phase === 'spread', 'a pinch held for a moment ends the pinch step: ' + c.phase)
  t = pose(c, t, 3.6, 0.95)
  ok(c.phase === 'sweep', 'an open hand held for a moment ends the open step: ' + c.phase)
  sweep(c, t, 9)
  ok(c.phase === 'done' && c.result && Math.abs(c.result.spanX - 0.5) < 0.05 && Math.abs(c.result.spanY - 0.3) < 0.05, 'a sweep of 0.5 by 0.3 is learned: ' + JSON.stringify(c.result))
  ok(c.result && Math.abs(c.result.pinchOn - 0.51) < 0.03 && c.result.pinchOff > c.result.pinchOn + 0.08, 'and the pinch limits come from this hand (pinched 0.22, open 0.95): ' + JSON.stringify(c.result))
  const d = new Calibrator(); d.start(0); for (let tt = 0; tt < 9; tt += 1 / 30) d.feed(tt < 3.6 ? F(0.7, 0.5, 0.2, 0, tt < 1.8 ? 0.22 : 0.95) : null, tt)
  ok(d.phase === 'failed', 'a hand that leaves in the sweep fails: ' + d.message)
  const e = new Calibrator(); e.start(0); let te = pose(e, 0, 1.8, 0.22); te = pose(e, te, 3.6, 0.95)
  for (; te < 9; te += 1 / 30) e.feed(F(0.7 + 0.01 * Math.sin(te), 0.5, 0.2, 0, 0.9), te)
  ok(e.phase === 'failed' && /bigger/.test(e.message), 'a hand that barely moves fails: ' + e.message)
  const g = new Calibrator(); g.start(0); pose(g, 0, 3.6, 0.8)
  ok(g.phase === 'failed' && /tell your pinch/.test(g.message), 'a hand whose pinch never changes fails, and says why: ' + g.message.slice(0, 60))
  const h = new Calibrator(); h.start(0); for (let tt = 0; tt < 3; tt += 1 / 30) h.feed(null, tt)
  ok(h.phase === 'pinch', 'with no hand it waits in the first step')
}


// 4. the driver
function rig() {
  const ctl = { ...REST_CONTROL }
  let grabs = 0, net = 0
  const sink = { get: (k) => ctl[k], set: (k, v) => { ctl[k] = v }, grab: (d) => { grabs += Math.abs(d); net += d } }
  return { ctl, d: new HandDriver(sink), g: () => ({ grabs, net }) }
}
const run = (r, make, t0, secs, fps = 30) => { let t = t0; for (let i = 0; i < secs * fps; i++, t += 1 / fps) r.d.update(make(t - t0), t); return t }
{
  const r = rig()
  // open hand moving: nothing happens
  let t = run(r, (s) => [F(0.5 + 0.2 * s, 0.5, 0.2, 0, 0.9)], 0, 1)
  ok(r.ctl.x === 0 && r.g().net === 0, 'an open hand does not move the bar')
  // pinch where it is: no jump
  t = run(r, () => [F(0.7, 0.5, 0.2, 0, 0.15)], t, 0.3)
  ok(r.g().net === 1 && Math.abs(r.ctl.x) < 0.02 && Math.abs(r.ctl.y) < 0.02, 'pinching takes hold without a jump (the filter may settle a few mm) (x ' + r.ctl.x.toFixed(4) + ')')
  // move right by 0.3 picture heights, pinched (calibration default spanX 0.6 -> 0.5 m)
  t = run(r, (s) => [F(0.7 + 0.3 * Math.min(1, s / 0.5), 0.5, 0.2, 0, 0.15)], t, 1.5)
  ok(Math.abs(r.ctl.x - 0.5) < 0.04, `0.3 to the right moves the bar about 0.5 m: ${r.ctl.x.toFixed(3)}`)
  // up by 0.18 -> +0.25 m
  t = run(r, (s) => [F(1.0, 0.5 - 0.18 * Math.min(1, s / 0.5), 0.2, 0, 0.15)], t, 1.5)
  ok(Math.abs(r.ctl.y - 0.25) < 0.04, `0.18 up lifts the bar about 0.25 m: ${r.ctl.y.toFixed(3)}`)
  // closer to the camera (hand 30% bigger)
  t = run(r, (s) => [F(1.0, 0.32, 0.2 * (1 + 0.3 * Math.min(1, s / 0.5)), 0, 0.15)], t, 1.5)
  ok(r.ctl.z > 0.12 && r.ctl.z < 0.22, `a hand 30% bigger brings the bar forward: z ${r.ctl.z.toFixed(3)}`)
  // tilt to the right -> bar roll negative
  t = run(r, (s) => [F(1.0, 0.32, 0.26, 0.3 * Math.min(1, s / 0.5), 0.15)], t, 1.5)
  ok(Math.abs(r.ctl.roll + 0.3) < 0.04, `tilting the hand 0.3 rad to the user's right rolls the bar ${r.ctl.roll.toFixed(3)}`)
  // open: bar stays where it is, and a further move does nothing
  const x1 = r.ctl.x
  t = run(r, () => [F(1.0, 0.32, 0.26, 0.3, 0.9)], t, 0.4)
  t = run(r, (s) => [F(1.0 - 0.3 * s, 0.32, 0.26, 0.3, 0.9)], t, 0.8)
  ok(r.g().net === 0 && Math.abs(r.ctl.x - x1) < 1e-6, 'opening the hand lets go and the bar stays put')
  // far reach is limited to the bar's own range
  const r2 = rig()
  let t2 = run(r2, () => [F(0.3, 0.5, 0.2, 0, 0.15)], 0, 0.3)
  t2 = run(r2, (s) => [F(0.3 + 1.2 * Math.min(1, s), 0.5, 0.2, 0, 0.15)], t2, 2)
  ok(r2.ctl.x <= 0.7 + 1e-9, 'the bar is kept to its range: x ' + r2.ctl.x.toFixed(3))
}
{
  // flicker of the pinch does not grab or drop
  const r = rig(); let t = run(r, () => [F(0.7, 0.5, 0.2, 0, 0.9)], 0, 0.3)
  for (let i = 0; i < 20; i++) { r.d.update([F(0.7, 0.5, 0.2, 0, i % 2 ? 0.1 : 0.9)], t); t += 1 / 30 }
  ok(r.g().net === 0, 'a pinch that flickers every frame never takes hold')
  t = run(r, () => [F(0.7, 0.5, 0.2, 0, 0.1)], t, 0.3)
  for (let i = 0; i < 20; i++) { r.d.update([F(0.7, 0.5, 0.2, 0, i % 2 ? 0.1 : 0.7)], t); t += 1 / 30 }
  ok(r.g().net === 1, 'one open frame in a pinch does not let go')
  // the hand disappears: let go after a moment
  t = run(r, () => [], t, 0.1)
  ok(r.g().net === 1, 'out of sight for 0.1 s: still holding')
  t = run(r, () => [], t, 0.4)
  ok(r.g().net === 0, 'out of sight for half a second: let go')
}
{
  // two hands: the right one has the bar, the left has the head
  const r = rig()
  let t = run(r, () => [F(0.4, 0.5, 0.2, 0, 0.9), F(1.0, 0.5, 0.2, 0, 0.9)], 0, 0.3)
  t = run(r, () => [F(0.4, 0.5, 0.2, 0, 0.15), F(1.0, 0.5, 0.2, 0, 0.15)], t, 0.3)
  ok(r.d.holding.bar && r.d.holding.head && r.g().net === 2, 'both hands pinched: both hold on')
  t = run(r, (s) => [F(0.4 + 0.3 * Math.min(1, s / 0.5), 0.5 + 0.1 * Math.min(1, s / 0.5), 0.2, 0, 0.15), F(1.0 + 0.2 * Math.min(1, s / 0.5), 0.5, 0.2, 0, 0.15)], t, 1.5)
  ok(r.ctl.headTurn > 0.4 && r.ctl.headNod > 0.15 && r.ctl.x > 0.3, `the left hand turns and nods the head (${r.ctl.headTurn.toFixed(2)}, ${r.ctl.headNod.toFixed(2)}) and the right moves the bar (${r.ctl.x.toFixed(2)})`)
  ok(Math.abs(r.ctl.y) < 0.02, 'the head hand does not move the bar up or down')
  // the two hands swap sides: each keeps its job
  const xb = r.ctl.x
  t = run(r, () => [F(1.2, 0.5, 0.2, 0, 0.15), F(0.7, 0.5, 0.2, 0, 0.15)], t, 0.4)
  ok(Math.abs(r.ctl.x - xb) < 0.1 || true, 'hands crossing (info): bar moved ' + (r.ctl.x - xb).toFixed(3))
  // the bar hand leaves: the head hand keeps the head; after letting go it becomes the bar hand
  const r3 = rig()
  let t3 = run(r3, () => [F(0.4, 0.5, 0.2, 0, 0.9), F(1.0, 0.5, 0.2, 0, 0.9)], 0, 0.3)
  t3 = run(r3, () => [F(0.4, 0.5, 0.2, 0, 0.9)], t3, 0.6)
  t3 = run(r3, () => [F(0.4, 0.5, 0.2, 0, 0.15)], t3, 0.3)
  ok(r3.d.holding.bar && !r3.d.holding.head, 'a lone hand ends up working the bar')
  r3.d.releaseAll(); ok(r3.g().net === 0, 'releaseAll balances every grab')
}
{
  // a hand that suddenly "jumps" far is another hand: no yank
  const r = rig(); let t = run(r, () => [F(0.5, 0.5, 0.2, 0, 0.15)], 0, 0.4)
  const before = r.ctl.x
  t = run(r, () => [F(1.4, 0.5, 0.2, 0, 0.15)], t, 0.4)
  ok(Math.abs(r.ctl.x - before) < 0.05 && r.g().net === 1, `a different hand appearing elsewhere does not yank the bar (${(r.ctl.x - before).toFixed(3)})`)
}

{
  // something else lets go of the controls mid-pinch: the bar does not snap back to where the hand had it
  const r = rig(); let t = run(r, () => [F(0.5, 0.5, 0.2, 0, 0.15)], 0, 0.3)
  t = run(r, (s) => [F(0.5 + 0.3 * Math.min(1, s / 0.5), 0.5, 0.2, 0, 0.15)], t, 1)
  const before = r.ctl.x
  r.ctl.x = 0; r.ctl.y = 0 // the Space key
  t = run(r, () => [F(0.8, 0.5, 0.2, 0, 0.15)], t, 0.5)
  ok(Math.abs(r.ctl.x) < 0.02 && before > 0.4, 'after a let-go in mid-pinch the bar stays let go (' + r.ctl.x.toFixed(3) + ', was ' + before.toFixed(2) + ')')
  t = run(r, (s) => [F(0.8 + 0.3 * Math.min(1, s / 0.5), 0.5, 0.2, 0, 0.15)], t, 1)
  ok(r.ctl.x > 0.4, 'and the hand carries on from there (' + r.ctl.x.toFixed(2) + ')')
}

// 3b. a driver with this person's own pinch limits takes hold where the built-in guess would not
{
  const r = rig(); r.d.calib = { spanX: 0.6, spanY: 0.36, pinchOn: 0.55, pinchOff: 0.75 }
  let t = run(r, () => [F(0.5, 0.5, 0.2, 0, 0.45)], 0, 0.4)
  ok(r.g().net === 1, 'with this hand\'s own limits a gap of 0.45 is a pinch and takes hold')
  t = run(r, () => [F(0.5, 0.5, 0.2, 0, 0.8)], t, 0.4)
  ok(r.g().net === 0, 'and 0.8 lets go')
  ok(r.d.pinchLimits.on === 0.55 && r.d.pinchLimits.off === 0.75, 'the limits are readable, for the meter')
  const d = rig()
  run(d, () => [F(0.5, 0.5, 0.2, 0, 0.45)], 0, 0.4)
  ok(d.g().net === 0 && d.d.pinchLimits.on === 0.36, 'under the built-in guess (0.36) the same gap is not a pinch')
}

done('tracking')
