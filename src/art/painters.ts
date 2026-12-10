import { between, makeRng, pick } from '../paper/rng'
import { css, handLine, makeCanvas, rgba, washFill, type Ctx } from './paint'

/** The theatre palette (from the brief and references R2, R17, R18), tuned for painted paper. */
export const PALETTE = {
  walnut: '#4a2f1f',
  walnutDark: '#2a1a13',
  burgundy: '#6a2a34',
  burgundyDeep: '#4a1b25',
  gold: '#c99a52',
  goldPale: '#e3c07f',
  parchment: '#dccaa6',
  forest: '#2f4d3b',
  forestDeep: '#1f3629',
  olive: '#6b6a4c',
  charcoal: '#2a2b2e',
  aubergine: '#241a2b',
  night: '#12162a',
  cream: '#eadfc6',
} as const

/** Stage floor: long planks that run toward the audience, with staggered joints. */
export function paintFloor(seed = 3, w = 2048, h = 1024) {
  const r = makeRng(seed)
  const { canvas, ctx } = makeCanvas(w, h)
  washFill(ctx, w, h, PALETTE.walnutDark, r, 1)
  const planks = 27
  const pw = w / planks
  const tones = ['#5a3924', '#4c2f1f', '#63402a', '#43281a', '#583623', '#6b4630']
  for (let i = 0; i < planks; i++) {
    let y = -r() * 0.4 * h
    while (y < h) {
      const len = between(r, 0.35, 0.9) * h
      const base = pick(r, tones)
      const x = i * pw
      ctx.fillStyle = css(base, between(r, -0.025, 0.03))
      ctx.fillRect(x + 1.5, Math.max(0, y) + 1.5, pw - 3, Math.min(len, h - y) - 3)
      // grain streaks along the plank
      for (let k = 0; k < 14; k++) {
        ctx.strokeStyle = rgba(r() > 0.5 ? '#000000' : '#d9a066', between(r, 0.03, 0.1))
        ctx.lineWidth = between(r, 0.6, 1.6)
        const gx = x + 4 + r() * (pw - 8)
        const y0 = Math.max(0, y) + r() * len * 0.2
        handLine(ctx, gx, y0, gx + (r() - 0.5) * 6, Math.min(h, y + len) - r() * len * 0.2, r, 2.2)
      }
      // a nail head at each end
      ctx.fillStyle = rgba('#e0b878', 0.35)
      ctx.fillRect(x + pw * 0.3, Math.max(0, y) + 8, 3, 3)
      ctx.fillRect(x + pw * 0.7, Math.min(h, y + len) - 11, 3, 3)
      y += len
    }
  }
  // soft pool of wear in the middle of the stage
  const g = ctx.createRadialGradient(w / 2, h * 0.55, 20, w / 2, h * 0.55, w * 0.5)
  g.addColorStop(0, 'rgba(255,220,170,0.09)')
  g.addColorStop(1, 'rgba(255,220,170,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  return canvas
}

function damaskMotif(ctx: Ctx, cx: number, cy: number, s: number, ink: string) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = ink
  for (const sx of [1, -1]) {
    ctx.beginPath()
    ctx.moveTo(0, -s)
    ctx.bezierCurveTo(sx * s * 0.62, -s * 0.55, sx * s * 0.58, s * 0.12, 0, s)
    ctx.bezierCurveTo(sx * s * 0.2, s * 0.15, sx * s * 0.2, -s * 0.5, 0, -s)
    ctx.fill()
    // curl
    ctx.beginPath()
    ctx.arc(sx * s * 0.5, -s * 0.15, s * 0.16, 0, Math.PI * 1.6)
    ctx.lineWidth = s * 0.07
    ctx.strokeStyle = ink
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, -s * 1.12, s * 0.1, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0, 0, s * 0.11, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** Wallpaper with a half-drop damask repeat. */
export function paintDamask(seed: number, w: number, h: number, base: string, ink: string, cols = 9, rows = 9) {
  const r = makeRng(seed)
  const { canvas, ctx } = makeCanvas(w, h)
  washFill(ctx, w, h, base, r, 1)
  const sx = w / cols
  const sy = h / rows
  for (let j = -1; j <= rows; j++) {
    for (let i = -1; i <= cols; i++) {
      const cx = (i + (j % 2 ? 0.5 : 0)) * sx + sx / 2 + (r() - 0.5) * 1.5
      const cy = j * sy + sy / 2 + (r() - 0.5) * 1.5
      damaskMotif(ctx, cx, cy, Math.min(sx, sy) * 0.4, rgba(ink, 0.28))
    }
  }
  return canvas
}

/** Night sky seen through the window: deep blue to violet, with a few hand-dabbed stars. */
export function paintSky(seed = 5, w = 512, h = 768) {
  const r = makeRng(seed)
  const { canvas, ctx } = makeCanvas(w, h)
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#0f1633')
  g.addColorStop(0.55, '#2a3a6e')
  g.addColorStop(1, '#5a5f9a')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  washFill(ctx, w, h, 'rgba(0,0,0,0)', r, 0.8)
  for (let i = 0; i < 70; i++) {
    const y = r() * h * 0.7
    ctx.fillStyle = rgba('#fff3d0', between(r, 0.4, 0.95))
    const s = between(r, 1.2, 3.2)
    ctx.beginPath()
    ctx.arc(r() * w, y, s, 0, Math.PI * 2)
    ctx.fill()
  }
  return canvas
}

export interface WallSpec {
  /** Painted wall size in scene units; the canvas maps onto it. */
  wallW: number
  wallH: number
  /** Heights (scene units) of the wainscot top, the cornice and where the painted set ends. */
  wainscot: number
  cornice: number
  setTop: number
}

/** A library wall in one painting: green wainscot, damask above, gilt cornice, dark fly space on top. */
export function paintWallSet(seed: number, pxPerM: number, s: WallSpec) {
  const r = makeRng(seed)
  const w = Math.round(s.wallW * pxPerM)
  const h = Math.round(s.wallH * pxPerM)
  const { canvas, ctx } = makeCanvas(w, h)
  const yPx = (y: number) => (1 - y / s.wallH) * h

  // dark fly space
  washFill(ctx, w, h, '#140d16', r, 0.6)

  // damask band
  const dTop = yPx(s.cornice)
  const dBot = yPx(s.wainscot)
  const dam = paintDamask(seed + 1, w, Math.round(dBot - dTop), PALETTE.olive, '#2f3322')
  ctx.drawImage(dam, 0, dTop)

  // wainscot
  const wTop = yPx(s.wainscot)
  const wain = makeCanvas(w, h - Math.round(wTop))
  washFill(wain.ctx, wain.canvas.width, wain.canvas.height, PALETTE.forest, r, 1)
  ctx.drawImage(wain.canvas, 0, wTop)

  // gilt chair rail and picture-rail lines, and a cornice shadow
  ctx.strokeStyle = rgba(PALETTE.gold, 0.9)
  ctx.lineWidth = Math.max(2, pxPerM * 0.008)
  for (const y of [s.wainscot, s.cornice - 0.01]) handLine(ctx, 0, yPx(y), w, yPx(y), r, 0.8)
  const sh = ctx.createLinearGradient(0, yPx(s.setTop), 0, yPx(s.cornice - 0.12))
  sh.addColorStop(0, 'rgba(0,0,0,0.5)')
  sh.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = sh
  ctx.fillRect(0, yPx(s.setTop), w, yPx(s.cornice - 0.12) - yPx(s.setTop))
  return canvas
}

const SPINES = ['#6a2a34', '#2f4d3b', '#8a5a2e', '#2b3a5c', '#a07a35', '#4a2f1f', '#7b3d3a', '#3b5a52', '#5b4a6e', '#c2a878']

/** One shelf row of book spines (left to right), bottoms aligned to the shelf. */
export function paintBookStrip(seed: number, w = 512, h = 96) {
  const r = makeRng(seed)
  const { canvas, ctx } = makeCanvas(w, h)
  ctx.fillStyle = '#150e0c'
  ctx.fillRect(0, 0, w, h)
  let x = 2
  while (x < w - 6) {
    const bw = between(r, 11, 26)
    if (r() < 0.05) {
      x += between(r, 8, 18) // a gap where a book is missing
      continue
    }
    const bh = between(r, 0.7, 1) * h
    const base = pick(r, SPINES)
    ctx.fillStyle = css(base, between(r, -0.04, 0.04))
    ctx.fillRect(x, h - bh, bw, bh)
    // edge shading so each spine reads as a rounded paper-covered book
    const sh = ctx.createLinearGradient(x, 0, x + bw, 0)
    sh.addColorStop(0, 'rgba(0,0,0,0.35)')
    sh.addColorStop(0.3, 'rgba(255,255,255,0.08)')
    sh.addColorStop(1, 'rgba(0,0,0,0.4)')
    ctx.fillStyle = sh
    ctx.fillRect(x, h - bh, bw, bh)
    // gilt bands and a label
    ctx.fillStyle = rgba(PALETTE.gold, 0.8)
    ctx.fillRect(x + 1, h - bh + bh * 0.1, bw - 2, 1.5)
    ctx.fillRect(x + 1, h - bh + bh * 0.88, bw - 2, 1.5)
    if (bw > 14 && r() > 0.3) {
      ctx.fillStyle = rgba(PALETTE.cream, 0.85)
      ctx.fillRect(x + bw * 0.2, h - bh + bh * 0.28, bw * 0.6, bh * 0.22)
      ctx.fillStyle = rgba('#2a1a13', 0.7)
      ctx.fillRect(x + bw * 0.3, h - bh + bh * 0.35, bw * 0.4, 1.4)
    }
    x += bw
  }
  return canvas
}

/** Hand-painted wood grain for panels, frames and furniture. */
export function paintWood(seed: number, base: string, w = 512, h = 512, vertical = true) {
  const r = makeRng(seed)
  const { canvas, ctx } = makeCanvas(w, h)
  washFill(ctx, w, h, base, r, 1.2)
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = rgba(r() > 0.5 ? '#000000' : '#e6b070', between(r, 0.04, 0.12))
    ctx.lineWidth = between(r, 0.6, 2)
    if (vertical) {
      const x = r() * w
      handLine(ctx, x, 0, x + (r() - 0.5) * 20, h, r, 3)
    } else {
      const y = r() * h
      handLine(ctx, 0, y, w, y + (r() - 0.5) * 20, r, 3)
    }
  }
  return canvas
}

/** A small framed-picture placeholder: botanical sprig, moon, or a cameo silhouette. */
export function paintPrint(seed: number, kind: 'botanical' | 'cameo' | 'landscape', w = 256, h = 320) {
  const r = makeRng(seed)
  const { canvas, ctx } = makeCanvas(w, h)
  if (kind === 'botanical') {
    washFill(ctx, w, h, '#e2d6b8', r, 1.2)
    ctx.lineCap = 'round'
    for (let s = 0; s < 3; s++) {
      const x0 = w * (0.25 + s * 0.25)
      ctx.strokeStyle = '#4f6b4a'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.moveTo(x0, h * 0.92)
      ctx.quadraticCurveTo(x0 + (r() - 0.5) * 50, h * 0.55, x0 + (r() - 0.5) * 30, h * 0.22)
      ctx.stroke()
      for (let l = 0; l < 6; l++) {
        const ly = h * (0.3 + l * 0.1)
        const side = l % 2 ? 1 : -1
        ctx.fillStyle = rgba('#5f8059', between(r, 0.7, 1))
        ctx.beginPath()
        ctx.ellipse(x0 + side * 14, ly, 14, 6, side * -0.6, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = pick(r, ['#b9566a', '#c97b86', '#d9a0a6'])
      ctx.beginPath()
      ctx.arc(x0 + (r() - 0.5) * 20, h * 0.2, 13, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e8c27a'
      ctx.beginPath()
      ctx.arc(x0, h * 0.2, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (kind === 'cameo') {
    washFill(ctx, w, h, '#1f3a40', r, 1)
    ctx.fillStyle = '#e6d9bd'
    ctx.beginPath()
    ctx.ellipse(w / 2 + 4, h * 0.38, w * 0.2, h * 0.22, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(w * 0.12, h)
    ctx.quadraticCurveTo(w * 0.16, h * 0.68, w / 2, h * 0.64)
    ctx.quadraticCurveTo(w * 0.84, h * 0.68, w * 0.88, h)
    ctx.fill()
    ctx.fillStyle = '#3a2a22'
    ctx.beginPath()
    ctx.ellipse(w / 2 - 8, h * 0.3, w * 0.22, h * 0.17, 0, Math.PI, Math.PI * 2)
    ctx.fill()
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#d8c79b')
    g.addColorStop(1, '#8aa08a')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#6d8a73'
    ctx.beginPath()
    ctx.moveTo(0, h * 0.7)
    ctx.quadraticCurveTo(w * 0.3, h * 0.45, w * 0.6, h * 0.65)
    ctx.quadraticCurveTo(w * 0.85, h * 0.5, w, h * 0.62)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.fill()
    ctx.fillStyle = '#4b6a53'
    ctx.beginPath()
    ctx.moveTo(0, h * 0.85)
    ctx.quadraticCurveTo(w * 0.5, h * 0.7, w, h * 0.88)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.fill()
  }
  return canvas
}

/** A burgundy rug with a patterned border and centre medallion. */
export function paintRug(seed = 11, w = 1024, h = 512) {
  const r = makeRng(seed)
  const { canvas, ctx } = makeCanvas(w, h)
  washFill(ctx, w, h, PALETTE.burgundyDeep, r, 1)
  const m = 22
  ctx.strokeStyle = rgba(PALETTE.gold, 0.85)
  ctx.lineWidth = 5
  ctx.strokeRect(m, m, w - m * 2, h - m * 2)
  ctx.lineWidth = 2
  ctx.strokeRect(m + 22, m + 22, w - (m + 22) * 2, h - (m + 22) * 2)
  for (let i = 0; i < 28; i++) {
    const x = m + 40 + ((w - (m + 40) * 2) * i) / 27
    for (const y of [m + 11, h - m - 11]) {
      ctx.fillStyle = rgba(PALETTE.goldPale, 0.65)
      ctx.beginPath()
      ctx.arc(x, y, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.save()
  ctx.translate(w / 2, h / 2)
  for (let k = 0; k < 3; k++) {
    ctx.strokeStyle = rgba(k === 1 ? PALETTE.forest : PALETTE.gold, 0.8)
    ctx.fillStyle = rgba(k === 1 ? PALETTE.forest : PALETTE.gold, 0.18)
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(0, 0, 190 - k * 55, 80 - k * 22, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4)
    ctx.fillStyle = rgba(PALETTE.goldPale, 0.6)
    ctx.beginPath()
    ctx.ellipse(120, 0, 22, 8, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
  return canvas
}

/** Buttoned (tufted) upholstery in diamond pattern. */
export function paintTufted(seed: number, base: string, w = 256, h = 256, n = 4) {
  const r = makeRng(seed)
  const { canvas, ctx } = makeCanvas(w, h)
  washFill(ctx, w, h, base, r, 1)
  const sx = w / n
  const sy = h / n
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * sx
      const y = j * sy
      const g = ctx.createRadialGradient(x, y, 1, x, y, sx * 0.7)
      g.addColorStop(0, 'rgba(0,0,0,0.38)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - sx, y - sx, sx * 2, sx * 2)
      ctx.fillStyle = rgba(PALETTE.goldPale, 0.9)
      ctx.beginPath()
      ctx.arc(x, y, 3.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return canvas
}

/** Cardboard/cardstock painted flat with a faint printed-grain feel. */
export function paintCard(seed: number, base: string, w = 256, h = 256) {
  const r = makeRng(seed)
  const { canvas, ctx } = makeCanvas(w, h)
  washFill(ctx, w, h, base, r, 1.1)
  return canvas
}
