import type { HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision'
import { useTracking, type CameraInfo } from '../state/tracking'
import { usePuppet } from '../state/puppet'
import { Calibrator, DEFAULT_CALIB, type Calib } from './calibration'
import { HandDriver, type Sink } from './driver'
import { handFeatures, type HandFeatures } from './features'

/** Where the hand model and the WebAssembly runtime are served from: this page's own server. */
const MODEL_URL = '/mediapipe/hand_landmarker.task'
const WASM = { wasmLoaderPath: '/mediapipe/wasm/vision_wasm_internal.js', wasmBinaryPath: '/mediapipe/wasm/vision_wasm_internal.wasm' }
const CAL_KEY = 'puppetshow.handcal'
const CAM_KEY = 'puppetshow.camera'

const sink: Sink = {
  get: (k) => usePuppet.getState().control[k],
  set: (k, v) => usePuppet.getState().setControl(k, v),
  grab: (d) => usePuppet.getState().grab(d),
}

/** The lines that join the 21 points of a hand, for drawing it. */
const BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
] as const

function loadCameraId(): string | null {
  try {
    return localStorage.getItem(CAM_KEY)
  } catch {
    return null
  }
}

function loadCalibration(): Calib {
  try {
    const raw = JSON.parse(localStorage.getItem(CAL_KEY) ?? 'null') as Partial<Calib> | null
    if (raw && typeof raw.spanX === 'number' && typeof raw.spanY === 'number' && raw.spanX > 0.05 && raw.spanY > 0.05) {
      const pinch = typeof raw.pinchOn === 'number' && typeof raw.pinchOff === 'number' && raw.pinchOn > 0.05 && raw.pinchOff > raw.pinchOn
      return { spanX: raw.spanX, spanY: raw.spanY, ...(pinch ? { pinchOn: raw.pinchOn, pinchOff: raw.pinchOff } : {}) }
    }
  } catch {
    /* no saved calibration, or storage is off */
  }
  return DEFAULT_CALIB
}

/**
 * Watches the camera for hands and lets them work the puppet. Everything happens on this computer: the picture goes from the camera to
 * the model in this page and nowhere else, and only the numbers it makes (where the hand is, whether it is pinched) are kept.
 * It is optional: if the camera is off, blocked or missing, or the model is not there, nothing else in the theatre is affected.
 */
class Tracker {
  readonly driver = new HandDriver(sink)
  readonly calibrator = new Calibrator()
  private landmarker: HandLandmarker | null = null
  private stream: MediaStream | null = null
  private video: HTMLVideoElement | null = null
  private running = false
  private preview: HTMLCanvasElement | null = null
  private points: NormalizedLandmark[][] = []
  private lastVideoTime = -1
  private frames = 0
  private fpsSince = 0
  private starting = false
  private lastMeter = 0

  constructor() {
    this.driver.calib = loadCalibration()
    useTracking.setState({ calibrated: this.driver.calib !== DEFAULT_CALIB, cameraId: loadCameraId() })
    if (typeof navigator !== 'undefined' && navigator.mediaDevices) {
      void this.refreshCameras()
      // a camera plugged in or out while the theatre is open
      navigator.mediaDevices.addEventListener?.('devicechange', () => void this.refreshCameras())
    }
  }

  /** Looks at which cameras there are. A browser gives their names only after a camera has been allowed; until then they are Camera 1, 2 and so on. */
  async refreshCameras(again = false) {
    try {
      const all = await navigator.mediaDevices.enumerateDevices()
      const cameras: CameraInfo[] = all.filter((d) => d.kind === 'videoinput' && d.deviceId).map((d, i) => ({ id: d.deviceId, label: d.label || `Camera ${i + 1}` }))
      // some browsers list no cameras while one is opening or open: keep the list we had, and look again a little later
      if (cameras.length === 0 && useTracking.getState().cameras.length > 0) {
        if (!again) setTimeout(() => void this.refreshCameras(true), 1500)
        return
      }
      useTracking.setState({ cameras })
      // a saved choice that is no longer plugged in goes back to the browser's own pick
      const { cameraId } = useTracking.getState()
      if (cameraId && cameras.length > 0 && !cameras.some((c) => c.id === cameraId)) this.rememberCamera(null)
    } catch {
      /* the list stays as it was */
    }
  }

