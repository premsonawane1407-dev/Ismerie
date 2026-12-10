import { Group } from 'three'
import { paintBookStrip, paintPrint, paintWood, PALETTE } from '../art/painters'
import { cached } from '../art/textures'
import { group, piece } from '../paper/build'
import { between, makeRng, pick } from '../paper/rng'
import { arch, arcPts, circle, rect, rosette } from '../paper/shapes'
import { useStaticPaperGroup } from '../paper/usePaperGroup'
import { foil, solid } from './paperSpecs'
import { PAPER, Z } from './stageConfig'

const BOOK_COLORS = ['#6a2a34', '#2f4d3b', '#8a5a2e', '#2b3a5c', '#a07a35', '#7b3d3a', '#3b5a52', '#5b4a6e']

export interface BookshelfProps {
  x: number
  seed?: number
}

/**
 * A cardboard bookcase: a cabinet with arched doors, three open shelves of painted book spines with a few
 * hero books leaning out in front, a curved pediment and a cameo medallion on top.
 */
export function Bookshelf({ x, seed = 1 }: BookshelfProps) {
  const g = useStaticPaperGroup(() => {
    const root = new Group()
    root.name = 'bookshelf'
    const w = 0.66
    const bodyH = 1.12
    const cabH = 0.36
    const depth = 0.1
    const zBack = Z.backWall + 0.014
    const zMid = zBack + depth / 2
    const zFront = zBack + depth
    const wood = cached('walnut', () => paintWood(31, PALETTE.walnut))
    const woodSpec = (s: number) => ({ color: '#ffffff', map: wood, wash: 0.1, core: '#5a3a26', seed: s })
    const rng = makeRng(seed * 977)

    // back panel and uprights
    root.add(
      piece({ name: 'back', outline: rect(-w / 2, 0, w / 2, bodyH), thickness: PAPER.sheet, wobble: 0.001, seed: seed + 1, paper: solid('#1c1210', seed + 1, { core: '#3a2a22' }) }, { z: zBack + 0.002 }),
    )
    for (const s of [-1, 1]) {
      root.add(
        piece({ name: 'upright', outline: rect(s * (w / 2 - 0.0175) - 0.0175, 0, s * (w / 2 - 0.0175) + 0.0175, bodyH), thickness: depth, wobble: 0.0012, seed: seed + 2 + s, paper: woodSpec(seed + 2 + s) }, { z: zMid }),
      )
    }

    // shelves
    const shelfY = [cabH, 0.62, 0.88, bodyH - 0.03]
    shelfY.forEach((y, i) => {
      root.add(
        piece({ name: 'shelf', outline: rect(-w / 2 + 0.03, y, w / 2 - 0.03, y + 0.03), thickness: depth, wobble: 0.001, seed: seed + 10 + i, paper: woodSpec(seed + 10 + i) }, { z: zMid }),
      )
    })

    // book rows and hero books
    for (let c = 0; c < 3; c++) {
      const y0 = shelfY[c] + 0.03
      const y1 = shelfY[c + 1]
      const hh = y1 - y0
      const stripMap = cached(`books-${seed}-${c}`, () => paintBookStrip(seed * 31 + c, 640, Math.round((640 * hh) / (w - 0.07))))
      root.add(
        piece(
          { name: 'books', outline: rect(-w / 2 + 0.035, y0, w / 2 - 0.035, y1), thickness: PAPER.tissue, wobble: 0.0004, seed: seed + 20 + c, paper: { color: '#ffffff', map: stripMap, wash: 0.06, seed: seed + 20 + c } },
          { z: zBack + 0.006 },
        ),
      )
      const heroes = 2 + Math.floor(rng() * 2)
      for (let b = 0; b < heroes; b++) {
        const bx = between(rng, -w / 2 + 0.07, w / 2 - 0.07)
        const bw = between(rng, 0.028, 0.045)
        const bh = between(rng, 0.14, hh - 0.035)
        const lean = (rng() - 0.5) * 0.22
        const col = pick(rng, BOOK_COLORS)
        root.add(
          piece({ name: 'hero-book', outline: rect(-bw / 2, 0, bw / 2, bh), thickness: 0.05, wobble: 0.0008, seed: seed * 7 + c * 5 + b, paper: solid(col, seed * 7 + c * 5 + b, { core: '#e8dcc3' }) }, { x: bx, y: y0, z: zFront - 0.04, rz: lean }),
          piece({ name: 'hero-band', outline: rect(-bw / 2 + 0.002, bh * 0.78, bw / 2 - 0.002, bh * 0.78 + 0.006), thickness: PAPER.tissue, wobble: 0, seed: seed * 9 + b, paper: foil(seed * 9 + b) }, { x: bx, y: y0, z: zFront - 0.014, rz: lean }),
        )
      }
    }

    // cabinet with two arched, gilt-edged doors
    root.add(
      piece({ name: 'cabinet', outline: rect(-w / 2, 0, w / 2, cabH), thickness: PAPER.card, wobble: 0.0012, seed: seed + 30, paper: woodSpec(seed + 30) }, { z: zFront - 0.004 }),
    )
    for (const s of [-1, 1]) {
      const cx = s * 0.165
      root.add(
        piece({ name: 'door', outline: arch(cx - 0.135, cx + 0.135, 0.035, cabH - 0.02), thickness: PAPER.sheet, wobble: 0.001, seed: seed + 32 + s, paper: solid(PALETTE.forestDeep, seed + 32 + s, { core: '#8a7456' }) }, { z: zFront + 0.004 }),
        piece({ name: 'door-gilt', outline: arch(cx - 0.147, cx + 0.147, 0.023, cabH - 0.008), holes: [arch(cx - 0.135, cx + 0.135, 0.035, cabH - 0.02)], thickness: PAPER.sheet, wobble: 0.0006, seed: seed + 34 + s, paper: foil(seed + 34 + s) }, { z: zFront + 0.008 }),
        piece({ name: 'knob', outline: circle(cx - s * 0.1, 0.16, 0.013, 16), thickness: PAPER.card, wobble: 0, seed: seed + 36, paper: foil(seed + 36) }, { z: zFront + 0.012 }),
      )
    }

    // pediment and medallion
    root.add(
      piece({ name: 'pediment', outline: arcPts(0, bodyH, w / 2 + 0.025, 0.1, 0, Math.PI, 36), thickness: PAPER.card, wobble: 0.0012, seed: seed + 40, paper: woodSpec(seed + 40) }, { z: zFront - 0.01 }),
      piece({ name: 'medallion-ring', outline: circle(0, bodyH + 0.17, 0.092, 40), holes: [circle(0, bodyH + 0.17, 0.074, 40)], thickness: PAPER.card, wobble: 0.0008, seed: seed + 41, paper: foil(seed + 41) }, { z: zFront }),
      piece({ name: 'medallion', outline: circle(0, bodyH + 0.17, 0.076, 40), thickness: PAPER.sheet, wobble: 0.0006, seed: seed + 42, paper: { color: '#ffffff', map: cached(`cameo-${seed}`, () => paintPrint(seed + 3, 'cameo', 256, 256)), wash: 0.08, seed: seed + 42 } }, { z: zFront - 0.004 }),
      piece({ name: 'pediment-rosette', outline: rosette(0, bodyH + 0.035, 0.034, 0.02, 8), thickness: PAPER.sheet, wobble: 0.0006, seed: seed + 43, paper: foil(seed + 43) }, { z: zFront + 0.004 }),
    )
    return group('bookshelf', ...root.children)
  }, [seed])
  return <primitive object={g} position={[x, 0, 0]} />
}
