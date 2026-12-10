import { Z } from '../theatre/stageConfig'
import { BOOK } from './registry'

/** The plane the books move in: a hair behind her hands, so her fingers close over the front of a book. */
export const PROP_Z = Z.puppet - 0.014
/** The reading tables stand behind that plane, so a book on one stands just in front of it. */
export const TABLE_Z = Z.puppet - 0.06
export const TABLE_TOP = 0.36
export const TABLE_W = 0.3
/** How far from the centre each table stands: just where a hanging hand reaches when she has walked about half way across. */
export const TABLE_X = 0.64
/** The top of the rug the floor is covered with. */
export const FLOOR_Y = 0.006
/** The side walls of the set. Anything that goes past them is put back. */
export const STAGE_HALF_X = 1.4

/** Where each book starts, and where it goes back to when tidied. */
export const BOOK_START = [
  { id: 'folio', def: 'burgundy', x: TABLE_X - 0.055, y: TABLE_TOP + BOOK.h / 2 + 0.0005 },
  { id: 'herbal', def: 'forest', x: TABLE_X + 0.055, y: TABLE_TOP + BOOK.h / 2 + 0.0005 },
  { id: 'atlas', def: 'navy', x: -TABLE_X, y: TABLE_TOP + BOOK.h / 2 + 0.0005 },
] as const
