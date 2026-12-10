import { Environment, Lightformer } from '@react-three/drei'
import { useMemo } from 'react'
import { Object3D } from 'three'
import { QUALITY, useQuality } from '../state/quality'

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

  return (
    <>
      <primitive object={keyTarget} />
      <primitive object={rimTarget} />

      {/* deep aubergine fill so shadows stay coloured, never grey */}
      <hemisphereLight args={['#8a76b4', '#2c1c26', 0.85]} />

      {/* warm key: casts the soft shadows between paper layers */}
      <spotLight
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
      <spotLight position={[1.7, 2.6, -1.6]} target={rimTarget} angle={0.5} penumbra={0.9} intensity={1.1} decay={0} color="#9fb0ff" />
      <spotLight position={[-1.7, 2.4, -1.4]} target={rimTarget} angle={0.5} penumbra={0.9} intensity={0.8} decay={0} color="#c9a0ff" />

      {/* gentle unshadowed warm fill from the house, so the lower set never drops to black */}
      <directionalLight position={[0.4, 1.4, 5]} intensity={0.55} color="#ffd2a0" />

      {/* practicals */}
      <pointLight position={[0, 1.0, -1.05]} intensity={0.9} distance={2.2} decay={2} color="#8fa6ff" />
      <pointLight position={[-0.7, 0.22, 0.42]} intensity={1.0} distance={3.0} decay={2} color="#ffb869" />
      <pointLight position={[0.7, 0.22, 0.42]} intensity={1.0} distance={3.0} decay={2} color="#ffb869" />

      {/* small environment made of light panels, only for the gilt-foil highlights */}
      <Environment resolution={128} frames={1} environmentIntensity={0.35}>
        <color attach="background" args={['#1a1220']} />
        <Lightformer form="rect" intensity={4} color="#ffd9a0" position={[-3, 3, 4]} scale={[4, 3, 1]} />
        <Lightformer form="rect" intensity={2} color="#a0a8ff" position={[3, 2, 2]} scale={[2, 4, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#ffffff" position={[0, 5, 0]} scale={[6, 1, 1]} rotation-x={Math.PI / 2} />
      </Environment>
    </>
  )
}
