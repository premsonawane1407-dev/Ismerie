import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import { gripsNow, pick, REACH, type Grip } from '../interaction/grips'
import { getMarionette } from '../rig/instance'
import { usePuppet } from '../state/puppet'
import { readHands } from './hands'
import { getProps } from './instance'
import { PROP_Z } from './layout'
import type { Item } from './system'

/**
 * Picks a book up with the mouse or a finger, carries it, and lets it drop (or throws it). The bar's own handles are small and
 * come first: a press that would take one of them is left to them.
 */
export function PropInput() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    const el = gl.domElement
    const m = getMarionette()
    const ray = new Raycaster()
    const ndc = new Vector2()
    const plane = new Plane(new Vector3(0, 0, 1), -PROP_Z)
    const hit = new Vector3()
    const grips: Grip[] = []
    const drags = new Map<number, Item>()

    function onPlane(e: PointerEvent) {
      const r = el.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      return ray.ray.intersectPlane(plane, hit)
    }

    /** Would this press take one of the bar's handles? */
    function wouldTakeHandle(e: PointerEvent) {
      const s = usePuppet.getState()
      if (s.mode !== 'strings' || !s.showRig) return false
      const r = el.getBoundingClientRect()
      gripsNow(m.bar, grips)
      return !!pick(grips, camera, r.width, r.height, e.clientX - r.left, e.clientY - r.top, REACH[e.pointerType] ?? REACH.mouse)
    }

    /** A finger is bigger than a cursor, so it finds a thin book from further away. */
    const margin = (e: PointerEvent) => (e.pointerType === 'touch' ? 0.03 : 0.012)

    function onDown(e: PointerEvent) {
      const sys = getProps()
      if (!sys || (e.pointerType === 'mouse' && e.button !== 0) || wouldTakeHandle(e)) return
      const p = onPlane(e)
      if (!p) return
      const it = sys.pick(p.x, p.y, margin(e))
      if (!it) return
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* the drag still works while the pointer is over the stage */
      }
      drags.set(e.pointerId, it)
      sys.beginDrag(it, p.x, p.y, readHands(), e.timeStamp)
      el.style.cursor = 'grabbing'
      e.preventDefault()
    }

    function onMove(e: PointerEvent) {
      const sys = getProps()
      const it = drags.get(e.pointerId)
      if (it && sys) {
        const p = onPlane(e)
        if (p) sys.dragTo(it, p.x, p.y, e.timeStamp)
        e.preventDefault()
      } else if (sys && e.pointerType === 'mouse' && drags.size === 0 && !wouldTakeHandle(e)) {
        const p = onPlane(e)
        el.style.cursor = p && sys.pick(p.x, p.y) ? 'grab' : ''
      }
    }

    function release(e: PointerEvent) {
      const it = drags.get(e.pointerId)
      if (!it) return
      drags.delete(e.pointerId)
      getProps()?.endDrag(it, e.timeStamp)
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
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', release)
      el.removeEventListener('pointercancel', release)
      el.removeEventListener('lostpointercapture', release)
      for (const [, it] of drags) getProps()?.endDrag(it, performance.now())
      drags.clear()
    }
  }, [camera, gl])

  return null
}

