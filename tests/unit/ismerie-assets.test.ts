// @ts-nocheck -- plain JavaScript in a .ts file; it is run, not type-checked
// The textured librarian's faces must line up with each other, or the face seems to move up and down as one fades into another (or as she
// blinks). Every face is checked against the master, the open-eyed blink face: same size, same outline, and the eyes and mouth where
// that face puts them, give or take what the expression itself moves. Skipped where the pictures are not installed (they are not in git).
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { ok, done } from './harness.ts'
import { decodePng } from '../../tools/ismerie/png.mjs'

const dir = 'public/ismerie/'
if (!existsSync(dir + 'manifest.json')) {
  console.log("SKIP the textured librarian's pictures are not installed")
  // the head is the master's wherever no feature is: the forehead and the sides (ears and cheek edge) are copied over, exactly
  for (const n of names) {
    const p = pics[n]
    let diff = 0
    for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
      const px = (x / p.width) * 256, py = (y / p.height) * 264
      if (!(py < 62 || px < 16 || px > 240)) continue
      const i = (y * p.width + x) * 4
      if (p.data[i + 3] === 0) continue
      diff = Math.max(diff, Math.abs(p.data[i] - m.data[i]), Math.abs(p.data[i + 1] - m.data[i + 1]), Math.abs(p.data[i + 2] - m.data[i + 2]))
    }
    ok(diff === 0, `${n}: the forehead, the ears and the cheek edge are the master's, so the head is one head (largest difference ${diff})`)
  }
  // the eyelid strips: four stages, across the eyes, clear of the brows above and the mouth below, and fading out at their edges
  const man = JSON.parse(readFileSync(dir + 'manifest.json', 'utf8'))
  const mouthY = fm.mouthY
  for (let k = 1; k <= 4; k++) {
    const info = man['lids-' + k]
    ok(!!info && !!info.at, `lids-${k}: there is a lid strip for stage ${k}`)
    if (!info) continue
    const p = decodePng(readFileSync(dir + 'lids-' + k + '.png'))
    const [x0, y0] = info.at
    ok(x0 + p.width <= m.width && y0 + p.height <= m.height, `lids-${k}: the strip lies inside the face`)
    ok(y0 + p.height < mouthY - 20, `lids-${k}: the strip stops well above the mouth, so a blink cannot touch it (ends ${y0 + p.height}, mouth ${mouthY.toFixed(0)})`)
    let edge = 0
    for (let x = 0; x < p.width; x++) { edge = Math.max(edge, p.data[x * 4 + 3], p.data[((p.height - 1) * p.width + x) * 4 + 3]) }
    for (let y = 0; y < p.height; y++) { edge = Math.max(edge, p.data[y * p.width * 4 + 3], p.data[(y * p.width + p.width - 1) * 4 + 3]) }
    ok(edge === 0, `lids-${k}: the strip fades to nothing at its edges, so it has no outline (largest edge alpha ${edge})`)
  }
  done('ismerie-assets')
} else {
  const names = readdirSync(dir).filter((f) => /^(face-|blink-0|mouth-|gaze-|smile-)/.test(f)).map((f) => f.replace('.png', ''))
  const pics = Object.fromEntries(names.map((n) => [n, decodePng(readFileSync(dir + n + '.png'))]))
  const m = pics['blink-0']
  const feat = (p) => {
    const { width: w, height: h, data } = p
    let ey = 0, en = 0, my = 0, mn = 0
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (data[i + 3] < 200) continue
      const r = data[i], g = data[i + 1], b = data[i + 2], l = 0.299 * r + 0.587 * g + 0.114 * b
      if (y > h * 0.36 && y < h * 0.64 && l < 55) { ey += y; en++ }
      if (y > h * 0.62 && y < h * 0.92 && r > 150 && r - g > 55 && r - b > 40 && x > w * 0.3 && x < w * 0.7) { my += y; mn++ }
    }
    return { eyeY: ey / en, mouthY: my / mn }
  }
  const fm = feat(m)
  ok(names.length >= 20, `all the faces are there (${names.length})`)
  for (const n of names) {
    const p = pics[n]
    ok(p.width === m.width && p.height === m.height, `${n}: the same size as the master (${p.width}x${p.height})`)
    let same = true
    for (let i = 3; i < p.data.length; i += 4) if (p.data[i] !== m.data[i]) { same = false; break }
    ok(same, `${n}: the same outline as the master, so the head never changes shape`)
    const f = feat(p)
    const limitMouth = 13
    ok(Math.abs(f.mouthY - fm.mouthY) <= limitMouth, `${n}: the mouth is where the master's is (${(f.mouthY - fm.mouthY).toFixed(1)} px off, limit ${limitMouth})`)
    // the eyes: lids closing moves the dark liner down a little, which is real; the rest should stay close
    ok(Math.abs(f.eyeY - fm.eyeY) <= 15, `${n}: the eyes are where the master's are, allowing for the lids (${(f.eyeY - fm.eyeY).toFixed(1)} px off, limit 15)`)
  }
  done('ismerie-assets')
}
