import { Canvas } from '@react-three/fiber'
import { Suspense, useState, type ReactNode } from 'react'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { QUALITY, useQuality } from '../state/quality'
import { FIT } from '../theatre/stageConfig'

/**
 * The single WebGL canvas. Handles renderer settings, quality-tier pixel ratio, and context loss.
 * Frames are rendered continuously for now (parallax, curtain sway); the demand-loop can come later.
 */
export function TheatreCanvas({ children }: { children: ReactNode }) {
  const tier = useQuality((s) => s.tier)
  const [lost, setLost] = useState(false)
  return (
    <>
      <Canvas
        shadows="percentage"
        dpr={[1, QUALITY[tier].dprMax]}
        camera={{ fov: FIT.fov, near: 1, far: 12, position: [0, 1.3, 6] }}
        gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = ACESFilmicToneMapping
          gl.toneMappingExposure = 1
          gl.outputColorSpace = SRGBColorSpace
          const el = gl.domElement
          el.addEventListener('webglcontextlost', (e) => {
            e.preventDefault()
            setLost(true)
          })
          el.addEventListener('webglcontextrestored', () => setLost(false))
        }}
        aria-label="A miniature paper theatre set in an antique library"
        role="img"
      >
        <color attach="background" args={['#0b0709']} />
        <Suspense fallback={null}>{children}</Suspense>
      </Canvas>
      {lost && <div className="paper-note">The curtain stuck for a moment. Restoring the stage…</div>}
    </>
  )
}
