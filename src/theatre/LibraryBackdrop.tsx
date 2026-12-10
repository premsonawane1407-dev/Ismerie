import { Group } from 'three'
import { paintPrint, paintWood, PALETTE } from '../art/painters'
import { cached } from '../art/textures'
import { group, piece } from '../paper/build'
import { makeRng, between } from '../paper/rng'
import { arch, circle, rect, roundRect, type Poly, type Pt } from '../paper/shapes'
import { useStaticPaperGroup } from '../paper/usePaperGroup'
import { foil, glow, solid } from './paperSpecs'
import { PAPER, STAGE, Z } from './stageConfig'

type SkyKind = 'hills' | 'town' | 'pines'

/** A cut-paper skyline silhouette, plus the positions of a few lit windows. */
function skyline(seed: number, kind: SkyKind, x0 = -0.42, x1 = 0.42, base = 0.3): { outline: Poly; windows: Pt[] } {
  const r = makeRng(seed)
  const top: Pt[] = []
  const windows: Pt[] = []
  if (kind === 'hills') {
    for (let x = x0; x <= x1 + 1e-6; x += 0.01) {
      top.push([x, base + 0.3 + 0.08 * Math.sin(x * 8 + seed) + 0.04 * Math.sin(x * 19 + seed * 2)])
    }
  } else if (kind === 'town') {
    let x = x0
    while (x < x1) {
      const bw = between(r, 0.05, 0.11)
      const h = between(r, 0.1, 0.24) + base
      const roof = between(r, 0.02, 0.07)
      if (r() < 0.14) {
        // a church tower with a spire
        top.push([x, h + 0.1], [x + 0.03, h + 0.1], [x + 0.015, h + 0.26], [x, h + 0.1])
        x += 0.03
        continue
      }
      top.push([x, h], [x + bw / 2, h + roof], [x + bw, h])
      if (r() < 0.55) windows.push([x + bw * between(r, 0.3, 0.7), h - 0.04 - r() * 0.03])
      x += bw
    }
  } else {
    let x = x0
    while (x < x1) {
      const tw = between(r, 0.05, 0.09)
      const th = between(r, 0.14, 0.3)
      const yb = base + 0.02
      top.push([x, yb], [x + tw * 0.2, yb + th * 0.4], [x + tw * 0.08, yb + th * 0.4], [x + tw * 0.3, yb + th * 0.7], [x + tw * 0.17, yb + th * 0.7], [x + tw / 2, yb + th], [x + tw * 0.83, yb + th * 0.7], [x + tw * 0.7, yb + th * 0.7], [x + tw * 0.92, yb + th * 0.4], [x + tw * 0.8, yb + th * 0.4], [x + tw, yb])
      x += tw * between(r, 0.7, 0.95)
    }
  }
  const outline: Poly = [[x0, base - 0.05], ...top, [x1, top[top.length - 1][1]], [x1, base - 0.05]]
  return { outline, windows }
}

/** A framed picture: gilt frame ring around a painted print. */
function framedPrint(root: Group, x: number, y: number, w: number, h: number, kind: 'botanical' | 'cameo' | 'landscape', seed: number, z: number) {
  const f = 0.022
  root.add(
    piece(
      {
        name: 'frame',
        outline: roundRect(x - w / 2 - f, y - h / 2 - f, x + w / 2 + f, y + h / 2 + f, 0.006, 3),
        holes: [rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2)],
        thickness: PAPER.card,
        wobble: 0.0008,
        seed,
        paper: foil(seed),
      },
      { z },
    ),
    piece(
      {
        name: 'print',
        outline: rect(x - w / 2 - 0.004, y - h / 2 - 0.004, x + w / 2 + 0.004, y + h / 2 + 0.004),
        thickness: PAPER.tissue,
        wobble: 0.0005,
        seed: seed + 1,
        paper: { color: '#ffffff', map: cached(`print-${kind}-${seed}`, () => paintPrint(seed, kind, 256, Math.round((256 * h) / w))), wash: 0.1, seed: seed + 1 },
      },
      { z: z - 0.003 },
    ),
  )
}

/** A wall candle sconce: gilt bracket, cream candle and a glowing paper flame. */
function sconce(root: Group, x: number, y: number, seed: number) {
  const z = Z.backWall + 0.04
  root.add(
    piece({ name: 'sconce-plate', outline: circle(x, y, 0.038, 24), thickness: PAPER.card, wobble: 0.0006, seed, paper: foil(seed) }, { z: Z.backWall + 0.014 }),
    piece({ name: 'sconce-arm', outline: rect(x - 0.008, y - 0.04, x + 0.008, y), thickness: 0.03, wobble: 0.0004, seed: seed + 1, paper: foil(seed + 1) }, { z: Z.backWall + 0.03 }),
    piece({ name: 'sconce-cup', outline: rect(x - 0.03, y - 0.05, x + 0.03, y - 0.035), thickness: 0.04, wobble: 0.0004, seed: seed + 2, paper: foil(seed + 2) }, { z }),
    piece({ name: 'candle', outline: rect(x - 0.011, y - 0.035, x + 0.011, y + 0.05), thickness: 0.02, wobble: 0.0004, seed: seed + 3, paper: solid(PALETTE.cream, seed + 3) }, { z }),
    piece({ name: 'flame', outline: circle(x, y + 0.072, 0.017, 18), thickness: PAPER.sheet, wobble: 0, seed: seed + 4, paper: glow('#ffc766', 3, seed + 4), castShadow: false }, { z: z + 0.012 }),
  )
}

