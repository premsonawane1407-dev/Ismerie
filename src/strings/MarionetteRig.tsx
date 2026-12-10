import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { disposeObject } from '../engine/disposal'
import { simSlices } from '../engine/simSlices'
import { clipRate } from '../performance/instance'
import { activeGrips } from '../interaction/gripState'
import { KNOB_OUT, PULL_GRIPS, ringLocal, type GripId } from '../interaction/grips'
import { BAR, STRINGS, type PullKey } from '../rig/bar'
import { ClipPlayer } from '../animation/player'
import { addTremor, CONTROL_KEYS, CONTROL_RANGE, type ControlPose } from '../rig/control'
import { getMarionette } from '../rig/instance'
import { usePuppet } from '../state/puppet'
import { PUPPET_ORIGIN } from '../theatre/stageConfig'
import { stringEnds } from './stringEnds'

const GROUP_POS = PUPPET_ORIGIN as unknown as [number, number, number]
/** The handle that rises from the back of the cross bar, up into the dark above the stage. */
const HANDLE_H = 1.1
/** The bar follows a hand holding it closely; left to itself it follows the control pose loosely. */
const OMEGA_FREE = 9
const OMEGA_HELD = 22

/**
 * How thick each thread is meant to look, in screen pixels. A thread under a pixel cannot be drawn as a thinner
 * line, so it is drawn a pixel wide and faded to the right strength. The strings in front of the puppet (to the
 * knees) are the faintest, so they do not strike across the skirt.
 */
const STRING_LOOK = { head: 0.8, shoulder: 0.75, hand: 0.65, knee: 0.45 }
const stringLook = (id: string) => (id.startsWith('knee') ? STRING_LOOK.knee : id.startsWith('hand') ? STRING_LOOK.hand : id.startsWith('shoulder') ? STRING_LOOK.shoulder : STRING_LOOK.head)
const THREAD = new Color('#2b2118')

const WOOD = () => new MeshStandardMaterial({ color: '#8c5a33', roughness: 0.78, metalness: 0 })
const DARK = () => new MeshStandardMaterial({ color: '#6a4026', roughness: 0.8, metalness: 0 })
const BRASS = () => new MeshStandardMaterial({ color: '#d6a94c', roughness: 0.4, metalness: 0.6 })

function box(w: number, h: number, d: number, x: number, y: number, z: number, mat: MeshStandardMaterial, parent: Group) {
  const mesh = new Mesh(new BoxGeometry(w, h, d), mat)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  parent.add(mesh)
  return mesh
}

interface PullHandle {
  key: PullKey
  grip: GripId
  eye: [number, number, number]
  ring: Mesh
  cord: Mesh
}

