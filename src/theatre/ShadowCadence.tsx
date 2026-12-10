import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { onPaperStep } from '../engine/paperClock'
import { useQuality } from '../state/quality'

/**
 * Redraws the key light's shadow map only when the paper has stepped, not on every screen frame. Everything that moves in the
 * theatre moves in paper steps (the puppet, the books), so between steps nothing that casts a shadow has changed, and the shadow
 * pass (about half the cost of a frame) can be skipped. On the Smooth cadence the paper steps every frame, so nothing is lost.
 */
export function ShadowCadence() {
  const gl = useThree((s) => s.gl)
  const tier = useQuality((s) => s.tier)

  useEffect(() => {
    const map = gl.shadowMap
    map.autoUpdate = false
    map.needsUpdate = true
    const redraw = () => {
      map.needsUpdate = true
    }
    const off = onPaperStep(redraw)
    // a new shadow map after a quality change or a lost graphics context has to be drawn once
    gl.domElement.addEventListener('webglcontextrestored', redraw)
    return () => {
      off()
      gl.domElement.removeEventListener('webglcontextrestored', redraw)
      map.autoUpdate = true
    }
  }, [gl, tier])

  return null
}
