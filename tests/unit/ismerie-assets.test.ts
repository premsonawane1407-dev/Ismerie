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
  done('ismerie-assets')
} else {
  const names = readdirSync(dir).filter((f) => /^(face-|blink-|mouth-|gaze-|smile-)/.test(f)).map((f) => f.replace('.png', ''))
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
  ok(names.length >= 26, `all the faces are there (${names.length})`)
  for (const n of names) {
    const p = pics[n]
    ok(p.width === m.width && p.height === m.height, `${n}: the same size as the master (${p.width}x${p.height})`)
    let same = true
    for (let i = 3; i < p.data.length; i += 4) if (p.data[i] !== m.data[i]) { same = false; break }
    ok(same, `${n}: the same outline as the master, so the head never changes shape`)
    const f = feat(p)
    // the blink's own frames: the mouth must not move at all (only the eyes do)
    const limitMouth = n.startsWith('blink') ? 6 : 13
    ok(Math.abs(f.mouthY - fm.mouthY) <= limitMouth, `${n}: the mouth is where the master's is (${(f.mouthY - fm.mouthY).toFixed(1)} px off, limit ${limitMouth})`)
    // the eyes: lids closing moves the dark liner down a little, which is real; the rest should stay close
    ok(Math.abs(f.eyeY - fm.eyeY) <= 15, `${n}: the eyes are where the master's are, allowing for the lids (${(f.eyeY - fm.eyeY).toFixed(1)} px off, limit 15)`)
  }
  done('ismerie-assets')
}
