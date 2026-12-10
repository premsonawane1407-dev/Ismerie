// A made-up camera picture for the browser tests: a short looping video of a shape moving over a gradient, written as a Y4M file that
// Chrome plays as the "camera" (--use-file-for-fake-video-capture). No real person's picture is ever needed, and nothing is downloaded.
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const W = 640
const H = 480
const FRAMES = 30

export function makeFakeCameraFile() {
  const dir = mkdtempSync(join(tmpdir(), 'librarians-theatre-cam-'))
  const file = join(dir, 'camera.y4m')
  const header = Buffer.from(`YUV4MPEG2 W${W} H${H} F30:1 Ip A1:1 C420jpeg\n`)
  const parts = [header]
  for (let f = 0; f < FRAMES; f++) {
    const y = Buffer.alloc(W * H)
    const u = Buffer.alloc((W / 2) * (H / 2), 128)
    const v = Buffer.alloc((W / 2) * (H / 2), 128)
    const cx = 120 + (f / FRAMES) * 400
    const cy = 240 + Math.sin((f / FRAMES) * Math.PI * 2) * 80
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const inside = (i - cx) ** 2 + (j - cy) ** 2 < 70 * 70
        y[j * W + i] = inside ? 200 : 40 + Math.round((i / W) * 90)
      }
    }
    for (let j = 0; j < H / 2; j++) {
      for (let i = 0; i < W / 2; i++) {
        const inside = (i * 2 - cx) ** 2 + (j * 2 - cy) ** 2 < 70 * 70
        if (inside) {
          u[j * (W / 2) + i] = 110
          v[j * (W / 2) + i] = 165
        }
      }
    }
    parts.push(Buffer.from('FRAME\n'), y, u, v)
  }
  writeFileSync(file, Buffer.concat(parts))
  return file
}

/** Chrome flags that make the page's cameras fake ones, with no permission prompt. */
export function fakeCameraArgs(file, count = 1) {
  // with a picture file Chrome offers one camera (named after the file); with no file it offers `count` cameras whose pictures are blank
  return [`--use-fake-device-for-media-stream${count > 1 ? `=device-count=${count}` : ''}`, '--use-fake-ui-for-media-stream', ...(file ? [`--use-file-for-fake-video-capture=${file}`] : [])]
}
