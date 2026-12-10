import type { Mesh, Object3D } from 'three'
import { piece } from '../paper/build'
import type { PaperSpec } from '../paper/material'
import type { Poly } from '../paper/shapes'
import { foil, solid } from '../theatre/paperSpecs'
import { COL } from './spec'

export interface CutOpts {
  name: string
  outline: Poly
  holes?: Poly[]
  paper: PaperSpec
  x?: number
  y?: number
  z?: number
  rz?: number
  /** Card thickness. Fine details use tissue-thin paper. */
  t?: number
  wob?: number
  seed?: number
  cast?: boolean
  recv?: boolean
}

/** Cuts one piece of paper and glues it to `parent` at the given offset. */
export function cut(parent: Object3D, o: CutOpts): Mesh {
  const m = piece(
    {
      name: o.name,
      outline: o.outline,
      holes: o.holes,
      thickness: o.t ?? 0.003,
      wobble: o.wob ?? 0.0005,
      seed: o.seed ?? 1,
      paper: { grainScale: 5, ...o.paper, grain: (o.paper.grain ?? 1) * 0.1 },
      castShadow: o.cast ?? true,
      receiveShadow: o.recv ?? true,
    },
    { x: o.x, y: o.y, z: o.z, rz: o.rz },
  )
  parent.add(m)
  return m
}

/** Matt cardstock for small painted details: no grain, so tiny pieces stay clean. */
export const fine = (color: string, seed = 1, extra: Partial<PaperSpec> = {}): PaperSpec => solid(color, seed, { grain: 0, wash: 0.04, roughness: 0.8, ...extra })

export const brass = (seed = 1): PaperSpec => ({ ...foil(seed), color: COL.brass, grain: 0, wash: 0.02 })
