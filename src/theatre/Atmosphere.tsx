import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useEffect, useMemo, useRef } from 'react'
import { ACESFilmicToneMapping, BufferAttribute, BufferGeometry, NoToneMapping, Points } from 'three'
import { reducedMotion } from '../engine/motion'
import { makeRng } from '../paper/rng'
import { QUALITY, useQuality } from '../state/quality'

/** Dust motes drifting in the key light. They move in 24 Hz steps, like everything handmade here. */
function Motes({ count }: { count: number }) {
  const ref = useRef<Points>(null)
  const last = useRef(0)
  const { geometry, seeds } = useMemo(() => {
    const r = makeRng(77)
    const pos = new Float32Array(count * 3)
    const seeds = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * 2.1
      pos[i * 3 + 1] = 0.15 + r() * 1.75
      pos[i * 3 + 2] = -1.15 + r() * 1.3
      seeds[i * 2] = r() * 6.28
      seeds[i * 2 + 1] = 0.02 + r() * 0.05
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    return { geometry: g, seeds }
  }, [count])
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (t - last.current < 1 / 24 || !ref.current || reducedMotion()) return
    last.current = t
    const p = geometry.getAttribute('position') as BufferAttribute
    for (let i = 0; i < count; i++) {
      const s = seeds[i * 2]
      const sp = seeds[i * 2 + 1]
      p.setY(i, 0.15 + ((p.getY(i) - 0.15 + sp * 0.04 + 1.75) % 1.75))
      p.setX(i, p.getX(i) + Math.sin(t * 0.3 + s) * 0.0008)
    }
    p.needsUpdate = true
  })

  return (
    <points ref={ref} geometry={geometry} frustumCulled={false}>
      <pointsMaterial color="#ffe2b0" size={0.011} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
    </points>
  )
}

/** Vignette and a restrained bloom on backlit paper and footlights only. Off on the low tier. */
export function Atmosphere() {
  const tier = useQuality((s) => s.tier)
  const q = QUALITY[tier]
  const gl = useThree((s) => s.gl)

  // With post-processing the tone-mapping effect does the work; without it the renderer does.
  useEffect(() => {
    gl.toneMapping = q.postFx ? NoToneMapping : ACESFilmicToneMapping
  }, [gl, q.postFx])

  return (
    <>
      <Motes count={q.motes} />
      {q.postFx && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.2} intensity={0.45} />
          <Vignette offset={0.28} darkness={0.75} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  )
}
