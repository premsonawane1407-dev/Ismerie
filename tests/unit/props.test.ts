// @ts-nocheck -- plain JavaScript in a .ts file; it is run, not type-checked
// The paper books and their physics (Rapier): they rest, fall, can be held, carried, thrown and tidied, and never leave the stage.
import * as R from '@dimforge/rapier3d-compat'
import { Object3D } from 'three'
import { ok, near, done } from './harness.ts'
import { PropWorld } from '../../src/props/world.ts'
import { PropSystem } from '../../src/props/system.ts'
import { TABLE_SOLIDS } from '../../src/props/ReadingTable.ts'
import { BOOK_START, TABLE_X, TABLE_TOP, FLOOR_Y, STAGE_HALF_X } from '../../src/props/layout.ts'

await R.init()
const HALF_H = 0.0575
const def = { half: [0.04, HALF_H, 0.007], density: 1, id: 'x', label: 'x', build: () => null }

function setup() {
  const pw = new PropWorld(R)
  pw.addStatic(0, -0.25 + FLOOR_Y, 3, 0.25)
  for (const s of [-1, 1]) pw.addStatic(s * (STAGE_HALF_X + 0.1), 1, 0.1, 1.5)
  for (const s of [-1, 1]) for (const [cx, cy, hw, hh] of TABLE_SOLIDS) pw.addStatic(s * TABLE_X + cx, cy, hw, hh)
  const sys = new PropSystem(pw)
  return { pw, sys }
}
const none = { L: null, R: null }
const run = (sys, secs, hands = none) => {
  for (let i = 0; i < secs * 60; i++) {
    sys.step(1 / 60)
    if (i % 3 === 0) sys.refresh(0.05, hands)
  }
}
const flat = (a) => Math.abs(Math.sin(a)) < 0.05 // lying flat (the book's own angle near 0 or a half turn)

// 1. the books start on the tables and stay there
{
  const { sys } = setup()
  for (const b of BOOK_START) sys.add(b.id, def, new Object3D(), { x: b.x, y: b.y, a: 0 })
  run(sys, 6)
  for (const [i, b] of BOOK_START.entries()) {
    const it = sys.items[i]
    ok(Math.hypot(it.pose.x - b.x, it.pose.y - b.y) < 0.006 && flat(it.pose.a), `${b.id} rests where it was put (moved ${(Math.hypot(it.pose.x - b.x, it.pose.y - b.y) * 1000).toFixed(1)} mm)`)
  }
}

// 2. dropped books land: on a table, on the floor, and on another book
{
  const { sys } = setup()
  const a = sys.add('a', def, new Object3D(), { x: TABLE_X, y: 0.7, a: 0 })
  const b = sys.add('b', def, new Object3D(), { x: -0.2, y: 0.8, a: 0.4 })
  const c = sys.add('c', def, new Object3D(), { x: 0.2, y: 0.3, a: 0 })
  const d = sys.add('d', def, new Object3D(), { x: 0.2, y: 0.9, a: 0.1 })
  run(sys, 8)
  near(a.pose.y, TABLE_TOP + HALF_H, 0.006, 'a book dropped over a table rests on it')
  const onFloor = (it) => Math.abs(it.pose.y - (FLOOR_Y + HALF_H)) < 0.006 || Math.abs(it.pose.y - (FLOOR_Y + 0.04)) < 0.006
  ok(onFloor(b), `a book dropped at an angle comes to rest on the floor, upright or on its side (y ${b.pose.y.toFixed(3)})`)
  ok(onFloor(c), `a book dropped straight rests on the floor (y ${c.pose.y.toFixed(3)})`)
  ok(d.pose.y > FLOOR_Y + 0.03 && d.pose.y < 0.3 && Math.abs(d.pose.x) < STAGE_HALF_X, `a book dropped onto another settles on or beside it (y ${d.pose.y.toFixed(3)})`)
}

