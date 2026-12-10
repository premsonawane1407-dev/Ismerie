import { Group } from 'three'
import { piece } from '../paper/build'
import { rect } from '../paper/shapes'
import { foil, walnutPaper } from '../theatre/paperSpecs'
import { PAPER } from '../theatre/stageConfig'
import { TABLE_TOP, TABLE_W } from './layout'

/**
 * The solid parts of a table, for the physics: a box is `[centre x, centre y, half width, half height]`, relative to the table's centre.
 * Only the top is solid. The legs and the low shelf stand behind the plane the books move in, so a book on the floor slides past
 * in front of them.
 */
export const TABLE_SOLIDS: readonly (readonly [number, number, number, number])[] = [[0, TABLE_TOP - 0.012, TABLE_W / 2, 0.012]]

/** A small walnut reading table made of folded cardboard: a top, an apron, two legs, and a low shelf. */
export function buildReadingTable(seed: number): Group {
  const t = new Group()
  t.name = 'reading-table'
  const W = TABLE_W
  const y = TABLE_TOP
  const legX = W / 2 - 0.03
  t.add(
    piece({ name: 'table-top', outline: rect(-W / 2, y - 0.024, W / 2, y), thickness: 0.06, wobble: 0.0008, seed, paper: walnutPaper(seed, 'light') }),
    piece({ name: 'table-gilt', outline: rect(-W / 2 + 0.012, y - 0.0165, W / 2 - 0.012, y - 0.0125), thickness: PAPER.tissue, wobble: 0, seed: seed + 1, paper: foil(seed + 1) }, { z: 0.0306 }),
    piece({ name: 'table-apron', outline: rect(-W / 2 + 0.02, y - 0.072, W / 2 - 0.02, y - 0.024), thickness: 0.04, wobble: 0.0008, seed: seed + 2, paper: walnutPaper(seed + 2) }),
    piece({ name: 'table-shelf', outline: rect(-W / 2 + 0.02, 0.08, W / 2 - 0.02, 0.094), thickness: 0.05, wobble: 0.0008, seed: seed + 3, paper: walnutPaper(seed + 3, 'light') }),
  )
  for (const s of [-1, 1]) {
    t.add(piece({ name: 'table-leg', outline: rect(s * legX - 0.012, 0, s * legX + 0.012, y - 0.024), thickness: 0.034, wobble: 0.0006, seed: seed + 4 + s, paper: walnutPaper(seed + 4 + s) }))
  }
  return t
}
