import { makeCanvas, rgba, washFill } from '../art/paint'
import { makeRng } from '../paper/rng'
import { COL, EYE } from './spec'

export interface PlateBounds {
  minX: number
  maxY: number
  w: number
  h: number
}

/**
 * The face plate: matte peach gouache with soft edge shading, rosy cheeks, a warm wash above each eye and a
 * touch of light on the forehead. Features (eyes, brows, nose, lips) are separate cut pieces on top.
 */
export function paintFacePlate(b: PlateBounds, pxPerM = 5200): HTMLCanvasElement {
  const W = Math.round(b.w * pxPerM)
  const H = Math.round(b.h * pxPerM)
  const { canvas, ctx } = makeCanvas(W, H)
  const r = makeRng(404)
  const X = (x: number) => (x - b.minX) * pxPerM
  const Y = (y: number) => (b.maxY - y) * pxPerM
  const R = (m: number) => m * pxPerM

  washFill(ctx, W, H, COL.skin, r, 0.45)

  const soft = (x: number, y: number, rad: number, color: string, a: number) => {
    const g = ctx.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), R(rad))
    g.addColorStop(0, rgba(color, a))
    g.addColorStop(1, rgba(color, 0))
    ctx.fillStyle = g
    ctx.fillRect(X(x) - R(rad), Y(y) - R(rad), R(rad) * 2, R(rad) * 2)
  }

  // gentle shading toward the outline, so the plate has a rounded, hand-painted look
  const edge = ctx.createRadialGradient(X(0), Y(0.006), R(0.052), X(0), Y(0.006), R(0.124))
  edge.addColorStop(0, rgba('#b9704f', 0))
  edge.addColorStop(1, rgba('#b9704f', 0.18))
  ctx.fillStyle = edge
  ctx.fillRect(0, 0, W, H)

  for (const s of [-1, 1]) {
    soft(s * 0.054, -0.024, 0.03, '#e98d86', 0.52) // cheek blush
    soft(s * EYE.x, 0.016, 0.03, '#d9a08f', 0.26) // eyeshadow wash above the eye
    soft(s * 0.022, -0.03, 0.013, '#d49a86', 0.16) // beside the nose
  }
  soft(0, 0.065, 0.06, '#fff3e3', 0.22) // forehead light
  soft(0, -0.082, 0.036, '#c58a72', 0.15) // under the lip and chin
  return canvas
}

/** A deep brown iris with a dark rim, warm amber near the pupil, a large black pupil and two catchlights. */
export function paintIris(size = 192): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size, size)
  const r = makeRng(77)
  const c = size / 2
  ctx.fillStyle = '#1d110c'
  ctx.fillRect(0, 0, size, size)
  const g = ctx.createRadialGradient(c, c, size * 0.1, c, c, c)
  g.addColorStop(0, '#a8663a')
  g.addColorStop(0.4, '#7a4429')
  g.addColorStop(0.8, '#4a2819')
  g.addColorStop(1, '#1d110c')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(c, c, c, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineWidth = 1.4
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2
    const r0 = size * (0.18 + r() * 0.08)
    const r1 = size * (0.34 + r() * 0.14)
    ctx.strokeStyle = r() > 0.5 ? 'rgba(230,170,110,0.24)' : 'rgba(20,10,6,0.32)'
    ctx.beginPath()
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0)
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1)
    ctx.stroke()
  }
  ctx.fillStyle = '#0c0807'
  ctx.beginPath()
  ctx.arc(c, c, size * 0.23, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,248,232,0.96)'
  ctx.beginPath()
  ctx.arc(c - size * 0.13, c - size * 0.14, size * 0.085, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,248,232,0.62)'
  ctx.beginPath()
  ctx.arc(c + size * 0.12, c + size * 0.13, size * 0.036, 0, Math.PI * 2)
  ctx.fill()
  return canvas
}
