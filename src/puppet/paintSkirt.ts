import { makeCanvas } from '../art/paint'

/**
 * One pleat of the skirt: a lit left edge where the fold catches the light, a flat body and a darker right
 * edge where the next pleat overlaps it, a touch darker toward the hem.
 */
export function paintPleat(): HTMLCanvasElement {
  const W = 128
  const H = 128
  const { canvas, ctx } = makeCanvas(W, H)
  const g = ctx.createLinearGradient(0, 0, W, 0)
  g.addColorStop(0, '#4c8a6a')
  g.addColorStop(0.05, '#3b7357')
  g.addColorStop(0.45, '#2f5f47')
  g.addColorStop(0.9, '#27513c')
  g.addColorStop(1, '#1f4232')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  const v = ctx.createLinearGradient(0, 0, 0, H)
  v.addColorStop(0, 'rgba(255,255,255,0.05)')
  v.addColorStop(1, 'rgba(0,0,0,0.16)')
  ctx.fillStyle = v
  ctx.fillRect(0, 0, W, H)
  return canvas
}
