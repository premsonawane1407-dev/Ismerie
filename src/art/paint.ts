import { CanvasTexture, Color, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import { between, type Rng } from '../paper/rng'

/**
 * Procedural "painted paper" surfaces. These are PLACEHOLDER ART, drawn in code with hand-like variation.
 * Each painter returns a canvas so it can later be replaced by authored art behind the same call.
 */

export type Ctx = CanvasRenderingContext2D

export function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  return { canvas, ctx }
}

export function toTexture(canvas: HTMLCanvasElement, repeat?: [number, number]): CanvasTexture {
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  t.minFilter = LinearMipmapLinearFilter
  if (repeat) {
    t.wrapS = t.wrapT = 1000 // RepeatWrapping
    t.repeat.set(repeat[0], repeat[1])
  }
  t.needsUpdate = true
  return t
}

const tmp = new Color()
export const css = (hex: string, lightness = 0, saturation = 0): string => {
  tmp.set(hex)
  if (lightness || saturation) {
    const hsl = { h: 0, s: 0, l: 0 }
    tmp.getHSL(hsl)
    tmp.setHSL(hsl.h, Math.min(1, Math.max(0, hsl.s + saturation)), Math.min(1, Math.max(0, hsl.l + lightness)))
  }
  return '#' + tmp.getHexString()
}

export function rgba(hex: string, a: number): string {
  tmp.set(hex)
  return `rgba(${Math.round(tmp.r * 255)},${Math.round(tmp.g * 255)},${Math.round(tmp.b * 255)},${a})`
}

/**
 * Gouache-like fill: a flat base, soft uneven washes, faint brush strokes and fine speckle.
 * `strength` scales how visible the unevenness is.
 */
export function washFill(ctx: Ctx, w: number, h: number, base: string, r: Rng, strength = 1) {
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  const blobs = Math.round((w * h) / 90000) + 8
  for (let i = 0; i < blobs; i++) {
    const x = r() * w
    const y = r() * h
    const rad = between(r, 0.08, 0.35) * Math.max(w, h)
    const light = r() > 0.5
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
    g.addColorStop(0, rgba(light ? '#ffffff' : '#000000', 0.07 * strength))
    g.addColorStop(1, rgba(light ? '#ffffff' : '#000000', 0))
    ctx.fillStyle = g
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  const strokes = Math.round((w * h) / 12000)
  ctx.lineCap = 'round'
  for (let i = 0; i < strokes; i++) {
    const x = r() * w
    const y = r() * h
    const len = between(r, 0.04, 0.22) * Math.max(w, h)
    const ang = (r() - 0.5) * 0.35
    ctx.strokeStyle = rgba(r() > 0.5 ? '#ffffff' : '#000000', between(r, 0.012, 0.035) * strength)
    ctx.lineWidth = between(r, 2, 7) * (Math.max(w, h) / 1024)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len)
    ctx.stroke()
  }
  const dots = Math.round((w * h) / 900)
  for (let i = 0; i < dots; i++) {
    ctx.fillStyle = rgba(r() > 0.5 ? '#ffffff' : '#000000', between(r, 0.03, 0.09) * strength)
    const s = between(r, 0.6, 1.8) * (Math.max(w, h) / 1024)
    ctx.fillRect(r() * w, r() * h, s, s)
  }
}

/** Wobbly hand-drawn line between two points. */
export function handLine(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, r: Rng, wob = 1.2) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 24))
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  for (let i = 1; i <= n; i++) {
    const t = i / n
    ctx.lineTo(x0 + (x1 - x0) * t + (r() - 0.5) * wob, y0 + (y1 - y0) * t + (r() - 0.5) * wob)
  }
  ctx.stroke()
}
