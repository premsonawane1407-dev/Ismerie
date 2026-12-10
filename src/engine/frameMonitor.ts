/**
 * Watches how long frames take and says when the stage cannot keep up.
 *
 * It looks at windows of a couple of seconds, after a short warm-up (the first moments are always slow while things compile). If two
 * windows in a row average slower than the limit, it says "down" once and starts over, so a lowered picture gets its own fair test.
 * A single huge frame (the page was hidden, the camera started, the browser paused) is not counted: it says nothing about speed.
 * But a run of them is not a stall, it is a machine that is simply very slow, and that is the one that most needs the picture lowered:
 * after a few long frames in a row they are counted like any other.
 */
export interface FrameMonitorOptions {
  /** Seconds to ignore after a start or a reset. */
  warmup: number
  /** Seconds of frames that make one window. */
  window: number
  /** A window averaging more than this many milliseconds a frame is slow. */
  slowMs: number
  /** How many slow windows in a row it takes. */
  windows: number
  /** A frame longer than this many milliseconds is a stall, and is not counted... */
  stallMs: number
  /** ...unless this many came one after another: then the machine is just slow, and they count. */
  stallRun: number
}

export const DEFAULT_MONITOR: FrameMonitorOptions = { warmup: 3, window: 2, slowMs: 24, windows: 2, stallMs: 250, stallRun: 4 }

export class FrameMonitor {
  private warm = 0
  private time = 0
  private frames = 0
  private slow = 0
  private longRun = 0

  constructor(private readonly o: FrameMonitorOptions = DEFAULT_MONITOR) {}

  /** Starts over, as after the picture was lowered. */
  reset() {
    this.warm = 0
    this.time = 0
    this.frames = 0
    this.slow = 0
    this.longRun = 0
  }

  /** Feed each frame's duration in milliseconds. Gives 'down' when the stage has been too slow for long enough, otherwise null. */
  frame(ms: number): 'down' | null {
    if (!(ms > 0)) return null
    if (ms > this.o.stallMs) {
      this.longRun++
      if (this.longRun < this.o.stallRun) return null
    } else this.longRun = 0
    if (this.warm < this.o.warmup) {
      this.warm += ms / 1000
      return null
    }
    this.time += ms / 1000
    this.frames++
    if (this.time < this.o.window) return null
    const mean = (this.time * 1000) / this.frames
    this.time = 0
    this.frames = 0
    this.slow = mean > this.o.slowMs ? this.slow + 1 : 0
    if (this.slow >= this.o.windows) {
      this.reset()
      return 'down'
    }
    return null
  }
}
