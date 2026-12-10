import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import { getMarionette } from '../rig/instance'
import { usePuppet } from '../state/puppet'
import { activeGrips } from './gripState'
import { dragTo, gripsNow, pick, REACH, toScreen, type DragStart, type Grip, type GripId } from './grips'

interface Drag {
  id: GripId
  /** The depth of the plane the hand moves in: the grip's own, parallel to the stage front. */
  z: number
  start: DragStart
}

/**
 * Takes hold of the bar, its knobs, the head paddle and the string rings with a mouse, a pen or fingers (Pointer
 * Events, so one code path serves all three, and several fingers can hold several grips at once). Nothing here
 * depends on hovering: the cursor change is only a courtesy for a mouse.
 */
export function PuppeteerInput() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    const el = gl.domElement
    const m = getMarionette()
    const drags = new Map<number, Drag>()
    const grips: Grip[] = []
    const ray = new Raycaster()
    const ndc = new Vector2()
    const plane = new Plane(new Vector3(0, 0, 1), 0)
    const hit = new Vector3()
    const screen = new Vector3()
    const priorTouchAction = el.style.touchAction
    el.style.touchAction = 'none'

    const live = () => {
      const s = usePuppet.getState()
      return s.mode === 'strings' && s.showRig
    }

    /** Where the pointer's ray meets the vertical plane at depth `z`, or null if it never does. */
    function onPlane(e: PointerEvent, z: number): Vector3 | null {
      const r = el.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      plane.constant = -z
      return ray.ray.intersectPlane(plane, hit)
    }

    function grabAt(e: PointerEvent): GripId | null {
      const r = el.getBoundingClientRect()
      gripsNow(m.bar, grips)
      return pick(grips, camera, r.width, r.height, e.clientX - r.left, e.clientY - r.top, REACH[e.pointerType] ?? REACH.mouse)
    }

    function onDown(e: PointerEvent) {
      if (!live() || (e.pointerType === 'mouse' && e.button !== 0)) return
      const id = grabAt(e)
      if (!id || activeGrips.has(id)) return
      const z = grips.find((g) => g.id === id)!.a.z
      const p0 = onPlane(e, z)
      if (!p0) return
      try {
        // keep the drag even if the pointer leaves the canvas (not every pointer can be captured)
        el.setPointerCapture(e.pointerId)
      } catch {
        /* the drag still works while the pointer is over the stage */
      }
      drags.set(e.pointerId, { id, z, start: { id, control: { ...usePuppet.getState().control }, p0: p0.clone() } })
      activeGrips.add(id)
      usePuppet.getState().grab(1)
      el.style.cursor = 'grabbing'
      e.preventDefault()
    }

    function onMove(e: PointerEvent) {
      const d = drags.get(e.pointerId)
      if (d) {
        const p = onPlane(e, d.z)
        if (!p) return
        // the knobs turn the bar about where it visibly is, which can lag where it is being taken to
        const patch = dragTo(d.start, p, m.bar.value)
        usePuppet.setState((s) => ({ control: { ...s.control, ...patch } }))
        e.preventDefault()
      } else if (e.pointerType === 'mouse' && drags.size === 0) {
        el.style.cursor = live() && grabAt(e) ? 'grab' : ''
      }
    }

    function release(e: PointerEvent) {
      const d = drags.get(e.pointerId)
      if (!d) return
      drags.delete(e.pointerId)
      activeGrips.delete(d.id)
      usePuppet.getState().grab(-1)
      try {
        if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      } catch {
        /* already released */
      }
      el.style.cursor = ''
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', release)
    el.addEventListener('pointercancel', release)
    el.addEventListener('lostpointercapture', release)

    // for tests in development: where each grip is on the screen, in CSS pixels from the canvas corner, and the control pose
    if (import.meta.env.DEV) {
      ;(window as unknown as { __control: () => unknown }).__control = () => usePuppet.getState().control
      ;(window as unknown as { __puppet: typeof usePuppet }).__puppet = usePuppet
      ;(window as unknown as { __bar: () => unknown }).__bar = () => ({ ...m.bar.value })
      ;(window as unknown as { __grips: () => { id: GripId; x: number; y: number }[] }).__grips = () => {
        const r = el.getBoundingClientRect()
        gripsNow(m.bar, grips)
        return grips.map((g) => {
          // a line's grip is shown at its middle
          const p = g.b ? g.a.clone().add(g.b).multiplyScalar(0.5) : g.a
          toScreen(camera, p, r.width, r.height, screen)
          return { id: g.id, x: r.left + screen.x, y: r.top + screen.y }
        })
      }
    }

    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', release)
      el.removeEventListener('pointercancel', release)
      el.removeEventListener('lostpointercapture', release)
      for (const d of drags.values()) {
        activeGrips.delete(d.id)
        usePuppet.getState().grab(-1)
      }
      drags.clear()
      el.style.touchAction = priorTouchAction
      el.style.cursor = ''
    }
  }, [camera, gl])

  return null
}
