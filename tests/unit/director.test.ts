// @ts-nocheck -- written as plain JavaScript first; it is run, not type-checked
import { ok, done } from './harness.ts'
import { Director } from '../../src/performance/Director.ts'
import { WELCOME } from '../../src/performance/shows.ts'
import { seq, par, after, wait, say, curtain, clip, show, house } from '../../src/performance/script.ts'

class Rec {
  log = []
  aborted = 0
  begin(c) { this.log.push(['begin', c.a.k, c.a.name ?? c.a.text ?? c.a.to ?? '', +c.at.toFixed(2)]) }
  apply(c, u) { (this.us ??= new Map()).set(c, [...(this.us.get(c) ?? []), u]) }
  end(c) { this.log.push(['end', c.a.k, c.a.name ?? c.a.text ?? c.a.to ?? '']) }
  abort() { this.aborted++ }
}


// 1. the script language: seq adds, par takes the longest, after delays without lengthening past its own
const s1 = show('t', 'T', '', seq(par(curtain(0, 3), say('hi', 1)), wait(1), after(0.5, say('late', 1))))
ok(Math.abs(s1.duration - 5.5) < 1e-9, `duration seq/par/after = ${s1.duration} (want 5.5)`)
ok(s1.cues.map((c) => c.at).join() === '0,0,4.5', 'cue times 0,0,4.5: ' + s1.cues.map((c) => c.at).join())
const lateAt = show('t', 'T', '', seq(wait(1), after(0.5, say('late', 1)))).cues[0].at
ok(lateAt === 1.5, 'after() puts a cue 0.5 s into its stretch: ' + lateAt)

// 2. clips take their own length; a looping clip must be given one
const w = show('t', 'T', '', seq(clip('wave'), clip('bow')))
ok(w.cues[1].at === 5 && Math.abs(w.duration - 9.1) < 1e-9, `wave then bow: bow at ${w.cues[1].at}, ends ${w.duration}`)
let threw = false
try { clip('idle') } catch { threw = true }
ok(threw, 'a looping clip without a length is refused')

// 3. the real show
ok(WELCOME.duration > 40 && WELCOME.duration < 70, `the show lasts ${WELCOME.duration.toFixed(1)} s`)
ok(WELCOME.cues.every((c, i, a) => i === 0 || a[i - 1].at <= c.at), 'cues are in time order')
ok(WELCOME.cues.filter((c) => c.a.k === 'clip').map((c) => c.a.name).join() === 'wave,bow,strollR,bow,strollL', 'moves in order: ' + WELCOME.cues.filter((c) => c.a.k === 'clip').map((c) => c.a.name).join())
const strolls = WELCOME.cues.filter((c) => c.a.k === 'clip' && c.a.name.startsWith('stroll'))
ok(strolls.length === 2, 'one walk out, one walk back')
const takeCue = WELCOME.cues.find((c) => c.a.k === 'take'), putCue = WELCOME.cues.find((c) => c.a.k === 'put')
ok(takeCue.at > strolls[0].at + 4.3 && putCue.at > takeCue.at + 4 && putCue.at < strolls[1].at, `take at ${takeCue.at.toFixed(1)}, put at ${putCue.at.toFixed(1)}, between the two walks`)
// the handR raise and lower are balanced (so what is left is the settle's job)
const moves = WELCOME.cues.filter((c) => c.a.k === 'move')
console.log('  moves:', moves.map((m) => JSON.stringify(m.a.by) + '@' + m.at.toFixed(1)).join(' '))

// 4. the director: runs in order and finishes
const h = new Rec()
let changes = 0
const d = new Director(h, () => changes++)
d.load(WELCOME)
d.play()
for (let i = 0; i < 4000 && d.mode === 'playing'; i++) d.update(1 / 60)
ok(d.mode === 'done', 'plays to the end: ' + d.mode + ' at t=' + d.t.toFixed(2))
const begins = h.log.filter((l) => l[0] === 'begin'), ends = h.log.filter((l) => l[0] === 'end')
ok(begins.length === WELCOME.cues.length && ends.length === begins.length, `every cue begins (${begins.length}) and ends (${ends.length}) exactly once`)
const monotone = [...h.us.values()].every((a) => a.every((u, i) => i === 0 || u >= a[i - 1]) && a[a.length - 1] === 1)
ok(monotone, 'tweens only run forwards and finish at exactly 1')

// 5. pause freezes the show; speed scales it
const h2 = new Rec(), d2 = new Director(h2)
d2.load(WELCOME); d2.play()
for (let i = 0; i < 120; i++) d2.update(1 / 60)
const t0 = d2.t
d2.pause(); for (let i = 0; i < 300; i++) d2.update(1 / 60)
ok(d2.t === t0, `paused: time stays at ${t0.toFixed(2)}`)
d2.resume(); d2.setSpeed(2); for (let i = 0; i < 60; i++) d2.update(1 / 60)
ok(Math.abs(d2.t - (t0 + 2)) < 1e-6, `double speed: one second of clock is two of show (${(d2.t - t0).toFixed(2)})`)
d2.setSpeed(0.5); for (let i = 0; i < 60; i++) d2.update(1 / 60)
ok(Math.abs(d2.t - (t0 + 2.5)) < 1e-6, `half speed: one second of clock is half of show (${(d2.t - t0 - 2).toFixed(2)})`)

// 6. stop puts the theatre back, and the show can start again from the top
d2.stop()
ok(d2.mode === 'idle' && h2.aborted === 1 && d2.t === 0, 'stop: idle, aborted once, time back at 0')
const before = h2.log.length
d2.play(); d2.update(0.01)
ok(h2.log.length > before && h2.log[before][3] === 0, 'play again starts from the first cue')

// 7. a long frame (a slow machine, a tab that was away) still starts every cue in order
const h3 = new Rec(), d3 = new Director(h3)
d3.load(WELCOME); d3.play(); d3.update(0.6)
const order = h3.log.filter((l) => l[0] === 'begin').map((l) => l[3])
ok(order.every((t, i) => i === 0 || order[i - 1] <= t), 'a 0.6 s frame starts cues in order (' + order.length + ' of them)')
d3.update(1000)
ok(d3.mode === 'done', 'one enormous frame still ends the show')

done('director')
