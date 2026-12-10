import { Group } from 'three'
import { paintWood, PALETTE } from '../art/painters'
import { cached } from '../art/textures'
import { group, piece } from '../paper/build'
import { circle, rect } from '../paper/shapes'
import { useStaticPaperGroup } from '../paper/usePaperGroup'
import { foil, solid } from './paperSpecs'
import { PAPER, STAGE } from './stageConfig'

/**
 * Static rig hardware in the dark fly space: a beam, a rail with carriages, two pulleys and rope.
 * The control bar and strings are not part of M1; this only sets the stage for them.
 */
export function OverheadRig() {
  const g = useStaticPaperGroup(() => {
    const root = new Group()
    root.name = 'rig'
    const half = STAGE.openingW / 2
    const wood = cached('walnut', () => paintWood(31, PALETTE.walnut))
    const woodSpec = (seed: number) => ({ color: '#ffffff', map: wood, wash: 0.1, core: '#caa982', seed })

    root.add(
      piece({ name: 'main-beam', outline: rect(-half - 0.02, 1.69, half + 0.02, 1.76), thickness: 0.09, wobble: 0.0012, seed: 400, paper: woodSpec(400) }, { z: -0.2 }),
      piece({ name: 'rear-beam', outline: rect(-half - 0.02, 1.56, half + 0.02, 1.6), thickness: 0.06, wobble: 0.0012, seed: 401, paper: woodSpec(401) }, { z: -0.72 }),
      piece({ name: 'rail', outline: rect(-half + 0.02, 1.762, half - 0.02, 1.778), thickness: PAPER.sheet, wobble: 0.0008, seed: 402, paper: foil(402) }, { z: -0.14 }),
    )
    for (const [i, x] of [-0.63, 0.63].entries()) {
      root.add(
        piece({ name: 'bracket', outline: rect(x - 0.008, 1.62, x + 0.008, 1.69), thickness: PAPER.card, wobble: 0.0004, seed: 410 + i, paper: foil(410 + i) }, { z: -0.145 }),
        piece({ name: 'pulley', outline: circle(x, 1.62, 0.045, 28), holes: [circle(x, 1.62, 0.014, 14)], thickness: PAPER.card, wobble: 0.0006, seed: 412 + i, paper: foil(412 + i) }, { z: -0.135 }),
        piece({ name: 'rope', outline: rect(x - 0.045, 1.35, x - 0.039, 1.62), thickness: PAPER.sheet, wobble: 0.0008, seed: 414 + i, paper: solid('#b9a27a', 414 + i) }, { z: -0.13 }),
        piece({ name: 'rope-weight', outline: circle(x - 0.042, 1.33, 0.02, 16), thickness: PAPER.card, wobble: 0, seed: 416 + i, paper: foil(416 + i) }, { z: -0.13 }),
        piece({ name: 'carriage', outline: rect(x - 0.05, 1.77, x + 0.05, 1.81), thickness: 0.05, wobble: 0.0006, seed: 418 + i, paper: foil(418 + i) }, { z: -0.2 }),
      )
    }
    return group('rig', ...root.children)
  }, [])
  return <primitive object={g} />
}
