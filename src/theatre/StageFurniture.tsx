import { Group } from 'three'
import { paintRug, paintTufted, paintWood, PALETTE } from '../art/painters'
import { cached } from '../art/textures'
import { group, piece } from '../paper/build'
import { arch, arcPts, circle, rect, roundRect, teardrop } from '../paper/shapes'
import { usePaperGroup } from '../paper/usePaperGroup'
import { foil, glow, solid } from './paperSpecs'
import { PAPER, Z } from './stageConfig'

const walnutPaper = (seed: number, tone: 'dark' | 'light' = 'dark') => ({
  color: '#ffffff',
  map: cached(tone === 'dark' ? 'walnut' : 'walnut-light', () => paintWood(tone === 'dark' ? 31 : 32, tone === 'dark' ? PALETTE.walnut : '#6a4528')),
  wash: 0.1,
  core: '#caa982',
  seed,
})

/** A writing desk made of folded cardboard: top, arched kneehole front, drawer faces, and the things on it. */
function buildDesk(): Group {
  const d = new Group()
  d.name = 'desk'
  const W = 0.56
  const D = 0.28
  const H = 0.44
  d.add(
    piece({ name: 'desk-top', outline: rect(-W / 2 - 0.015, -D / 2 - 0.01, W / 2 + 0.015, D / 2 + 0.01), thickness: 0.026, wobble: 0.0012, seed: 301, paper: walnutPaper(301, 'light') }, { y: H, rx: -Math.PI / 2 }),
    piece({ name: 'desk-inlay', outline: rect(-0.23, -0.1, 0.23, 0.1), thickness: PAPER.tissue, wobble: 0.001, seed: 302, paper: solid(PALETTE.forestDeep, 302, { wash: 0.12 }) }, { y: H + 0.0155, rx: -Math.PI / 2 }),
    piece({ name: 'desk-front', outline: rect(-W / 2, 0, W / 2, H - 0.02), holes: [arch(-0.11, 0.11, 0.03, 0.3)], thickness: PAPER.card, wobble: 0.0012, seed: 303, paper: walnutPaper(303) }, { z: D / 2 }),
    piece({ name: 'desk-side', outline: rect(-D / 2, 0, D / 2, H - 0.02), thickness: PAPER.card, wobble: 0.0012, seed: 304, paper: walnutPaper(304) }, { x: -W / 2, ry: -Math.PI / 2 }),
    piece({ name: 'desk-back', outline: rect(-W / 2, 0, W / 2, H - 0.02), thickness: PAPER.sheet, wobble: 0.001, seed: 305, paper: solid('#150e0c', 305) }, { z: -D / 2 + 0.01 }),
  )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y0 = 0.04 + i * 0.113
      const x0 = s > 0 ? 0.14 : -0.265
      d.add(
        piece({ name: 'drawer', outline: rect(x0, y0, x0 + 0.125, y0 + 0.1), thickness: PAPER.sheet, wobble: 0.0008, seed: 310 + i + s, paper: walnutPaper(310 + i + s, 'light') }, { z: D / 2 + 0.006 }),
        piece({ name: 'drawer-gilt', outline: rect(x0 - 0.006, y0 - 0.006, x0 + 0.131, y0 + 0.106), holes: [rect(x0, y0, x0 + 0.125, y0 + 0.1)], thickness: PAPER.tissue, wobble: 0.0005, seed: 316 + i + s, paper: foil(316 + i + s) }, { z: D / 2 + 0.01 }),
        piece({ name: 'drawer-knob', outline: circle(x0 + 0.0625, y0 + 0.05, 0.008, 14), thickness: PAPER.card, wobble: 0, seed: 322, paper: foil(322) }, { z: D / 2 + 0.014 }),
      )
    }
  }
  // on the desk: an open book, a few sheets, an inkwell with a quill, a small lamp, stacked books
  const topY = H + 0.0185
  d.add(
    piece({ name: 'book-cover', outline: rect(-0.085, -0.055, 0.085, 0.055), thickness: 0.012, wobble: 0.0008, seed: 330, paper: solid(PALETTE.burgundy, 330) }, { x: -0.12, y: topY + 0.006, z: 0.03, rx: -Math.PI / 2, rz: 0.12 }),
    piece({ name: 'book-pages', outline: rect(-0.078, -0.049, 0.078, 0.049), thickness: 0.012, wobble: 0.0008, seed: 331, paper: solid('#eadfc6', 331, { core: '#e8dcc3' }) }, { x: -0.12, y: topY + 0.013, z: 0.03, rx: -Math.PI / 2, rz: 0.12 }),
  )
  for (let i = 0; i < 3; i++) {
    d.add(
      piece({ name: 'sheet', outline: rect(-0.045, -0.06, 0.045, 0.06), thickness: PAPER.tissue, wobble: 0.001, seed: 335 + i, paper: solid('#efe6d0', 335 + i, { wash: 0.1 }) }, { x: 0.02 + i * 0.012, y: topY + 0.002 + i * 0.002, z: -0.02 + i * 0.01, rx: -Math.PI / 2, rz: 0.4 - i * 0.35 }),
    )
  }
  d.add(
    piece({ name: 'ink', outline: roundRect(-0.017, 0, 0.017, 0.036, 0.008, 3), thickness: 0.034, wobble: 0.0004, seed: 340, paper: solid('#1d1a2e', 340) }, { x: 0.2, y: topY, z: 0.02 }),
    piece({ name: 'quill', outline: teardrop(0, 0, 0.03, 0.2), thickness: PAPER.tissue, wobble: 0.0006, seed: 341, paper: solid('#efe6d0', 341) }, { x: 0.2, y: topY + 0.2 + 0.034, z: 0.022, rz: -0.35 }),
    piece({ name: 'lamp-stem', outline: rect(-0.007, 0, 0.007, 0.13), thickness: PAPER.card, wobble: 0.0004, seed: 345, paper: foil(345) }, { x: 0.23, y: topY, z: -0.06 }),
    piece({ name: 'lamp-base', outline: arcPts(0, 0, 0.04, 0.022, 0, Math.PI, 14), thickness: PAPER.card, wobble: 0, seed: 346, paper: foil(346) }, { x: 0.23, y: topY, z: -0.06 }),
    piece({ name: 'lamp-shade', outline: arcPts(0, 0, 0.065, 0.06, 0, Math.PI, 18), thickness: PAPER.sheet, wobble: 0.0006, seed: 347, paper: glow('#ffd58a', 1.0, 347) }, { x: 0.23, y: topY + 0.12, z: -0.06 }),
  )
  for (let i = 0; i < 3; i++) {
    d.add(
      piece({ name: 'stack-book', outline: rect(-0.07 + i * 0.004, -0.05, 0.07 - i * 0.003, 0.05), thickness: 0.022, wobble: 0.0008, seed: 350 + i, paper: solid(['#2f4d3b', '#8a5a2e', '#2b3a5c'][i], 350 + i) }, { x: -0.19, y: topY + 0.011 + i * 0.023, z: -0.05, rx: -Math.PI / 2, rz: 0.1 * i }),
    )
  }
  return d
}

