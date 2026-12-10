import { Group } from 'three'
import { piece } from '../paper/build'
import { rect } from '../paper/shapes'
import { foil, solid } from '../theatre/paperSpecs'
import { PAPER } from '../theatre/stageConfig'

/**
 * One kind of thing that can be picked up and put down. The paper it is made of, how big it is, and how heavy: nothing about
 * where it starts or how it is held, so the same definition serves a prop on a shelf or one in her hand.
 */
export interface PropDefinition {
  id: string
  label: string
  /** Half its size in metres: across, up, and front to back. */
  half: readonly [number, number, number]
  /** Heavier things fall and slide the same, but push lighter ones aside. */
  density: number
  build: () => Group
}

/** A small hardback in cardboard: 8 cm across, 11.5 cm tall, 1.4 cm thick. */
export const BOOK = { w: 0.08, h: 0.115, d: 0.014 } as const

/** A cloth-bound book facing the audience: a cardboard cover, a darker spine, a gilt border, a title label and a ribbon. */
function buildBook(cover: string, spine: string, seed: number): Group {
  const { w, h, d } = BOOK
  const hw = w / 2
  const hh = h / 2
  const g = new Group()
  g.name = 'book'
  g.add(
    // the ribbon hangs from the pages, a little below the bottom edge
    piece({ name: 'book-ribbon', outline: rect(0.012, -hh - 0.018, 0.019, -hh + 0.03), thickness: PAPER.tissue, wobble: 0.0004, seed: seed + 5, paper: solid('#8a2f3c', seed + 5) }, { z: 0 }),
    piece({ name: 'book-cover', outline: rect(-hw, -hh, hw, hh), thickness: d, wobble: 0.0006, seed, paper: solid(cover, seed, { wash: 0.12, roughness: 0.84 }) }),
    piece({ name: 'book-spine', outline: rect(-hw, -hh, -hw + 0.011, hh), thickness: d + 0.002, wobble: 0.0004, seed: seed + 1, paper: solid(spine, seed + 1, { wash: 0.1 }) }, { z: 0 }),
    piece({
      name: 'book-border',
      outline: rect(-hw + 0.016, -hh + 0.009, hw - 0.007, hh - 0.009),
      holes: [rect(-hw + 0.0175, -hh + 0.0105, hw - 0.0085, hh - 0.0105)],
      thickness: PAPER.tissue,
      wobble: 0,
      seed: seed + 2,
      paper: foil(seed + 2),
    }, { z: d / 2 + 0.0006 }),
    piece({ name: 'book-label', outline: rect(-0.019, 0.016, 0.027, 0.044), thickness: PAPER.tissue, wobble: 0.0003, seed: seed + 3, paper: solid('#efe6d0', seed + 3) }, { z: d / 2 + 0.0011 }),
    piece({ name: 'book-title-1', outline: rect(-0.013, 0.034, 0.02, 0.0365), thickness: PAPER.tissue, wobble: 0, seed: seed + 4, paper: solid('#3a2a20', seed + 4, { wash: 0.04 }) }, { z: d / 2 + 0.0016 }),
    piece({ name: 'book-title-2', outline: rect(-0.009, 0.024, 0.016, 0.0258), thickness: PAPER.tissue, wobble: 0, seed: seed + 4, paper: solid('#3a2a20', seed + 4, { wash: 0.04 }) }, { z: d / 2 + 0.0016 }),
    // a gilt outline that shows behind the book when a hand is near enough to take it
    piece({
      name: 'glint',
      outline: rect(-hw - 0.007, -hh - 0.007, hw + 0.007, hh + 0.007),
      holes: [rect(-hw + 0.002, -hh + 0.002, hw - 0.002, hh - 0.002)],
      thickness: PAPER.tissue,
      wobble: 0,
      seed: seed + 6,
      paper: { ...foil(seed + 6), emissive: '#ffd58a', emissiveIntensity: 0.9 },
      castShadow: false,
    }, { z: -d / 2 - 0.001 }),
  )
  const glint = g.getObjectByName('glint')
  if (glint) glint.visible = false
  return g
}

const book = (id: string, label: string, cover: string, spine: string, seed: number): PropDefinition => ({
  id,
  label,
  half: [BOOK.w / 2, BOOK.h / 2, BOOK.d / 2],
  density: 1,
  build: () => buildBook(cover, spine, seed),
})

export const PROPS: Record<string, PropDefinition> = {
  burgundy: book('burgundy', 'a burgundy book', '#7a2a36', '#4a1b25', 500),
  forest: book('forest', 'a green book', '#2f5a43', '#1f3629', 510),
  navy: book('navy', 'a blue book', '#2b3a5c', '#1a2440', 520),
}
