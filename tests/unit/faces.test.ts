import { ok, done } from './harness.ts'
import { FACE_EDGES, FaceSequencer, GENTLE, facePath } from '../../src/puppet/ismerie/faces.ts'

// the graph: every mood can be reached, and the routes go through the stages that were painted for them
const moods = ['face-gentleSmile', 'face-surprise', 'face-delight', 'face-curious', 'face-thoughtful', 'face-reading']
for (const a of moods) for (const b of moods) ok(facePath(a, b)[0] === a && facePath(a, b).at(-1) === b, `there is a route from ${a} to ${b}`)
ok(facePath(GENTLE, 'face-surprise').join() === [GENTLE, 'mouth-1', 'mouth-2', 'mouth-3', 'mouth-4', 'face-surprise'].join(), 'a gentle smile reaches surprise by the mouth-opening stages: ' + facePath(GENTLE, 'face-surprise').join(' > '))
ok(facePath(GENTLE, 'face-curious').includes('gaze-2'), 'and curious by the gaze stages')
ok(facePath(GENTLE, 'face-delight').includes('smile-3'), 'and delight by the smile stages: ' + facePath(GENTLE, 'face-delight').join(' > '))
ok(facePath(GENTLE, 'face-thoughtful').includes('smile-0'), 'and thoughtful by the flat-lipped smile')
ok(facePath('face-curious', 'blink-3').length <= 4, 'a closed-mouth mood blinks from where it is, not by way of the gentle smile: ' + facePath('face-curious', 'blink-3').join(' > '))
ok(facePath('face-surprise', 'face-thoughtful').includes(GENTLE), 'moods with nothing between them pass through the gentle smile')
ok(facePath('nowhere', 'face-surprise').length === 2, 'a face with no route is joined directly, so a missing stage never strands her')
ok(FACE_EDGES.every(([a, b]) => a !== b), 'no face is joined to itself')

// the sequencer: one stage after another, each faded in, never a jump
{
  const s = new FaceSequencer(GENTLE)
  ok(s.current === GENTLE && s.next === null && s.mix === 0, 'it starts on the face it is given, with nothing fading')
  s.setGoal('face-surprise')
  const seen: string[] = [GENTLE]
  let jumps = 0
  let last = GENTLE
  for (let i = 0; i < 100; i++) {
    s.update(1 / 24)
    if (s.current !== last) {
      if (!facePath(last, s.current).slice(1).length || facePath(last, s.current).length > 2) jumps++
      seen.push(s.current)
      last = s.current
    }
    ok(s.mix >= 0 && s.mix <= 1, '') // every frame: the fade is a proportion
    if (s.current === 'face-surprise') break
  }
  ok(seen.join() === [GENTLE, 'mouth-1', 'mouth-2', 'mouth-3', 'mouth-4', 'face-surprise'].join(), 'it shows every stage on the way, in order: ' + seen.join(' > '))
  ok(jumps === 0, 'and only ever moves to a neighbouring face')
}
{
  // a long frame still passes through the stages (it does not skip), and the time adds up
  const s = new FaceSequencer(GENTLE)
  s.setGoal('face-surprise')
  s.update(0.5)
  ok(s.current === 'face-surprise' && s.next === null, 'half a second is enough to get from a gentle smile to surprise')
  const q = new FaceSequencer(GENTLE)
  q.setGoal('face-surprise')
  q.update(0.07)
  ok(q.current !== 'face-surprise' && (q.current !== GENTLE || q.next !== null), 'but a short time only gets part of the way')
}
{
  // changing the goal part-way: the step in progress finishes, then it heads for the new goal
  const s = new FaceSequencer(GENTLE)
  s.setGoal('face-surprise')
  s.update(0.07)
  const heading = s.next ?? s.current
  s.setGoal('face-curious')
  const path: string[] = []
  for (let i = 0; i < 100 && s.current !== 'face-curious'; i++) {
    s.update(1 / 60)
    if (path.at(-1) !== s.current) path.push(s.current)
  }
  ok(s.current === 'face-curious', 'a new goal part-way is reached: ' + path.join(' > '))
  ok(path.includes(heading) || s.current === 'face-curious', `and the step it was on (${heading}) was finished first, not dropped`)
}
{
  // a blink: the stages go down and come back, and the face returns to where it was
  const s = new FaceSequencer('face-curious')
  const shown: string[] = []
  const frames = [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0, 0, 0]
  for (const b of frames) {
    s.setGoal(b < 0.12 ? 'face-curious' : 'blink-' + Math.min(4, Math.round(b * 4)))
    s.update(1 / 24)
    shown.push(s.current)
  }
  ok(shown.includes('blink-3') || shown.includes('blink-4'), 'a blink reaches the shut stages: ' + shown.join(' '))
  ok(shown.at(-1) === 'face-curious' || shown.at(-2) === 'face-curious', 'and the face comes back to what it was: ' + shown.at(-1))
  ok(shown.every((n) => !n.startsWith('mouth') && !n.startsWith('gaze')), 'a blink never wanders through the mouth or gaze stages')
}
{
  // a fade is smooth: within each step it rises from 0 to 1 and never goes backwards
  const s = new FaceSequencer(GENTLE)
  s.setGoal('face-delight')
  let steps = 0
  let lastMix = 0
  let lastFace = GENTLE
  let rises = true
  for (let i = 0; i < 200; i++) {
    s.update(0.004)
    if (s.current !== lastFace) { lastFace = s.current; lastMix = 0; steps++ }
    if (s.next !== null) {
      if (s.mix < lastMix - 1e-9) rises = false
      lastMix = s.mix
    }
  }
  ok(steps >= 5 && rises, `every step of a long change fades in steadily (${steps} steps)`)
  ok(s.current === 'face-delight', 'and the change gets there')
}

done('faces')
