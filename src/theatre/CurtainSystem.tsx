import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Group } from 'three'
import { PALETTE } from '../art/painters'
import { fringeAlong, group, piece } from '../paper/build'
import { buildPleated } from '../paper/pleats'
import { circle, rect, rosette, teardrop } from '../paper/shapes'
import { usePaperGroup } from '../paper/usePaperGroup'
import { foil, solid } from './paperSpecs'
import { PAPER, STAGE, Z } from './stageConfig'

/**
 * Folded-paper curtains: accordion pleats with crisp creases, tied back with gilt cords, a swagged
 * valance with paper fringe and tassels. `closed` (0 open .. 1 drawn) compresses or opens the pleats.
 */
export function CurtainSystem({ closed = 0 }: { closed?: number }) {
  const sway = useRef<Group[]>([])
  const last = useRef(0)

  const root = usePaperGroup(() => {
    const g = new Group()
    g.name = 'curtains'
    sway.current = []
    const half = STAGE.openingW / 2
    const hem = 0.03
    const top = STAGE.openingH - 0.02

    // side curtains: hourglass profile, narrow at the tie-back, flaring at the hem
    for (const s of [-1, 1]) {
      const outer = s * (half - 0.005)
      const profile = (v: number) => {
        // v: 0 at the top, 1 at the hem. Width measured inward from the wall.
        const tie = 0.45 // fractional height of the tie-back from the top
        const d = (v - tie) / (v < tie ? tie : 1 - tie)
        return 0.22 + 0.17 * Math.min(1, Math.abs(d)) ** 1.6 + 0.06 * (1 - v)
      }
      const curtain = buildPleated({
        at: (u, v) => [outer - s * u * profile(v), top + (hem - top) * v],
        pleats: 7,
        amp: (_u, v) => 0.055 + 0.03 * v,
        rows: 16,
        color: PALETTE.burgundy,
        seed: 40 + s,
        size: { w: 0.5, h: top },
      })
      const holder = new Group()
      holder.name = s < 0 ? 'curtain-left' : 'curtain-right'
      holder.position.set(outer, 0, Z.curtain)
      curtain.position.x = -outer
      holder.add(curtain)
      holder.userData.baseScale = 1
      g.add(holder)
      sway.current.push(holder)

      // gilt hem fringe along the bottom of the curtain
      const wHem = profile(1)
      g.add(
        piece(
          {
            name: 'hem-fringe',
            outline: fringeAlong((t) => [outer - s * t * wHem, hem + 0.045], 26, 0.012, 0.05),
            thickness: PAPER.tissue,
            wobble: 0.0005,
            seed: 50 + s,
            paper: foil(50 + s),
          },
          { z: Z.curtain + 0.09 },
        ),
      )

      // tie-back: gilt cord and tassel at the waist of the curtain
      const yTie = top + (hem - top) * 0.45
      const xTie = outer - s * 0.17
      g.add(
        piece(
          { name: 'tieback-cord', outline: rect(xTie - 0.13, yTie - 0.012, xTie + 0.13, yTie + 0.012), thickness: PAPER.sheet, wobble: 0.001, seed: 60 + s, paper: foil(60 + s) },
          { z: Z.curtain + 0.1, rz: s * 0.05 },
        ),
        piece(
          { name: 'tassel-head', outline: teardrop(xTie, yTie - 0.01, 0.05, 0.1), thickness: PAPER.sheet, wobble: 0.0006, seed: 62 + s, paper: solid(PALETTE.burgundyDeep, 62 + s) },
          { z: Z.curtain + 0.105 },
        ),
        piece(
          { name: 'tassel-fringe', outline: fringeAlong((t) => [xTie - 0.028 + t * 0.056, yTie - 0.105], 9, 0.008, 0.06), thickness: PAPER.tissue, wobble: 0.0004, seed: 64 + s, paper: foil(64 + s) },
          { z: Z.curtain + 0.106 },
        ),
        piece(
          { name: 'tassel-boss', outline: circle(xTie, yTie - 0.006, 0.022), thickness: PAPER.sheet, wobble: 0, seed: 66 + s, paper: foil(66 + s) },
          { z: Z.curtain + 0.11 },
        ),
      )
    }

    // valance: a dark backing board, three pleated swags, fringe, rosettes and tassels at the joins
    const vTop = STAGE.openingH - 0.005
    g.add(
      piece(
        { name: 'valance-board', outline: rect(-half, vTop - 0.1, half, vTop), thickness: PAPER.sheet, wobble: 0.0016, seed: 70, paper: solid(PALETTE.burgundyDeep, 70) },
        { z: Z.valance - 0.004 },
      ),
    )
    const swags = 3
    const sw = (STAGE.openingW - 0.02) / swags
    for (let i = 0; i < swags; i++) {
      const x0 = -half + 0.01 + i * sw
      const drop = 0.2
      const edge = (u: number) => vTop - 0.04 - drop * Math.sin(Math.PI * u) ** 0.85
      const swag = buildPleated({
        at: (u, v) => {
          const yb = edge(u)
          const yt = vTop
          return [x0 + u * sw, yt + (yb - yt) * v]
        },
        pleats: 9,
        amp: (u) => 0.045 + 0.02 * Math.sin(Math.PI * u),
        rows: 6,
        color: i === 1 ? '#7a303b' : PALETTE.burgundy,
        seed: 80 + i,
        size: { w: sw, h: 0.25 },
      })
      swag.position.z = Z.valance
      g.add(swag)
      g.add(
        piece(
          { name: 'swag-fringe', outline: fringeAlong((t) => [x0 + t * sw, edge(t) + 0.004], 30, 0.01, 0.045), thickness: PAPER.tissue, wobble: 0.0004, seed: 90 + i, paper: foil(90 + i) },
          { z: Z.valance + 0.06 },
        ),
      )
    }
    for (let i = 0; i <= swags; i++) {
      const x = -half + 0.01 + i * sw
      const edgeEnd = i === 0 || i === swags
      g.add(
        piece(
          { name: 'swag-rosette', outline: rosette(x, vTop - 0.055, 0.055, 0.034, 9), thickness: PAPER.card, wobble: 0.0008, seed: 100 + i, paper: foil(100 + i) },
          { z: Z.valance + 0.075 },
        ),
        piece(
          { name: 'swag-rosette-eye', outline: circle(x, vTop - 0.055, 0.02), thickness: PAPER.sheet, wobble: 0, seed: 105 + i, paper: solid(PALETTE.burgundyDeep, 105 + i) },
          { z: Z.valance + 0.082 },
        ),
        piece(
          { name: 'swag-tassel', outline: teardrop(x, vTop - 0.095, 0.04, edgeEnd ? 0.15 : 0.12), thickness: PAPER.sheet, wobble: 0.0005, seed: 110 + i, paper: solid(PALETTE.burgundy, 110 + i) },
          { z: Z.valance + 0.07 },
        ),
        piece(
          { name: 'tassel-trim', outline: fringeAlong((t) => [x - 0.02 + t * 0.04, vTop - 0.205], 7, 0.007, 0.045), thickness: PAPER.tissue, wobble: 0.0003, seed: 115 + i, paper: foil(115 + i) },
          { z: Z.valance + 0.072 },
        ),
      )
    }
    return group('curtains', ...g.children)
  }, [])

  // The curtain panels breathe very slightly, and the motion is stepped (24 Hz) like handmade animation.
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (t - last.current < 1 / 24) return
    last.current = t
    const open = 1 - closed
    sway.current.forEach((h, i) => {
      h.rotation.y = Math.sin(t * 0.45 + i * 1.7) * 0.006
      h.scale.x = open < 1 ? 1 + (1 - open) * 2.2 : 1
    })
  })

  return <primitive object={root} />
}
