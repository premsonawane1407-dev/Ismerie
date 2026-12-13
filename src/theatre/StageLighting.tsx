import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Light, Object3D, SpotLight } from 'three'
import { QUALITY, useQuality } from '../state/quality'
import { studioAmount, studioFocus } from '../engine/studio'
import { useStage } from '../state/stage'

const ENV = 0.35

/** A light that a performance can dim: its level as lit for play, and whether the key spot's own control applies to it. */
function useDimmed(base: number, isKey = false) {
  const ref = useRef<Light>(null)
  return { ref, base, isKey }
}

/**
 * Warm tungsten key from the front-left, a deep aubergine fill, cool side rims and small practicals,
 * following the mood image (R1). Everything is judged by this rig, so it is set up first.
 */
export function StageLighting() {
  const tier = useQuality((s) => s.tier)
  const q = QUALITY[tier]
  const keyTarget = useMemo(() => {
    const o = new Object3D()
    o.position.set(0, 0.85, -0.5)
    return o
  }, [])
  const rimTarget = useMemo(() => {
    const o = new Object3D()
    o.position.set(0, 1.0, -0.3)
    return o
  }, [])
  // every light a cue can dim: the fill, the key spot, the rims, the house fill and the practicals
  const lights = [useDimmed(0.85), useDimmed(4.4, true), useDimmed(1.1), useDimmed(0.8), useDimmed(0.55), useDimmed(0.9), useDimmed(1.0), useDimmed(1.0)]
  const last = useRef({ house: 1, spot: 1, studio: 0, x: 0, y: 0 })
  useFrame(({ scene }) => {
    const { house, spot } = useStage.getState()
    const s = studioAmount()
    const f = studioFocus()
    // the studio mood: the room dims, the key light narrows and softens and rests on her (the cues still set the level underneath)
    if (house === last.current.house && spot === last.current.spot && Math.abs(s - last.current.studio) < 0.001 && (s === 0 || (Math.abs(f.x - last.current.x) < 0.002 && Math.abs(f.y - last.current.y) < 0.002))) return
    last.current = { house, spot, studio: s, x: f.x, y: f.y }
    for (const l of lights) if (l.ref.current) l.ref.current.intensity = l.base * (l.isKey ? spot * (1 + 0.3 * s) : house * (1 - 0.8 * s))
    scene.environmentIntensity = ENV * house * (1 - 0.7 * s)
    const key = lights[1].ref.current as SpotLight | null
    if (key) {
      key.angle = 0.34 - 0.13 * s
      key.penumbra = 0.65 + 0.32 * s
    }
    keyTarget.position.set(f.x * s, 0.85 + (f.y - 0.85) * s, -0.5 + 0.2 * s)
  })

  return (
    <>
      <primitive object={keyTarget} />
      <primitive object={rimTarget} />

      {/* deep aubergine fill so shadows stay coloured, never grey */}
      <hemisphereLight ref={lights[0].ref} args={['#8a76b4', '#2c1c26', 0.85]} />

      {/* warm key: casts the soft shadows between paper layers */}
      <spotLight
        ref={lights[1].ref}
        castShadow
        position={[-1.7, 3.4, 4.6]}
        target={keyTarget}
        angle={0.34}
        penumbra={0.65}
        intensity={4.4}
        decay={0}
        color="#ffcb92"
        shadow-mapSize={[q.shadowMap, q.shadowMap]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.004}
        shadow-radius={4}
        shadow-camera-near={3}
        shadow-camera-far={11}
      />

      {/* cool rims from behind, so strings and paper edges catch a thin line of light */}
      <spotLight ref={lights[2].ref} position={[1.7, 2.6, -1.6]} target={rimTarget} angle={0.5} penumbra={0.9} intensity={1.1} decay={0} color="#9fb0ff" />
      <spotLight ref={lights[3].ref} position={[-1.7, 2.4, -1.4]} target={rimTarget} angle={0.5} penumbra={0.9} intensity={0.8} decay={0} color="#c9a0ff" />

      {/* gentle unshadowed warm fill from the house, so the lower set never drops to black */}
      <directionalLight ref={lights[4].ref} position={[0.4, 1.4, 5]} intensity={0.55} color="#ffd2a0" />

      {/* practicals */}
      <pointLight ref={lights[5].ref} position={[0, 1.0, -1.05]} intensity={0.9} distance={2.2} decay={2} color="#8fa6ff" />
      <pointLight ref={lights[6].ref} position={[-0.7, 0.22, 0.42]} intensity={1.0} distance={3.0} decay={2} color="#ffb869" />
      <pointLight ref={lights[7].ref} position={[0.7, 0.22, 0.42]} intensity={1.0} distance={3.0} decay={2} color="#ffb869" />

      {/* small environment made of light panels, only for the gilt-foil highlights */}
      <Environment resolution={128} frames={1} environmentIntensity={ENV}>
        <color attach="background" args={['#1a1220']} />
        <Lightformer form="rect" intensity={4} color="#ffd9a0" position={[-3, 3, 4]} scale={[4, 3, 1]} />
        <Lightformer form="rect" intensity={2} color="#a0a8ff" position={[3, 2, 2]} scale={[2, 4, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#ffffff" position={[0, 5, 0]} scale={[6, 1, 1]} rotation-x={Math.PI / 2} />
      </Environment>
    </>
  )
}