function buildBar() {
  const wood = WOOD()
  const darkWood = DARK()
  const brass = BRASS()
  const thread = new MeshBasicMaterial({ color: THREAD })
  const knobs: Partial<Record<GripId, Mesh>> = {}

  const main = new Group()
  main.name = 'control-bar'
  main.matrixAutoUpdate = false
  // the long bar across, and the cross bar from front to back
  box(BAR.mainHalf * 2, 0.014, 0.022, 0, 0, 0, wood, main)
  box(0.022, 0.014, BAR.crossHalf * 2, 0, 0, 0, wood, main)
  for (const sx of [-1, 1]) {
    const cap = new Mesh(new CylinderGeometry(0.011, 0.011, 0.014, 16), wood)
    cap.position.set(sx * BAR.mainHalf, 0, 0)
    main.add(cap)
    // the brass knob you turn the bar by
    const knob = new Mesh(new SphereGeometry(0.021, 16, 12), brass)
    knob.position.set(sx * (BAR.mainHalf + KNOB_OUT), 0, 0)
    knob.castShadow = true
    main.add(knob)
    knobs[sx < 0 ? 'rollL' : 'rollR'] = knob
  }
  // the leg bar hangs under the cross bar, toward the audience
  box(0.01, -BAR.legY, 0.01, 0, BAR.legY / 2, BAR.legZ, darkWood, main)
  box(BAR.legHalf * 2, 0.009, 0.014, 0, BAR.legY, BAR.legZ, wood, main)
  // the post the head paddle stands on, and the handle
  box(0.01, BAR.postH, 0.01, 0, BAR.postH / 2, 0, darkWood, main)
  box(0.014, HANDLE_H, 0.014, 0, HANDLE_H / 2, -BAR.crossHalf + 0.012, darkWood, main)

  // brass eyes where the strings are tied, and for the strings you draw in, a cord up to a ring
  const pulls: PullHandle[] = []
  for (const s of STRINGS) {
    if (s.on !== 'main') continue
    const eye = new Mesh(new SphereGeometry(0.0052, 10, 8), brass)
    eye.position.set(...s.at)
    main.add(eye)
    if (!s.pull) continue
    const ring = new Mesh(new TorusGeometry(0.02, 0.0045, 8, 24), brass)
    ring.castShadow = true
    const cord = new Mesh(new BoxGeometry(0.0024, 1, 0.0024), thread)
    main.add(ring, cord)
    pulls.push({ key: s.pull, grip: PULL_GRIPS[s.pull], eye: s.at, ring, cord })
    knobs[PULL_GRIPS[s.pull]] = ring
  }

  // the head paddle stands on the post above the middle of the bar
  const head = new Group()
  head.name = 'head-paddle'
  head.matrixAutoUpdate = false
  box(BAR.headHalf * 2, 0.01, 0.022, 0, 0, 0, wood, head)
  for (const sx of [-1, 1]) {
    const knob = new Mesh(new SphereGeometry(0.015, 14, 10), brass)
    knob.position.set(sx * (BAR.headHalf + KNOB_OUT * 0.7), 0, 0)
    head.add(knob)
    knobs[sx < 0 ? 'tiltL' : 'tiltR'] = knob
  }
  for (const s of STRINGS) {
    if (s.on !== 'head') continue
    const eye = new Mesh(new SphereGeometry(0.0046, 10, 8), brass)
    eye.position.set(...s.at)
    head.add(eye)
  }
  return { main, head, pulls, knobs, thread }
}

/** One camera-facing ribbon per string, rewritten every frame; its alpha carries how faint the thread should look. */
function buildStrings() {
  const geo = new BufferGeometry()
  const n = STRINGS.length
  geo.setAttribute('position', new BufferAttribute(new Float32Array(n * 4 * 3), 3))
  const colour = new Float32Array(n * 4 * 4)
  for (let i = 0; i < n * 4; i++) colour.set([THREAD.r, THREAD.g, THREAD.b, 1], i * 4)
  geo.setAttribute('color', new BufferAttribute(colour, 4))
  const index: number[] = []
  for (let i = 0; i < n; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3)
  geo.setIndex(index)
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, depthWrite: false })
  const mesh = new Mesh(geo, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  return mesh
}

const a = new Vector3()
const b = new Vector3()
const d = new Vector3()
const mid = new Vector3()
const side = new Vector3()
const toCam = new Vector3()
const toMid = new Vector3()
const ringPos = new Vector3()

/**
 * The wooden control bar and the strings, and the thing that steps the marionette simulation every frame. The bar
 * is wood and moves smoothly; the paper pieces it moves update at their own cadence (see Puppet.tsx).
 */