/** Everything painted onto the walls and seen through the window. */
export function LibraryBackdrop() {
  const g = useStaticPaperGroup(() => {
    const root = new Group()
    root.name = 'backdrop'
    const bz = Z.backWall

    // --- window: frame, mullions, sill ---
    const win = { x0: -0.27, x1: 0.27, y0: 0.42, yTop: 1.3 }
    const spring = win.yTop - (win.x1 - win.x0) / 2
    const wood = cached('walnut', () => paintWood(31, PALETTE.walnut))
    root.add(
      piece(
        {
          name: 'window-frame',
          outline: arch(-0.335, 0.335, 0.355, 1.365),
          holes: [arch(win.x0, win.x1, win.y0, win.yTop)],
          thickness: PAPER.card,
          wobble: 0.0012,
          seed: 120,
          paper: { color: '#ffffff', map: wood, wash: 0.1, core: '#caa982', seed: 120 },
        },
        { z: bz + 0.012 },
      ),
      piece(
        {
          name: 'window-gilt',
          outline: arch(-0.345, 0.345, 0.345, 1.375),
          holes: [arch(-0.335, 0.335, 0.355, 1.365)],
          thickness: PAPER.sheet,
          wobble: 0.0008,
          seed: 121,
          paper: foil(121),
        },
        { z: bz + 0.012 },
      ),
    )
    const bar = (x0: number, y0: number, x1: number, y1: number, seed: number) =>
      piece({ name: 'mullion', outline: rect(x0, y0, x1, y1), thickness: PAPER.sheet, wobble: 0.0006, seed, paper: { color: '#3a2416', wash: 0.1, seed } }, { z: bz + 0.02 })
    root.add(bar(-0.007, win.y0, 0.007, win.yTop - 0.02, 122), bar(win.x0, 0.713, win.x1, 0.727, 123), bar(win.x0, 1.0, win.x1, 1.014, 124))
    for (const [i, a] of [-Math.PI / 4, Math.PI / 4].entries()) {
      root.add(
        piece(
          { name: 'mullion-fan', outline: rect(-0.006, 0, 0.006, 0.27), thickness: PAPER.sheet, wobble: 0.0004, seed: 125 + i, paper: { color: '#3a2416', wash: 0.1, seed: 125 + i } },
          { x: 0, y: spring, z: bz + 0.02, rz: a },
        ),
      )
    }
    root.add(
      piece(
        { name: 'window-sill', outline: rect(-0.39, 0.0, 0.39, 0.035), thickness: 0.07, wobble: 0.0008, seed: 127, paper: { color: '#ffffff', map: wood, wash: 0.1, core: '#caa982', seed: 127 } },
        { y: 0.35, z: bz + 0.045 },
      ),
    )
    // window-seat panel beneath the sill
    root.add(
      piece(
        { name: 'seat-panel', outline: rect(-0.34, 0.0, 0.34, 0.34), thickness: PAPER.card, wobble: 0.0012, seed: 128, paper: solid(PALETTE.forestDeep, 128, { core: '#8a7456' }) },
        { z: bz + 0.01 },
      ),
      piece(
        {
          name: 'seat-panel-gilt',
          outline: rect(-0.3, 0.04, 0.3, 0.3),
          holes: [rect(-0.288, 0.052, 0.288, 0.288)],
          thickness: PAPER.sheet,
          wobble: 0.0006,
          seed: 129,
          paper: foil(129),
        },
        { z: bz + 0.018 },
      ),
    )

    // --- the view: moon, halo, three layers of skyline ---
    const mx = 0.09
    const my = 1.04
    for (const [i, rr] of [0.2, 0.145, 0.1].entries()) {
      root.add(
        piece(
          { name: 'moon-halo', outline: circle(mx, my, rr, 40), thickness: PAPER.tissue, wobble: 0, seed: 130 + i, paper: { ...glow('#d8e2ff', 0.5, 130 + i), transparent: true, opacity: 0.1 + i * 0.05 }, castShadow: false, receiveShadow: false },
          { z: Z.sky + 0.004 + i * 0.002 },
        ),
      )
    }
    root.add(
      piece(
        { name: 'moon', outline: circle(mx, my, 0.055, 40), thickness: PAPER.sheet, wobble: 0.0006, seed: 134, paper: glow('#fff1cd', 1.1, 134), castShadow: false },
        { z: Z.sky + 0.012 },
      ),
    )
    const layers: { kind: SkyKind; z: number; color: string; lit: boolean; base: number }[] = [
      { kind: 'hills', z: Z.sky + 0.045, color: '#3d4a85', lit: false, base: 0.3 },
      { kind: 'town', z: Z.sky + 0.085, color: '#2a3162', lit: true, base: 0.33 },
      { kind: 'pines', z: Z.sky + 0.125, color: '#191d40', lit: false, base: 0.3 },
    ]
    layers.forEach((l, i) => {
      const sk = skyline(150 + i * 7, l.kind, -0.42, 0.42, l.base)
      root.add(piece({ name: `skyline-${l.kind}`, outline: sk.outline, thickness: PAPER.sheet, wobble: 0.0016, seed: 140 + i, paper: solid(l.color, 140 + i, { wash: 0.1, core: '#707aa8' }) }, { z: l.z }))
      if (l.lit) {
        for (const [wx, wy] of sk.windows) {
          root.add(
            piece({ name: 'skyline-window', outline: rect(wx - 0.005, wy - 0.007, wx + 0.005, wy + 0.007), thickness: PAPER.tissue, wobble: 0, seed: 160, paper: glow('#ffc766', 2.2, 160), castShadow: false }, { z: l.z + 0.006 }),
          )
        }
      }
    })

    // --- back wall cornice, framed pictures and sconces ---
    const half = STAGE.openingW / 2
    root.add(
      piece(
        { name: 'cornice', outline: rect(-half, 1.425, half, 1.5), thickness: 0.05, wobble: 0.001, seed: 170, paper: { color: '#ffffff', map: wood, wash: 0.1, core: '#caa982', seed: 170 } },
        { z: bz + 0.03 },
      ),
      piece({ name: 'cornice-gilt', outline: rect(-half, 1.435, half, 1.452), thickness: PAPER.sheet, wobble: 0.0008, seed: 171, paper: foil(171) }, { z: bz + 0.058 }),
    )
    sconce(root, -0.56, 1.12, 180)
    sconce(root, 0.56, 1.12, 190)

    // --- side walls: panelling, rail, cornice, pictures (built in the wall's own frame) ---
    const sideD = STAGE.apronZ - STAGE.backZ - 0.2
    for (const s of [-1, 1]) {
      const wallG = new Group()
      wallG.name = s < 0 ? 'left-wall-decor' : 'right-wall-decor'
      if (s < 0) {
        wallG.position.set(-half, 0, 0.1)
        wallG.rotation.y = Math.PI / 2
      } else {
        wallG.position.set(half, 0, 0.1 - sideD)
        wallG.rotation.y = -Math.PI / 2
      }
      wallG.add(
        piece({ name: 'skirting', outline: rect(0, 0, sideD, 0.07), thickness: PAPER.card, wobble: 0.0008, seed: 200 + s, paper: solid(PALETTE.walnutDark, 200 + s) }, { z: 0.01 }),
        piece({ name: 'chair-rail', outline: rect(0, 0.6, sideD, 0.64), thickness: PAPER.card, wobble: 0.001, seed: 201 + s, paper: { color: '#ffffff', map: wood, wash: 0.1, core: '#caa982', seed: 201 + s } }, { z: 0.016 }),
        piece({ name: 'cornice', outline: rect(0, 1.425, sideD, 1.5), thickness: 0.05, wobble: 0.001, seed: 202 + s, paper: { color: '#ffffff', map: wood, wash: 0.1, core: '#caa982', seed: 202 + s } }, { z: 0.025 }),
      )
      for (let k = 0; k < 4; k++) {
        const x0 = 0.11 + k * 0.33
        wallG.add(
          piece({ name: 'panel', outline: rect(x0, 0.1, x0 + 0.27, 0.54), thickness: PAPER.sheet, wobble: 0.001, seed: 210 + k + s, paper: solid('#26402f', 210 + k + s, { core: '#8a7456' }) }, { z: 0.009 }),
          piece({ name: 'panel-gilt', outline: rect(x0 + 0.015, 0.115, x0 + 0.255, 0.525), holes: [rect(x0 + 0.024, 0.124, x0 + 0.246, 0.516)], thickness: PAPER.tissue, wobble: 0.0005, seed: 215 + k + s, paper: foil(215 + k + s) }, { z: 0.014 }),
        )
      }
      framedPrint(wallG, 0.45, 1.02, 0.2, 0.26, s < 0 ? 'botanical' : 'landscape', 230 + s * 5, 0.012)
      framedPrint(wallG, 0.95, 1.02, 0.2, 0.26, s < 0 ? 'landscape' : 'botanical', 240 + s * 5, 0.012)
      root.add(wallG)
    }

    return group('backdrop', ...root.children)
  }, [])
  return (
    <>
      <primitive object={g} />
      {/* warm pools from the two sconces */}
      <pointLight position={[-0.56, 1.12, -1.1]} intensity={0.35} distance={1.4} decay={2} color="#ffb869" />
      <pointLight position={[0.56, 1.12, -1.1]} intensity={0.35} distance={1.4} decay={2} color="#ffb869" />
    </>
  )
}