  private rememberCamera(id: string | null) {
    useTracking.setState({ cameraId: id })
    try {
      if (id) localStorage.setItem(CAM_KEY, id)
      else localStorage.removeItem(CAM_KEY)
    } catch {
      /* storage is off: the choice lasts until the page closes */
    }
  }

  /** Opens the chosen camera, or the browser's own pick. If the chosen one is gone, falls back to the pick (unless told not to). */
  private async openStream(fallback = true): Promise<MediaStream> {
    const base = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }
    const id = useTracking.getState().cameraId
    if (id) {
      try {
        return await navigator.mediaDevices.getUserMedia({ video: { ...base, deviceId: { exact: id } }, audio: false })
      } catch (e) {
        const name = (e as DOMException).name
        if (!fallback || name === 'NotAllowedError' || name === 'SecurityError') throw e
        this.rememberCamera(null)
      }
    }
    return navigator.mediaDevices.getUserMedia({ video: { ...base, facingMode: 'user' }, audio: false })
  }

  /** Which camera the stream is really using, once it is open (the browser's pick has no id until then). */
  private noteStream(stream: MediaStream) {
    const track = stream.getVideoTracks()[0]
    const used = track?.getSettings().deviceId
    if (used) useTracking.setState({ cameraId: used })
    // a camera unplugged or taken by another program stops the picture: say so rather than leave it frozen
    track?.addEventListener('ended', () => {
      if (this.stream !== stream || !this.running) return
      this.stop()
      useTracking.setState({ status: 'error', message: 'The camera was unplugged or stopped. Turn it on again, or choose another.' })
    })
    void this.refreshCameras()
  }

  /** Opens a camera, trying again a couple of times if it is not there yet: a camera that was just let go takes a moment to come free. */
  private async openWithRetry(fallback: boolean): Promise<MediaStream> {
    let last: unknown
    for (const wait of [0, 350, 900]) {
      if (wait) await new Promise((r) => setTimeout(r, wait))
      try {
        return await this.openStream(fallback)
      } catch (e) {
        last = e
        const name = (e as DOMException).name
        // a refusal will not change by waiting
        if (name === 'NotAllowedError' || name === 'SecurityError') break
      }
    }
    throw last
  }

  /**
   * Changes to another camera, at once if the tracker is watching. The hand model stays loaded, so there is no wait.
   * The camera that was open is let go first: two cameras on one USB connection can be more than it can carry, and some cannot be open
   * together at all. If the new one will not open, the old one is opened again.
   */
  async selectCamera(id: string) {
    const previous = useTracking.getState().cameraId
    if (id === previous) return
    this.rememberCamera(id)
    if (!this.running || !this.video) return
    // whatever a hand was holding is let go: the new picture starts fresh
    this.driver.releaseAll()
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = null
    const attach = async (stream: MediaStream) => {
      this.stream = stream
      this.video!.srcObject = stream
      await this.video!.play()
      this.lastVideoTime = -1
      this.noteStream(stream)
    }
    try {
      await attach(await this.openWithRetry(false))
      useTracking.setState({ message: 'Watching. Hold a hand up where the camera can see it.' })
    } catch (e) {
      const why = (e as Error).message || (e as DOMException).name
      this.rememberCamera(previous)
      try {
        await attach(await this.openWithRetry(true))
        useTracking.setState({ message: 'That camera could not be opened (' + why + '), so the last one carries on.' })
      } catch {
        this.stop()
        useTracking.setState({ status: 'error', message: 'That camera could not be opened (' + why + '), and neither could the last one. Turn the camera on again to try.' })
      }
    }
  }

  get on() {
    return this.running
  }

  /** Gets the model and the camera ready and starts watching. */
  async start() {
    if (this.running || this.starting) return
    this.starting = true
    const fail = (message: string) => {
      this.shutdown()
      useTracking.setState({ status: 'error', message })
    }
    try {
      useTracking.setState({ status: 'loading', message: 'Getting the hand model ready…', hands: 0 })
      if (!navigator.mediaDevices?.getUserMedia) return fail('This browser cannot use a camera on this page. A current desktop browser can, on a secure page or on localhost.')

      // the model first, so a missing file does not make the browser ask for the camera for nothing
      const loaded = await this.load()
      if (typeof loaded === 'string') return fail(loaded)
      this.landmarker = loaded.landmarker
      // the first look can take a few seconds while the graphics card prepares (and holds the page still), so do it here, with a message up
      useTracking.setState({ message: 'Warming up the hand model. The first time can take a few seconds.' })
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)))
      this.warmUp(loaded.landmarker)
      if (!this.landmarker) return

      useTracking.setState({ message: 'Waiting for the camera. Allow it when the browser asks.' })
      try {
        this.stream = await this.openStream()
      } catch (e) {
        const name = (e as DOMException).name
        return fail(name === 'NotAllowedError' ? 'The camera is blocked. Allow it for this page (the camera icon in the address bar) and try again.' : name === 'NotFoundError' ? 'No camera was found.' : 'The camera could not be opened: ' + ((e as Error).message || name))
      }
      const video = document.createElement('video')
      video.muted = true
      video.playsInline = true
      video.srcObject = this.stream
      await video.play()
      this.video = video
      this.running = true
      this.noteStream(this.stream)
      this.lastVideoTime = -1
      this.fpsSince = performance.now()
      this.frames = 0
      useTracking.setState({ status: 'ready', message: 'Watching. Hold a hand up where the camera can see it.' })
      this.loop()
    } catch (e) {
      fail('The hand tracker could not start: ' + ((e as Error).message || String(e)))
    } finally {
      this.starting = false
    }
  }

  /** Fetches the model and starts MediaPipe with it: the landmarker and which processor it runs on, or a sentence saying what is wrong. */
  private async load(only?: 'GPU' | 'CPU'): Promise<{ landmarker: HandLandmarker; delegate: 'GPU' | 'CPU' } | string> {
    const model = await fetch(MODEL_URL).catch(() => null)
    const bytes = model && model.ok ? new Uint8Array(await model.arrayBuffer()) : null
    if (!bytes || bytes.length < 100_000 || bytes[0] === 0x3c /* "<": a web page, not a model */) {
      return 'The hand model file is not installed on this copy of the theatre (public/mediapipe/hand_landmarker.task). Nothing else is affected.'
    }
    const { HandLandmarker } = await import('@mediapipe/tasks-vision')
    const options = (delegate: 'GPU' | 'CPU') => ({
      baseOptions: { modelAssetBuffer: bytes, delegate },
      runningMode: 'VIDEO' as const,
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    })
    if (only !== 'CPU') {
      try {
        return { landmarker: await HandLandmarker.createFromOptions(WASM, options('GPU')), delegate: 'GPU' }
      } catch (e) {
        if (only) throw e
      }
    }
    return { landmarker: await HandLandmarker.createFromOptions(WASM, options('CPU')), delegate: 'CPU' }
  }

  /** One look at a blank picture, so the first real look is not the slow one. */
  private warmUp(landmarker: HandLandmarker) {
    const c = document.createElement('canvas')
    c.width = 320
    c.height = 240
    landmarker.detectForVideo(c, performance.now())
  }

  /** Development only: loads the real runtime and model and looks at a blank picture, to prove they work without needing a camera. */
  async probe(only?: 'GPU' | 'CPU') {
    const t0 = performance.now()
    const loaded = await this.load(only)
    if (typeof loaded === 'string') return { error: loaded }
    const loadMs = Math.round(performance.now() - t0)
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 480
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#806050'
    ctx.fillRect(0, 0, 640, 480)
    const times: number[] = []
    let hands = -1
    let first = 0
    for (let i = 0; i < 12; i++) {
      const a = performance.now()
      hands = loaded.landmarker.detectForVideo(canvas, a).landmarks.length
      const took = performance.now() - a
      if (i === 0) first = took
      else times.push(took)
    }
    loaded.landmarker.close()
    times.sort((x, y) => x - y)
    const mid = times[Math.floor(times.length / 2)]
    return { delegate: loaded.delegate, loadMs, hands, firstMs: Math.round(first), detectMsMedian: Math.round(mid * 10) / 10, detectMsMax: Math.round(times[times.length - 1] * 10) / 10 }
  }

  /** Lets go of the strings, turns the camera off and puts everything away. */
  stop() {
    this.shutdown()
    useTracking.setState({ status: 'off', message: '', hands: 0, holdingBar: false, holdingHead: false, fps: 0, calibrating: false, calStep: 'idle', calProgress: 0, calMessage: '' })
  }

  private shutdown() {
    this.running = false
    this.driver.releaseAll()
    this.calibrator.cancel()
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = null
    this.video = null
    this.landmarker?.close()
    this.landmarker = null
    this.points = []
    this.drawPreview()
  }

  startCalibration() {
    if (!this.running) return
    this.calibrator.start(performance.now() / 1000)
    this.syncCalibration()
  }

  cancelCalibration() {
    this.calibrator.cancel()
    this.syncCalibration()
  }

  setSensitivity(v: number) {
    this.driver.sensitivity = v
    useTracking.setState({ sensitivity: v })
  }

  /** Gives the tracker a canvas to draw the mirror picture and the hands on, or null to stop drawing. */
  setPreview(canvas: HTMLCanvasElement | null) {
    this.preview = canvas
    this.drawPreview()
  }

  /** What follows every look at the camera, whether a real one or a made-up one in a test. */
  inject(hands: readonly HandFeatures[], now = performance.now() / 1000) {
    this.driver.update(hands, now)
    if (this.calibrator.running) {
      // the right-hand-most hand does the calibrating
      const h = hands.length ? hands.reduce((a, b) => (b.x > a.x ? b : a)) : null
      this.calibrator.feed(h, now)
      if (this.calibrator.phase === 'done' && this.calibrator.result) {
        this.driver.calib = this.calibrator.result
        try {
          localStorage.setItem(CAL_KEY, JSON.stringify(this.calibrator.result))
        } catch {
          /* storage is off: it lasts until the page closes */
        }
        useTracking.setState({ calibrated: true })
      }
      this.syncCalibration()
    }
    this.syncMeter(now)
    const holding = this.driver.holding
    const st = useTracking.getState()
    const status = hands.length ? 'tracking' : 'ready'
    if (st.hands !== hands.length || st.holdingBar !== holding.bar || st.holdingHead !== holding.head || (st.status !== 'loading' && st.status !== 'error' && st.status !== status)) {
      useTracking.setState({
        hands: hands.length,
        holdingBar: holding.bar,
        holdingHead: holding.head,
        ...(st.status === 'ready' || st.status === 'tracking' ? { status, message: hands.length ? 'Pinch your thumb and finger to take hold of the bar.' : 'Watching. Hold a hand up where the camera can see it.' } : {}),
      })
    }
  }

  /** Puts the live pinch on screen (a few times a second is plenty), so a person can see what the camera sees of their hand. */
  private syncMeter(now: number) {
    const { on, off } = this.driver.pinchLimits
    const seen = this.driver.seen
    const lead = seen.find((s) => s.role === 'bar') ?? seen[0]
    const pinch = lead ? Math.round(lead.hand.pinch * 100) / 100 : null
    const s = useTracking.getState()
    const changedLimits = s.pinchOn !== on || s.pinchOff !== off
    if (!changedLimits && (pinch === s.pinch || now - this.lastMeter < 0.1)) return
    this.lastMeter = now
    useTracking.setState({ pinch, pinchOn: on, pinchOff: off })
  }

  private syncCalibration() {
    const c = this.calibrator
    const s = useTracking.getState()
    const progress = Math.round(c.progress * 20) / 20
    if (s.calibrating !== c.running || s.calStep !== c.phase || s.calMessage !== c.message || s.calProgress !== progress) {
      useTracking.setState({ calibrating: c.running, calStep: c.phase, calMessage: c.message, calProgress: progress })
    }
  }

  private loop = () => {
    if (!this.running || !this.video || !this.landmarker) return
    const v = this.video
    if (v.readyState >= 2 && v.currentTime !== this.lastVideoTime && v.videoWidth > 0) {
      this.lastVideoTime = v.currentTime
      const now = performance.now()
      try {
        const res = this.landmarker.detectForVideo(v, now)
        this.points = res.landmarks
        const aspect = v.videoWidth / v.videoHeight
        this.inject(res.landmarks.map((l) => handFeatures(l, aspect)), now / 1000)
      } catch (e) {
        this.stop()
        useTracking.setState({ status: 'error', message: 'The hand tracker stopped: ' + ((e as Error).message || String(e)) })
        return
      }
      this.frames++
      if (now - this.fpsSince > 1000) {
        useTracking.setState({ fps: Math.round((this.frames * 1000) / (now - this.fpsSince)) })
        this.frames = 0
        this.fpsSince = now
      }
      this.drawPreview()
    }
    if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(this.loop)
    else requestAnimationFrame(this.loop)
  }

  /** Draws the camera's picture as a mirror shows it, with the hands on top; a ring marks a pinch. */
  private drawPreview() {
    const c = this.preview
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const { width: w, height: h } = c
    ctx.clearRect(0, 0, w, h)
    if (!this.running || !this.video || this.video.videoWidth === 0) return
    ctx.save()
    ctx.scale(-1, 1)
    ctx.drawImage(this.video, -w, 0, w, h)
    ctx.restore()
    ctx.fillStyle = 'rgba(40, 24, 18, 0.25)'
    ctx.fillRect(0, 0, w, h)
    const seen = this.driver.seen
    const aspect = this.video.videoWidth / this.video.videoHeight
    const { on, off } = this.driver.pinchLimits
    this.points.forEach((pts, i) => {
      const role = seen[i]?.role ?? 'bar'
      const engaged = seen[i]?.engaged ?? false
      const col = role === 'bar' ? '#f4ecd9' : '#e9c46a'
      ctx.strokeStyle = col
      ctx.lineWidth = engaged ? 3 : 1.5
      ctx.beginPath()
      for (const [a, b] of BONES) {
        ctx.moveTo((1 - pts[a].x) * w, pts[a].y * h)
        ctx.lineTo((1 - pts[b].x) * w, pts[b].y * h)
      }
      ctx.stroke()
      ctx.fillStyle = engaged ? '#c0392b' : col
      for (const p of pts) {
        ctx.beginPath()
        ctx.arc((1 - p.x) * w, p.y * h, engaged ? 3 : 2, 0, Math.PI * 2)
        ctx.fill()
      }
      // a line between the thumb tip and the index tip, red when pinched, gold when nearly, plain when open, with its number
      {
        const gap = handFeatures(pts, aspect).pinch
        const tx = (1 - pts[4].x) * w
        const ty = pts[4].y * h
        const ix = (1 - pts[8].x) * w
        const iy = pts[8].y * h
        ctx.strokeStyle = gap < on ? '#ff5a4a' : gap < off ? '#f0d08c' : 'rgba(244,236,217,0.8)'
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(ix, iy)
        ctx.stroke()
        ctx.fillStyle = ctx.strokeStyle
        ctx.font = '600 11px system-ui, sans-serif'
        ctx.fillText(gap.toFixed(2), (tx + ix) / 2 + 6, (ty + iy) / 2 - 6)
      }
      if (engaged) {
        ctx.strokeStyle = '#c0392b'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc((1 - (pts[4].x + pts[8].x) / 2) * w, ((pts[4].y + pts[8].y) / 2) * h, 11, 0, Math.PI * 2)
        ctx.stroke()
      }
    })
  }
}

export const tracker = new Tracker()

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __hands: unknown }).__hands = { tracker, driver: tracker.driver, calibrator: tracker.calibrator, store: useTracking }