export function MarionetteRig() {
  const m = useMemo(() => getMarionette(), [])
  const bar = useMemo(buildBar, [])
  const strings = useMemo(buildStrings, [])
  const root = useRef<Group>(null)
  const target = useRef<ControlPose>({ ...m.bar.value })
  const lastShove = useRef(usePuppet.getState().shove.id)
  const lastClip = useRef(usePuppet.getState().clipReq.id)
  const player = useMemo(
    () =>
      new ClipPlayer({
        commit: (patch) => usePuppet.getState().commitControl(patch),
        playing: (playing) => usePuppet.setState({ playing }),
      }),
    [],
  )

  useEffect(
    () => () => {
      disposeObject(bar.main)
      disposeObject(bar.head)
      bar.thread.dispose()
      strings.geometry.dispose()
      ;(strings.material as MeshBasicMaterial).dispose()
    },
    [bar, strings],
  )

  useFrame(({ clock, camera, size, gl }, dt) => {
    const st = usePuppet.getState()
    const g = root.current
    if (!g) return
    const strung = st.mode === 'strings'
    g.visible = strung && st.showRig
    if (!strung) return

    // what the puppeteer is doing: the sliders and grips, plus the move being played and the small unsteadiness of a hand
    const t = clock.elapsedTime
    const c = target.current
    if (st.clipReq.id !== lastClip.current) {
      lastClip.current = st.clipReq.id
      if (st.clipReq.name) player.play(st.clipReq.name)
      else player.stop()
    }
    const slices = simSlices(dt)
    player.rate = clipRate()
    for (let n = 0; n < slices.n; n++) {
      // a move that finishes can hand its place to the control pose between slices, so read it afresh each time
      const cur = usePuppet.getState()
      Object.assign(c, cur.control)
      player.update(slices.h, c, cur.grabbing > 0)
      if (cur.idle && cur.grabbing === 0 && !player.isPlaying) addTremor(c, t)
      for (const k of CONTROL_KEYS) {
        const [lo, hi] = CONTROL_RANGE[k]
        c[k] = Math.min(hi, Math.max(lo, c[k]))
      }

      if (cur.shove.id !== lastShove.current) {
        lastShove.current = cur.shove.id
        m.nudge(cur.shove.vx, cur.shove.vz)
      }
      m.bar.omega = cur.grabbing > 0 ? OMEGA_HELD : OMEGA_FREE
      m.step(slices.h, c)
    }

    // the wood follows the bar every frame
    bar.main.matrix.copy(m.bar.main)
    bar.head.matrix.copy(m.bar.head)
    bar.main.matrixWorldNeedsUpdate = true
    bar.head.matrixWorldNeedsUpdate = true

    // each ring rides above its string's eye, higher the more of the string is drawn in; a grip a hand holds is lit
    for (const h of bar.pulls) {
      ringLocal(h.key, m.bar.value[h.key], ringPos)
      h.ring.position.copy(ringPos)
      // the cord runs from the eye up to the ring's lower edge
      const len = ringPos.y - 0.02 - h.eye[1]
      h.cord.position.set(h.eye[0], h.eye[1] + len / 2, h.eye[2])
      h.cord.scale.y = len
    }
    for (const [id, mesh] of Object.entries(bar.knobs) as [GripId, Mesh][]) mesh.scale.setScalar(activeGrips.has(id) ? 1.35 : 1)

    // the strings run from the bar to where the paper pieces last showed them
    const pos = strings.geometry.getAttribute('position') as BufferAttribute
    const col = strings.geometry.getAttribute('color') as BufferAttribute
    toCam.copy(camera.position).sub(g.position)
    const anchors = m.bar.anchors
    const fov = ((camera as unknown as { fov: number }).fov * Math.PI) / 360
    const pixels = size.height * gl.getPixelRatio()
    for (let i = 0; i < STRINGS.length; i++) {
      a.set(anchors[i * 3], anchors[i * 3 + 1], anchors[i * 3 + 2])
      b.set(stringEnds[i * 3], stringEnds[i * 3 + 1], stringEnds[i * 3 + 2])
      d.subVectors(b, a)
      mid.addVectors(a, b).multiplyScalar(0.5)
      toMid.copy(toCam).sub(mid)
      side.crossVectors(d, toMid).normalize()
      // a pixel's width at this distance, so a thread is never thinner than the screen can show
      const wantPx = stringLook(STRINGS[i].id)
      const drawPx = Math.max(1, wantPx)
      const perPixel = (2 * toMid.length() * Math.tan(fov)) / pixels
      side.multiplyScalar((drawPx * perPixel) / 2)
      pos.setXYZ(i * 4, a.x - side.x, a.y - side.y, a.z - side.z)
      pos.setXYZ(i * 4 + 1, a.x + side.x, a.y + side.y, a.z + side.z)
      pos.setXYZ(i * 4 + 2, b.x - side.x, b.y - side.y, b.z - side.z)
      pos.setXYZ(i * 4 + 3, b.x + side.x, b.y + side.y, b.z + side.z)
      const alpha = wantPx / drawPx
      for (let k = 0; k < 4; k++) col.setW(i * 4 + k, alpha)
    }
    pos.needsUpdate = true
    col.needsUpdate = true
  })

  return (
    <group ref={root} position={GROUP_POS} visible={false}>
      <primitive object={bar.main} />
      <primitive object={bar.head} />
      <primitive object={strings} />
    </group>
  )
}
