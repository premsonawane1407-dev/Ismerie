/**
 * Which painted face follows which. The sheets hold more than the moods: stages between a gentle smile and surprise (the mouth
 * opening and the eyes widening), between a gentle smile and a curious look (a brow rising, a glance to the side), and between a gentle
 * smile and delight. A change of mood walks along those stages, one frame after another and each faded into the next, so a face never
 * jumps from one mood to another. (A blink is not one of them: it is the eyelids laid over the face that is showing, see build.ts.)
 */
export const GENTLE = 'face-gentleSmile'

/** Pairs of faces that are one step apart. The faces beyond the stages are joined to the gentle smile, which is the place everything passes. */
export const FACE_EDGES: readonly (readonly [string, string])[] = [
  // a gentle smile to surprise: the mouth opens, the eyes widen
  [GENTLE, 'mouth-1'], ['mouth-1', 'mouth-2'], ['mouth-2', 'mouth-3'], ['mouth-3', 'mouth-4'], ['mouth-4', 'face-surprise'],
  // a gentle smile to curious: a brow rises, the eyes glance aside
  [GENTLE, 'gaze-1'], ['gaze-1', 'gaze-2'], ['gaze-2', 'gaze-3'], ['gaze-3', 'gaze-4'], ['gaze-4', 'face-curious'],
  // a gentle smile to delight: the smile widens, the lips part, then a laugh
  [GENTLE, 'smile-1'], ['smile-1', 'smile-2'], ['smile-2', 'smile-3'], ['smile-3', 'smile-4'], ['smile-4', 'face-delight'],
  // thoughtful: a flat-lipped smile between it and the gentle one
  ['face-thoughtful', 'smile-0'], ['smile-0', GENTLE],
  // reading is one fade away from the gentle smile
  [GENTLE, 'face-reading'],
]

const NEIGHBOURS = new Map<string, string[]>()
for (const [a, b] of FACE_EDGES) {
  NEIGHBOURS.set(a, [...(NEIGHBOURS.get(a) ?? []), b])
  NEIGHBOURS.set(b, [...(NEIGHBOURS.get(b) ?? []), a])
}

/** The fewest steps from one face to another, both ends included. Faces with no route are joined directly. */
export function facePath(from: string, to: string): string[] {
  if (from === to) return [from]
  const came = new Map<string, string>([[from, '']])
  const queue = [from]
  for (let i = 0; i < queue.length; i++) {
    for (const n of NEIGHBOURS.get(queue[i]) ?? []) {
      if (came.has(n)) continue
      came.set(n, queue[i])
      if (n === to) {
        const path = [to]
        while (path[0] !== from) path.unshift(came.get(path[0])!)
        return path
      }
      queue.push(n)
    }
  }
  return [from, to]
}

/** How long one step from a face to the next takes. */
const hopTime = () => 0.06

const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * Walks the faces. Give it the face wanted and the time that has passed; it says which face is fully shown and which one is being
 * faded in over it, and how far (0 to 1). A new goal part-way through a step lets that step finish and then heads for the new goal.
 */
export class FaceSequencer {
  /** The face fully shown. */
  current: string
  /** The face fading in over it, or null between steps. */
  next: string | null = null
  /** How far the fade has got, eased, 0 to 1. */
  mix = 0
  private t = 0
  private hop = 0.06
  /** A long change of mood plays a little faster, so it never takes more than about a third of a second to cross the faces between. */
  private pace = 1
  private queue: string[] = []
  private goal: string

  constructor(start: string) {
    this.current = start
    this.goal = start
  }

  get heading() {
    return this.goal
  }

  setGoal(name: string) {
    if (name === this.goal) return
    this.goal = name
    this.queue = facePath(this.next ?? this.current, name).slice(1)
    this.pace = Math.max(1, this.queue.length / 6)
  }

  /** Moves on by `dt` seconds. Returns whether what is shown changed. */
  update(dt: number): boolean {
    let left = Math.max(0, dt)
    let changed = false
    for (let guard = 0; guard < 64; guard++) {
      if (this.next === null) {
        const n = this.queue.shift()
        if (n === undefined) break
        this.next = n
        this.t = 0
        this.hop = hopTime() / this.pace
        changed = true
      }
      const need = (1 - this.t) * this.hop
      if (left >= need) {
        left -= need
        this.current = this.next
        this.next = null
        this.t = 0
        changed = true
      } else {
        this.t += left / this.hop
        left = 0
        changed = true
        break
      }
    }
    this.mix = this.next === null ? 0 : smooth(Math.min(1, this.t))
    return changed
  }
}
