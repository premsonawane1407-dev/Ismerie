import type { CanvasTexture } from 'three'
import { toTexture } from './paint'

const cache = new Map<string, CanvasTexture>()

/**
 * Painted textures are drawn once and shared by key. They are marked shared, so unmounting a scene
 * part does not free them; the set re-uses them when it mounts again.
 */
export function cached(key: string, make: () => HTMLCanvasElement, repeat?: [number, number]): CanvasTexture {
  let t = cache.get(key)
  if (!t) {
    t = toTexture(make(), repeat)
    t.userData.shared = true
    cache.set(key, t)
  }
  return t
}
