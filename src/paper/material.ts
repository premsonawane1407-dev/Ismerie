import {
  Color,
  DoubleSide,
  MeshStandardMaterial,
  Vector2,
  type ColorRepresentation,
  type Side,
  type Texture,
} from 'three'
import { GRAIN_TILE, getGrainTexture, getWashTexture } from './grain'
import { makeRng } from './rng'

export interface PaperSpec {
  color: ColorRepresentation
  /** Colour of the cut edge (the card core). Defaults to a pale cream. */
  core?: ColorRepresentation
  /** Optional painted surface, sRGB. Multiplies `color`. */
  map?: Texture | null
  roughness?: number
  metalness?: number
  /** Bump strength of the paper grain. 0 turns it off. */
  grain?: number
  /** Low-frequency uneven-wash strength, 0..1. */
  wash?: number
  /** Multiplies how finely the grain tiles across the piece. Miniature pieces (the puppet) use a high value so the grain stays fibre-fine. */
  grainScale?: number
  emissive?: ColorRepresentation
  emissiveIntensity?: number
  side?: Side
  flatShading?: boolean
  vertexColors?: boolean
  transparent?: boolean
  opacity?: number
  seed?: number
}

export interface PaperSize {
  w: number
  h: number
}

export const DEFAULT_CORE = '#e8dcc3'

/**
 * What makes one piece's paper differ from another's, kept so that still pieces can be merged into one mesh without changing how
 * they look (see bake.ts): how finely the grain tiles over this piece, and the strength and place of its uneven wash.
 */
export interface PaperBake {
  /** The grain texture's repeat over the piece's own 0..1 UVs, or null when the piece has no grain. */
  repeat: [number, number] | null
  /** Whether the grain also drives roughness. */
  roughness: boolean
  wash: number
  washOffset: [number, number]
}

/**
 * One paper material recipe. Every piece shares the same compiled shader and the same grain texture;
 * only small per-piece values (colour, repeat, wash offset) differ.
 */
export function createPaperMaterial(spec: PaperSpec, size: PaperSize = { w: 1, h: 1 }): MeshStandardMaterial {
  const grainStrength = spec.grain ?? 1
  const m = new MeshStandardMaterial({
    color: new Color(spec.color),
    map: spec.map ?? null,
    roughness: spec.roughness ?? 0.9,
    metalness: spec.metalness ?? 0,
    emissive: new Color(spec.emissive ?? 0x000000),
    emissiveIntensity: spec.emissiveIntensity ?? 1,
    flatShading: spec.flatShading ?? false,
    vertexColors: spec.vertexColors ?? false,
    transparent: spec.transparent ?? false,
    opacity: spec.opacity ?? 1,
  })

  if (spec.side !== undefined) m.side = spec.side

  let repeat: [number, number] | null = null
  let roughMap = false
  if (grainStrength > 0) {
    const grain = getGrainTexture().clone()
    const gs = spec.grainScale ?? 1
    repeat = [Math.max(0.2, size.w / GRAIN_TILE) * gs, Math.max(0.2, size.h / GRAIN_TILE) * gs]
    grain.repeat.set(repeat[0], repeat[1])
    grain.needsUpdate = true
    m.bumpMap = grain
    m.bumpScale = 0.075 * grainStrength
    if (gs <= 1) {
      const rough = grain.clone()
      rough.needsUpdate = true
      m.roughnessMap = rough
      roughMap = true
    }
  }

  const wash = spec.wash ?? 0.12
  const r = makeRng(spec.seed ?? 1)
  const off = new Vector2(r(), r())
  m.userData.paper = true
  m.userData.bake = { repeat, roughness: roughMap, wash, washOffset: [off.x, off.y] } satisfies PaperBake
  m.customProgramCacheKey = () => 'paper-wash-v1'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWashMap = { value: getWashTexture() }
    shader.uniforms.uWash = { value: wash }
    shader.uniforms.uWashOff = { value: off }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPaperPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaperPos = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vPaperPos;\nuniform sampler2D uWashMap;\nuniform float uWash;\nuniform vec2 uWashOff;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float paperWash = texture2D( uWashMap, vPaperPos.xy * 1.3 + uWashOff ).r;
         diffuseColor.rgb *= 1.0 + ( paperWash - 0.5 ) * uWash * 2.0;`,
      )
  }
  return m
}

/** Cut-edge material: the pale core of the card, with the same grain. */
export function createEdgeMaterial(spec: PaperSpec, size: PaperSize): MeshStandardMaterial {
  return createPaperMaterial(
    {
      color: spec.core ?? DEFAULT_CORE,
      roughness: 0.95,
      grain: spec.grain ?? 1,
      grainScale: spec.grainScale,
      wash: 0.05,
      seed: (spec.seed ?? 1) + 101,
      ...(spec.side === DoubleSide ? { side: DoubleSide } : {}),
    },
    size,
  )
}
