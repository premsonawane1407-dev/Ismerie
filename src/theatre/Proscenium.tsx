import { Group } from 'three'
import { paintPrint, paintWood, PALETTE } from '../art/painters'
import { cached } from '../art/textures'
import { comb, group, piece } from '../paper/build'
import { arch, arcPts, circle, rect, rosette, star, type Poly } from '../paper/shapes'
import { useStaticPaperGroup } from '../paper/usePaperGroup'
import { foil, glow, solid } from './paperSpecs'
import { PAPER, STAGE, Z, stackZ } from './stageConfig'

const walnut = () => cached('walnut', () => paintWood(31, PALETTE.walnut))
const walnutLight = () => cached('walnut-light', () => paintWood(32, '#6a4528'))

/** Upward scallops (a cresting): flat bottom, round tops. */
function crest(x0: number, x1: number, yBase: number, n: number, rise: number): Poly {
  const out: Poly = [[x0, yBase]]
  const w = (x1 - x0) / n
  for (let i = 0; i < n; i++) {
    const cx = x0 + (i + 0.5) * w
    out.push(...arcPts(cx, yBase, w / 2, rise, Math.PI, 0, 10).slice(1, -1))
  }
  out.push([x1, yBase])
  return out
}

/** The ornate paper proscenium: stacked cardstock layers, gilt foil, fluted pilasters, a crowned header. */
export function Proscenium() {
  const g = useStaticPaperGroup(() => {
    const root = new Group()
    root.name = 'proscenium'
    const half = STAGE.openingW / 2
    const fw = half + STAGE.pillar
    const top = STAGE.openingH + STAGE.header

    // gilt border at the outer edge of the base, and a gilt moulding hugging the opening
    root.add(
      piece(
        {
          name: 'outer-border',
          outline: rect(-fw, -0.06, fw, top),
          holes: [rect(-fw + 0.045, -0.015, fw - 0.045, top - 0.045)],
          thickness: PAPER.sheet,
          wobble: 0.0016,
          seed: 12,
          paper: foil(12),
        },
        { z: Z.procTrim },
      ),
      piece(
        {
          name: 'opening-moulding',
          outline: rect(-half - 0.075, -0.02, half + 0.075, STAGE.openingH + 0.075),
          holes: [rect(-half, 0.0, half, STAGE.openingH)],
          thickness: PAPER.card,
          wobble: 0.0012,
          seed: 13,
          paper: foil(13),
        },
        { z: Z.procTrim },
      ),
    )

    // pilasters with fluting, plinth and capital
    for (const s of [-1, 1]) {
      const cx = s * (half + STAGE.pillar / 2 + 0.01)
      const w = 0.25
      root.add(
        piece(
          {
            name: 'pilaster',
            outline: rect(cx - w / 2, 0.14, cx + w / 2, 1.93),
            thickness: PAPER.card,
            wobble: 0.0014,
            seed: 14 + s,
            paper: { color: '#ffffff', map: walnutLight(), wash: 0.12, core: '#d3b58c', seed: 14 + s },
          },
          { z: Z.procOrnament },
        ),
      )
      for (let k = 0; k < 5; k++) {
        const fx = cx - w / 2 + 0.035 + k * ((w - 0.07) / 4)
        root.add(
          piece(
            {
              name: 'flute',
              outline: rect(fx - 0.007, 0.2, fx + 0.007, 1.87),
              thickness: PAPER.tissue,
              wobble: 0.001,
              seed: 20 + k,
              paper: solid('#3a2416', 20 + k),
            },
            { z: stackZ(Z.procOrnament, 1, 0.005) },
          ),
        )
      }
      root.add(
        piece(
          { name: 'plinth', outline: rect(cx - 0.16, 0.02, cx + 0.16, 0.15), thickness: PAPER.card, wobble: 0.0014, seed: 30, paper: foil(30) },
          { z: stackZ(Z.procOrnament, 2, 0.005) },
        ),
        piece(
          { name: 'capital', outline: rect(cx - 0.16, 1.92, cx + 0.16, 2.02), thickness: PAPER.card, wobble: 0.0014, seed: 31, paper: foil(31) },
          { z: stackZ(Z.procOrnament, 2, 0.005) },
        ),
        piece(
          { name: 'capital-rosette', outline: rosette(cx, 1.97, 0.045, 0.028, 9), thickness: PAPER.sheet, wobble: 0.0008, seed: 32, paper: solid(PALETTE.burgundy, 32) },
          { z: stackZ(Z.procOrnament, 4, 0.005) },
        ),
      )
    }

    // dentil comb hanging into the opening from the header
    root.add(
      piece(
        { name: 'dentils', outline: comb(-half, half, 1.985, 2.07, 0.03, 48), thickness: PAPER.card, wobble: 0.0008, seed: 33, paper: foil(33) },
        { z: Z.procOrnament },
      ),
    )

    // header: bands, a row of rosettes, a central cartouche
    root.add(
      piece(
        { name: 'header-band', outline: rect(-half - 0.2, 2.275, half + 0.2, 2.305), thickness: PAPER.sheet, wobble: 0.0014, seed: 34, paper: foil(34) },
        { z: Z.procOrnament },
      ),
      piece(
        { name: 'header-panel', outline: rect(-half + 0.05, 2.12, half - 0.05, 2.26), thickness: PAPER.sheet, wobble: 0.0016, seed: 35, paper: solid(PALETTE.burgundyDeep, 35) },
        { z: Z.procOrnament },
      ),
    )
    const nRos = 13
    for (let i = 0; i < nRos; i++) {
      const x = -half + 0.18 + (i * (2 * half - 0.36)) / (nRos - 1)
      if (Math.abs(x) < 0.2) continue
      root.add(
        piece(
          { name: 'header-rosette', outline: rosette(x, 2.19, 0.05, 0.03, 8), thickness: PAPER.sheet, wobble: 0.0008, seed: 40 + i, paper: foil(40 + i) },
          { z: stackZ(Z.procOrnament, 1, 0.005) },
        ),
      )
    }
    root.add(
      piece(
        { name: 'cartouche-ring', outline: circle(0, 2.2, 0.19), holes: [circle(0, 2.2, 0.155)], thickness: PAPER.card, wobble: 0.0012, seed: 60, paper: foil(60) },
        { z: Z.procCrest },
      ),
      piece(
        {
          name: 'cartouche-medallion',
          outline: circle(0, 2.2, 0.155),
          thickness: PAPER.sheet,
          wobble: 0.001,
          seed: 61,
          paper: { color: '#ffffff', map: cached('cameo', () => paintPrint(5, 'cameo', 256, 256)), wash: 0.1, seed: 61 },
        },
        { z: stackZ(Z.procCrest, -1, 0.004) },
      ),
      piece(
        { name: 'cartouche-star', outline: star(0, 2.2, 0.06, 0.028, 8), thickness: PAPER.tissue, wobble: 0.0006, seed: 62, paper: glow('#f3d58a', 0.45, 62) },
        { z: stackZ(Z.procCrest, 2, 0.004) },
      ),
    )

    // cresting above the header: scallops, a central finial
    root.add(
      piece(
        { name: 'crest', outline: crest(-half + 0.3, half - 0.3, top - 0.01, 11, 0.075), thickness: PAPER.card, wobble: 0.0012, seed: 70, paper: foil(70) },
        { z: Z.procOrnament },
      ),
      piece(
        { name: 'finial', outline: rosette(0, top + 0.06, 0.1, 0.055, 11), thickness: PAPER.card, wobble: 0.001, seed: 71, paper: foil(71) },
        { z: Z.procCrest },
      ),
      piece(
        { name: 'finial-eye', outline: circle(0, top + 0.06, 0.034), thickness: PAPER.sheet, wobble: 0, seed: 72, paper: solid(PALETTE.burgundy, 72) },
        { z: stackZ(Z.procCrest, 1, 0.005) },
      ),
    )
    return group('proscenium', ...root.children)
  }, [])
  return <primitive object={g} />
}

