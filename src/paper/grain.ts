import { CanvasTexture, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping } from 'three'
import { makeRng, type Rng } from './rng'

/**
 * Shared, tileable paper maps. They are generated once, so every paper piece reuses the same GPU texture.
 *  grain: R = fibre height (drives the bump), G = roughness variation
 *  wash : R = very low-frequency tone, so large flat areas show faint uneven painting
 */

/**
 * Tileable gradient (Perlin-style) noise, returned in 0..1. Plain value noise shows its lattice as a visible
 * mosaic once it drives a bump map, so every octave here uses random gradients instead.
 */
function tileNoise(size: number, cells: number, rnd: Rng): Float32Array {
  const gx = new Float32Array(cells * cells)
  const gy = new Float32Array(cells * cells)
  for (let i = 0; i < gx.length; i++) {
    const a = rnd() * Math.PI * 2
    gx[i] = Math.cos(a)
    gy[i] = Math.sin(a)
  }
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
  const out = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells
    const y0 = Math.floor(fy)
    const ty = fy - y0
    const sy = fade(ty)
    const r0 = (y0 % cells) * cells
    const r1 = ((y0 + 1) % cells) * cells
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells
      const x0 = Math.floor(fx)
      const tx = fx - x0
      const sx = fade(tx)
      const c0 = x0 % cells
      const c1 = (x0 + 1) % cells
      const n00 = gx[r0 + c0] * tx + gy[r0 + c0] * ty
      const n10 = gx[r0 + c1] * (tx - 1) + gy[r0 + c1] * ty
      const n01 = gx[r1 + c0] * tx + gy[r1 + c0] * (ty - 1)
      const n11 = gx[r1 + c1] * (tx - 1) + gy[r1 + c1] * (ty - 1)
      const a = n00 * (1 - sx) + n10 * sx
      const b = n01 * (1 - sx) + n11 * sx
      const v = a * (1 - sy) + b * sy // about -0.7..0.7
      out[y * size + x] = Math.min(1, Math.max(0, 0.5 + v * 0.85))
    }
  }
  return out
}

function configure(t: CanvasTexture): CanvasTexture {
  t.wrapS = RepeatWrapping
  t.wrapT = RepeatWrapping
  t.colorSpace = NoColorSpace
  t.anisotropy = 8
  t.minFilter = LinearMipmapLinearFilter
  t.userData.shared = true
  t.needsUpdate = true
  return t
}

let grainTex: CanvasTexture | null = null
let washTex: CanvasTexture | null = null

export const GRAIN_TILE = 0.32 // metres of stage covered by one grain tile

export function getGrainTexture(): CanvasTexture {
  if (grainTex) return grainTex
  const size = 256
  const rnd = makeRng(7)
  const n1 = tileNoise(size, 24, rnd)
  const n2 = tileNoise(size, 48, rnd)
  const n3 = tileNoise(size, 96, rnd)
  const n4 = tileNoise(size, 20, rnd)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)
  for (let i = 0; i < size * size; i++) {
    const h = n1[i] * 0.35 + n2[i] * 0.35 + n3[i] * 0.3
    img.data[i * 4] = Math.round(h * 255)
    img.data[i * 4 + 1] = Math.round((0.55 + (n4[i] - 0.5) * 0.9) * 255)
    img.data[i * 4 + 2] = 128
    img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)

  // paper fibres: short wrapped strokes, light and dark
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.16)'
    ctx.lineWidth = 1
    for (let i = 0; i < 520; i++) {
      const x = rnd() * size
      const y = rnd() * size
      const a = rnd() * Math.PI
      const l = 5 + rnd() * 20
      const dx = Math.cos(a) * l
      const dy = Math.sin(a) * l
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          ctx.beginPath()
          ctx.moveTo(x + ox, y + oy)
          ctx.lineTo(x + ox + dx, y + oy + dy)
          ctx.stroke()
        }
      }
    }
  }
  grainTex = configure(new CanvasTexture(canvas))
  return grainTex
}

export function getWashTexture(): CanvasTexture {
  if (washTex) return washTex
  const size = 128
  const rnd = makeRng(19)
  const a = tileNoise(size, 3, rnd)
  const b = tileNoise(size, 7, rnd)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)
  for (let i = 0; i < size * size; i++) {
    const v = Math.round((a[i] * 0.65 + b[i] * 0.35) * 255)
    img.data[i * 4] = v
    img.data[i * 4 + 1] = v
    img.data[i * 4 + 2] = v
    img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  washTex = configure(new CanvasTexture(canvas))
  return washTex
}