// 3. a hand takes a book, carries it and lets it go
{
  const { sys } = setup()
  const it = sys.add('a', def, new Object3D(), { x: TABLE_X, y: TABLE_TOP + HALF_H + 0.0005, a: 0 })
  run(sys, 1)
  const hand = { x: TABLE_X - 0.02, y: TABLE_TOP + 0.04, z: -0.29, phi: 0, vx: 0, vy: 0 }
  const hands = { L: null, R: hand }
  sys.refresh(0.05, hands)
  ok(sys.reach?.item.id === 'a' && sys.reach.side === 'R', 'a book in reach of the right hand is noticed')
  const startX = it.pose.x
  ok(sys.toggleHold(hands) === 'took' && sys.holding.length === 1, 'pressing take holds it')
  for (let i = 0; i < 20; i++) {
    hand.x -= 0.01
    hand.y += 0.004
    hand.vx = -0.3
    hand.vy = 0.12
    sys.step(1 / 60)
    sys.refresh(0.04, hands)
  }
  ok(it.pose.x < startX - 0.1, `it goes where the hand goes (${((startX - it.pose.x) * 100).toFixed(0)} cm to the left)`)
  ok(sys.toggleHold(hands) === 'dropped' && sys.holding.length === 0, 'pressing again lets it go')
  run(sys, 4, hands)
  ok(it.pose.y < TABLE_TOP + 0.2 && Number.isFinite(it.pose.y), `and it falls (y ${it.pose.y.toFixed(3)})`)
}

// 4. picking with the pointer, throwing, and tidying
{
  const { sys } = setup()
  const it = sys.add('a', def, new Object3D(), { x: 0.3, y: 0.4, a: 0 })
  ok(sys.pick(0.3, 0.4)?.id === 'a', 'a click on a book picks it')
  ok(sys.pick(0.3 + 0.04 + 0.008, 0.4)?.id === 'a', 'a click 8 mm off its edge still picks it (a finger is not exact)')
  ok(!sys.pick(0.6, 0.4), 'a click far from any book picks nothing')
  sys.beginDrag(it, 0.31, 0.42, none, 0)
  for (let i = 1; i <= 8; i++) sys.dragTo(it, 0.31 + i * 0.02, 0.42 + i * 0.01, i * 16)
  sys.endDrag(it, 8 * 16 + 10)
  run(sys, 6)
  ok(Math.abs(it.pose.x) < STAGE_HALF_X + 0.01, `a thrown book lands inside the stage (x ${it.pose.x.toFixed(2)})`)
  sys.tidy(none)
  ok(Number.isFinite(it.pose.x) && Number.isFinite(it.pose.y), 'tidying leaves every book somewhere real')
}

// 5. a book that has left the stage is sent home
{
  const { sys } = setup()
  const it = sys.add('a', def, new Object3D(), { x: 0.3, y: 0.4, a: 0 })
  run(sys, 1)
  sys.pw.release('a', { x: 5, y: 0.5, a: 0 }, 0, 0, 0) // thrown off the edge of the stage
  run(sys, 1)
  ok(Math.abs(it.pose.x - 0.3) < 0.05, `a book that leaves the stage is sent back to where it began (x ${it.pose.x.toFixed(2)}, home 0.30)`)
}

// 6. books pushed together are kept apart, and friction stops a slide
{
  const { sys } = setup()
  const a = sys.add('a', def, new Object3D(), { x: 0.2, y: 0.0635, a: 0 })
  run(sys, 1)
  const b = sys.add('b', def, new Object3D(), { x: 0.2 + 0.054, y: 0.4, a: 0 })
  run(sys, 4)
  const apart = Math.abs(b.pose.x - a.pose.x) >= 0.08 || b.pose.y > a.pose.y + 0.05
  ok(apart, `a book dropped half over another is pushed aside or comes to rest on it (gap ${Math.abs(b.pose.x - a.pose.x).toFixed(3)})`)
  const c = sys.add('c', def, new Object3D(), { x: -0.5, y: 0.0635, a: 0 })
  sys.pw.release('c', { x: -0.5, y: 0.0635, a: 0 }, -0.6, 0, 0)
  run(sys, 4)
  ok(c.pose.x > -0.95 && c.pose.x < -0.5, `a book sliding at 0.6 m/s is stopped by friction (now at x ${c.pose.x.toFixed(2)})`)
}

done('props')
