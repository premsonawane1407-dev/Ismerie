import { Group } from 'three'
import { paintFloor, paintSky, paintWallSet, paintWood, PALETTE } from '../art/painters'
import { toTexture } from '../art/paint'
import { group, piece } from '../paper/build'
import { arch, rect } from '../paper/shapes'
import { useStaticPaperGroup } from '../paper/usePaperGroup'
import { PAPER, STAGE, Z } from './stageConfig'

const WINDOW = { x0: -0.27, x1: 0.27, y0: 0.42, yTop: 1.3 }

/** The box set: floor, three walls, a window onto a painted sky, and the dark fly space above. */
export function TheatreStage() {
  const g = useStaticPaperGroup(() => {
    const root = new Group()
    root.name = 'stage'

    // floor: long planks, top surface at y = 0
    const half = STAGE.openingW / 2
    const floorW = 2 * (half + 0.4)
    root.add(
      piece(
        {
          name: 'floor',
          outline: rect(-floorW / 2, -STAGE.apronZ - 0.02, floorW / 2, -STAGE.backZ + 0.02),
          thickness: PAPER.board,
          wobble: 0,
          paper: { color: '#ffffff', map: toTexture(paintFloor()), roughness: 0.82, wash: 0.1, core: '#6b4630' },
        },
        { y: -0.008 - PAPER.board / 2 + 0.002, rx: -Math.PI / 2 },
      ),
    )

    // back wall with the arched window cut out of it
    const backW = STAGE.openingW + 0.06
    const backH = 2.1
    const wall = paintWallSet(11, 440, { wallW: backW, wallH: backH, wainscot: 0.62, cornice: 1.46, setTop: 1.5 })
    root.add(
      piece(
        {
          name: 'back-wall',
          outline: rect(-backW / 2, 0, backW / 2, backH),
          holes: [arch(WINDOW.x0, WINDOW.x1, WINDOW.y0, WINDOW.yTop)],
          thickness: PAPER.board,
          wobble: 0.0015,
          seed: 4,
          paper: { color: '#ffffff', map: toTexture(wall), wash: 0.1, core: '#d6c8a6' },
        },
        { z: Z.backWall },
      ),
    )

    // side walls (inner faces), painted the same way
    const sideD = STAGE.apronZ - STAGE.backZ - 0.2
    const sideWall = paintWallSet(21, 460, { wallW: sideD, wallH: backH, wainscot: 0.62, cornice: 1.46, setTop: 1.5 })
    const sideTex = toTexture(sideWall)
    for (const side of [-1, 1]) {
      root.add(
        piece(
          {
            name: side < 0 ? 'wall-left' : 'wall-right',
            outline: rect(0, 0, sideD, backH),
            thickness: PAPER.sheet,
            wobble: 0,
            paper: { color: '#ffffff', map: sideTex, wash: 0.08 },
          },
          side < 0 ? { x: -half, z: 0.1, ry: Math.PI / 2 } : { x: half, z: 0.1 - sideD, ry: -Math.PI / 2 },
        ),
      )
    }

    // sky seen through the window, plus a warm-white moon
    const sky = piece(
      {
        name: 'sky',
        outline: rect(-0.4, 0.3, 0.4, 1.5),
        thickness: PAPER.tissue,
        wobble: 0,
        paper: { color: '#ffffff', map: toTexture(paintSky()), emissive: '#34437f', emissiveIntensity: 0.38, wash: 0.04 },
        castShadow: false,
      },
      { z: Z.sky },
    )
    root.add(sky)

    // proscenium base layer: walnut-painted cardstock frame with the opening cut out
    const fw = STAGE.openingW / 2 + STAGE.pillar
    const wood = toTexture(paintWood(31, PALETTE.walnut))
    root.add(
      piece(
        {
          name: 'proscenium-base',
          outline: rect(-fw, -0.06, fw, STAGE.openingH + STAGE.header),
          holes: [rect(-STAGE.openingW / 2, 0, STAGE.openingW / 2, STAGE.openingH)],
          thickness: PAPER.card,
          wobble: 0.002,
          seed: 8,
          paper: { color: '#ffffff', map: wood, roughness: 0.8, wash: 0.1, core: '#caa982' },
        },
        { z: Z.procBase },
      ),
    )

    return group('stage', ...root.children)
  }, [])
  return <primitive object={g} />
}
