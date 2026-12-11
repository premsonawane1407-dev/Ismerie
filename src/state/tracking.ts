import { create } from 'zustand'

/** 'off': the camera is not in use. 'loading': getting the model and the camera ready. 'ready': watching, no hand in view. 'tracking': a hand is in view. */
export type TrackStatus = 'off' | 'loading' | 'ready' | 'tracking' | 'error'

/** One camera the computer has. */
export interface CameraInfo {
  id: string
  label: string
}

/** What the screen shows of hand tracking. The tracker itself lives in `tracking/`. */
interface TrackingState {
  status: TrackStatus
  message: string
  /** How many hands are in view. */
  hands: number
  /** Which hands are pinched and so holding the bar or the head paddle. */
  holdingBar: boolean
  holdingHead: boolean
  /** The calibration: what it is doing, how far through, and what it is asking the user to do. */
  calibrating: boolean
  calibrated: boolean
  calStep: 'idle' | 'pinch' | 'spread' | 'sweep' | 'done' | 'failed'
  calProgress: number
  calMessage: string
  /** Gentler, normal or quicker movement of the bar for the same movement of the hand. */
  sensitivity: number
  preview: boolean
  /** The cameras this computer has (names show once a camera has been allowed), and the one chosen. Null chooses the browser's own pick. */
  cameras: CameraInfo[]
  cameraId: string | null
  /** How far apart the thumb and finger of the hand on the bar are, in hand sizes (null with no hand in view), and where that takes hold and lets go. */
  pinch: number | null
  pinchOn: number
  pinchOff: number
  /** Looks at the camera per second. */
  fps: number
}

export const useTracking = create<TrackingState>(() => ({
  status: 'off',
  message: '',
  hands: 0,
  holdingBar: false,
  holdingHead: false,
  calibrating: false,
  calibrated: false,
  calStep: 'idle',
  calProgress: 0,
  calMessage: '',
  sensitivity: 1,
  preview: true,
  cameras: [],
  cameraId: null,
  pinch: null,
  pinchOn: 0.36,
  pinchOff: 0.58,
  fps: 0,
}))