/** A green tufted armchair: arms as box-like blocks, a buttoned back, a gilt-button seat. */
function buildArmchair(): Group {
  const a = new Group()
  a.name = 'armchair'
  const tuft = (key: string, n = 4) => cached(key, () => paintTufted(7, '#2f5a43', 256, 256, n))
  const green = (key: string, seed: number, n = 4) => ({ color: '#ffffff', map: tuft(key, n), wash: 0.08, core: '#27483a', seed })
  const D = 0.3
  a.add(
    piece({ name: 'chair-back', outline: roundRect(-0.21, 0.17, 0.21, 0.64, 0.09, 5), thickness: 0.05, wobble: 0.0016, seed: 360, paper: green('tuft-back', 360, 5) }, { z: -D / 2 + 0.02 }),
    piece({ name: 'chair-seat', outline: rect(-0.2, -D / 2, 0.2, D / 2), thickness: 0.05, wobble: 0.0014, seed: 361, paper: green('tuft-seat', 361, 3) }, { y: 0.19, rx: -Math.PI / 2 }),
    piece({ name: 'chair-seat-front', outline: rect(-0.2, 0.04, 0.2, 0.165), thickness: PAPER.card, wobble: 0.0012, seed: 362, paper: green('tuft-front', 362, 3) }, { z: D / 2 }),
  )
  for (const s of [-1, 1]) {
    a.add(
      piece({ name: 'chair-arm', outline: roundRect(s * 0.2 - 0.03, 0.04, s * 0.2 + 0.03, 0.36, 0.028, 5), thickness: D, wobble: 0.0012, seed: 363 + s, paper: green('tuft-arm', 363 + s, 2) }, { z: 0 }),
      piece({ name: 'chair-leg', outline: rect(s * 0.2 - 0.016, 0, s * 0.2 + 0.016, 0.045), thickness: 0.03, wobble: 0.0004, seed: 366 + s, paper: walnutPaper(366 + s) }, { z: D / 2 - 0.03 }),
      piece({ name: 'chair-leg-back', outline: rect(s * 0.2 - 0.016, 0, s * 0.2 + 0.016, 0.045), thickness: 0.03, wobble: 0.0004, seed: 368 + s, paper: walnutPaper(368 + s) }, { z: -D / 2 + 0.03 }),
    )
  }
  return a
}

/** Desk, armchair and rug. Both pieces sit toward the sides, keeping the centre clear for the puppet. */
export function StageFurniture() {
  const g = usePaperGroup(() => {
    const root = new Group()
    root.name = 'furniture'
    const desk = buildDesk()
    desk.position.set(1.12, 0, Z.furniture - 0.04)
    desk.rotation.y = -0.08
    const chair = buildArmchair()
    chair.position.set(-1.14, 0, Z.furniture)
    chair.rotation.y = 0.2
    root.add(desk, chair)
    root.add(
      piece(
        {
          name: 'rug',
          outline: rect(-0.74, -0.34, 0.74, 0.34),
          thickness: 0.006,
          wobble: 0.003,
          seed: 380,
          paper: { color: '#ffffff', map: cached('rug', () => paintRug()), wash: 0.1, core: '#4a1b25', seed: 380 },
        },
        { x: 0, y: 0.003, z: -0.38, rx: -Math.PI / 2 },
      ),
    )
    return group('furniture', ...root.children)
  }, [])
  return (
    <>
      <primitive object={g} />
      {/* the desk lamp's small warm pool */}
      <pointLight position={[1.34, 0.7, -0.6]} intensity={0.5} distance={1.2} decay={2} color="#ffbf70" />
    </>
  )
}
