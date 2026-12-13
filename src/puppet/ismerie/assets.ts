import { LinearMipmapLinearFilter, SRGBColorSpace, TextureLoader, type Texture } from 'three'

/** A place where parts join, in pixels of the part's own picture (from its top left). */
export interface Joint {
  x: number
  y: number
  r: number
}
export interface PartInfo {
  w: number
  h: number
  /** Rivet holes, a wrist, an ankle: top to bottom. */
  holes?: Joint[]
  /** For the eyelid strips: where the strip's top left pixel sits on the face picture. */
  at?: [number, number]
  /** On the faces: the row of the picture where the eye line falls (they share one top and one width). */
  eyeY?: number
}

const BASE = '/ismerie/'

/** The textured puppet's pieces: transparent pictures cut from the painted sheets, and where each one joins the next. */
export class IsmerieAssets {
  constructor(
    private readonly manifest: Record<string, PartInfo>,
    private readonly textures: Map<string, Texture>,
  ) {}

  info(name: string): PartInfo {
    const i = this.manifest[name]
    if (!i) throw new Error('no such part: ' + name)
    return i
  }

  tex(name: string): Texture {
    const t = this.textures.get(name)
    if (!t) throw new Error('no such picture: ' + name)
    return t
  }

  dispose() {
    for (const t of this.textures.values()) t.dispose()
    this.textures.clear()
  }
}

/** Fetches the manifest and every picture. Throws a sentence a person can read if they are not there. */
export async function loadIsmerieAssets(): Promise<IsmerieAssets> {
  const res = await fetch(BASE + 'manifest.json').catch(() => null)
  const type = res?.headers.get('content-type') ?? ''
  if (!res || !res.ok || !type.includes('json')) {
    throw new Error('The textured puppet\'s pictures are not installed on this copy of the theatre (public/ismerie). The paper puppet is unaffected.')
  }
  const manifest = (await res.json()) as Record<string, PartInfo>
  const loader = new TextureLoader()
  const textures = new Map<string, Texture>()
  await Promise.all(
    Object.keys(manifest).map(
      (name) =>
        new Promise<void>((resolve, reject) => {
          loader.load(
            BASE + name + '.png',
            (t) => {
              t.name = name
              t.colorSpace = SRGBColorSpace
              t.anisotropy = 8
              t.minFilter = LinearMipmapLinearFilter
              t.generateMipmaps = true
              textures.set(name, t)
              resolve()
            },
            undefined,
            () => reject(new Error('A picture of the textured puppet could not be loaded: ' + name)),
          )
        }),
    ),
  )
  return new IsmerieAssets(manifest, textures)
}