/** The apron: the stage front with three arched recesses, and the row of paper footlights. */
export function Apron() {
  const g = useStaticPaperGroup(() => {
    const root = new Group()
    root.name = 'apron'
    const w = STAGE.openingW / 2 + STAGE.pillar
    const half = STAGE.openingW / 2
    root.add(
      piece(
        {
          name: 'apron-front',
          outline: rect(-w, -0.4, w, 0.0),
          thickness: PAPER.card,
          wobble: 0.0016,
          seed: 80,
          paper: { color: '#ffffff', map: walnut(), wash: 0.1, core: '#caa982', seed: 80 },
        },
        { z: Z.apronFront },
      ),
      piece(
        { name: 'apron-lip', outline: rect(-w - 0.02, -0.03, w + 0.02, 0.01), thickness: PAPER.board, wobble: 0.0012, seed: 81, paper: foil(81) },
        { z: Z.apronFront + 0.012 },
      ),
    )
    for (let i = -1; i <= 1; i++) {
      const cx = i * 1.06
      root.add(
        piece(
          { name: 'apron-recess', outline: arch(cx - 0.3, cx + 0.3, -0.36, -0.06), thickness: PAPER.sheet, wobble: 0.0012, seed: 82 + i, paper: solid(PALETTE.walnutDark, 82 + i) },
          { z: Z.apronFront + 0.007 },
        ),
        piece(
          {
            name: 'apron-recess-gilt',
            outline: arch(cx - 0.315, cx + 0.315, -0.375, -0.045),
            holes: [arch(cx - 0.3, cx + 0.3, -0.36, -0.06)],
            thickness: PAPER.sheet,
            wobble: 0.0008,
            seed: 85 + i,
            paper: foil(85 + i),
          },
          { z: Z.apronFront + 0.012 },
        ),
      )
    }

    // footlights: gilt half-shells with warm paper bulbs
    root.add(
      piece(
        { name: 'footlight-trough', outline: rect(-half + 0.05, 0.0, half - 0.05, 0.034), thickness: 0.05, wobble: 0.0008, seed: 90, paper: foil(90) },
        { z: Z.footlights },
      ),
    )
    const nBulb = 15
    for (let i = 0; i < nBulb; i++) {
      const x = -half + 0.1 + (i * (2 * half - 0.2)) / (nBulb - 1)
      root.add(
        piece(
          { name: 'footlight-shell', outline: arcPts(x, 0.034, 0.045, 0.05, 0, Math.PI, 14), thickness: PAPER.sheet, wobble: 0, seed: 91 + i, paper: foil(91 + i) },
          { z: Z.footlights + 0.03 },
        ),
        piece(
          { name: 'footlight-bulb', outline: circle(x, 0.062, 0.021, 20), thickness: PAPER.sheet, wobble: 0, seed: 100 + i, paper: glow('#ffd9a0', 2.4, 100 + i), castShadow: false },
          { z: Z.footlights + 0.034 },
        ),
      )
    }
    return group('apron', ...root.children)
  }, [])
  return <primitive object={g} />
}

/** Nested dark card frames in front of the proscenium: the toy-theatre case that gives a shadow-box depth. */
export function CaseFrames() {
  const g = useStaticPaperGroup(() => {
    const root = new Group()
    root.name = 'case'
    const frames = [
      { z: Z.caseOuter, hw: STAGE.openingW / 2 + 0.52, yMin: -0.62, yMax: 2.95, color: '#150f12', name: 'case-outer' },
      { z: Z.caseInner, hw: STAGE.openingW / 2 + 0.4, yMin: -0.5, yMax: 2.85, color: '#241914', name: 'case-inner' },
    ]
    for (const f of frames) {
      root.add(
        piece(
          {
            name: f.name,
            outline: rect(-5, -3, 5, 6),
            holes: [rect(-f.hw, f.yMin, f.hw, f.yMax)],
            thickness: PAPER.board,
            wobble: 0.0025,
            seed: 7,
            paper: solid(f.color, 7, { wash: 0.12, core: '#8a7456' }),
          },
          { z: f.z },
        ),
      )
    }
    return group('case', ...root.children)
  }, [])
  return <primitive object={g} />
}
