// Cuts the pieces of the "advanced Ismerie" puppet out of the sheets in references/the enhanced assets set for ismerie/ and writes them as
// transparent PNGs, with a manifest of their sizes, to public/ismerie/. Run:  node tools/ismerie/build-assets.mjs
// The sheets are the user's own; the result is only as good as the cut, so a contact sheet is written beside the parts to check it.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { decodePng, encodePng } from './png.mjs'
import { components, dilate, erode, fillHoles, foreground } from './segment.mjs'

const SRC = 'references/the enhanced assets set for ismerie'
const OUT = 'public/ismerie'
mkdirSync(OUT, { recursive: true })
const read = (f) => decodePng(readFileSync(join(SRC, f)))

const SHEETS = {
  body: 'Gemini_Generated_Image_2pj5tm2pj5tm2pj5.png',
  lower: 'Gemini_Generated_Image_cponnvcponnvcpon.png',
  faces: 'Gemini_Generated_Image_p45tqlp45tqlp45t.png',
  hands: 'Gemini_Generated_Image_r9uzswr9uzswr9uz.png',
  blink: 'Gemini_Generated_Image_2bgl3f2bgl3f2bgl.png',
  mouths: 'Gemini_Generated_Image_8mkiun8mkiun8mki.png',
  gaze: 'Gemini_Generated_Image_ya977vya977vya97.png',
  smiles: 'Smile stages (clean background).png',
  legwear: 'Forest Green Inner-Leg Garment Panels.png',
  vest: '6268312e-2be4-441d-93e3-3eb5d42e55c9.png',
}

/* ------------------------------------------------------------ cutting a piece */

/** A cut-out: RGBA pixels with the edge cleaned, cropped to the piece. */
function cutOut(img, label, id, box, { pad = 2, open = 1 } = {}) {
  const { width: W, data } = img
  const x0 = Math.max(0, box.x0 - pad), y0 = Math.max(0, box.y0 - pad)
  const x1 = Math.min(img.width, box.x1 + pad), y1 = Math.min(img.height, box.y1 + pad)
  const w = x1 - x0, h = y1 - y0
  let m = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = label[(y0 + y) * W + x0 + x] === id ? 1 : 0
  // lose the thin grey scraps of shadow clinging to the edge, and the one-pixel halo
  if (open) m = dilate(erode(m, w, h, 1 + open), w, h, open)
  {
    const { label: l2, list } = components(m, w, h, 1)
    if (list.length > 1) m = m.map((_, i) => (l2[i] === list[0].id ? 1 : 0))
  }
  const core = erode(m, w, h, 1)
  // colour: the piece's own colour out to its very edge (the edge pixels are mixed with the grey, so take the colour from inside)
  const rgb = new Float32Array(w * h * 3)
  const have = new Uint8Array(w * h)
  const inner = erode(core, w, h, 1)
  for (let i = 0; i < w * h; i++) if (inner[i]) {
    const s = ((y0 + ((i / w) | 0)) * W + x0 + (i % w)) * 4
    rgb[i * 3] = data[s]; rgb[i * 3 + 1] = data[s + 1]; rgb[i * 3 + 2] = data[s + 2]; have[i] = 1
  }
  for (let pass = 0; pass < 4; pass++) {
    const nh = Uint8Array.from(have)
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      if (have[i]) continue
      let n = 0, r = 0, g = 0, b = 0
      for (const j of [i - 1, i + 1, i - w, i + w]) if (have[j]) { n++; r += rgb[j * 3]; g += rgb[j * 3 + 1]; b += rgb[j * 3 + 2] }
      if (n) { rgb[i * 3] = r / n; rgb[i * 3 + 1] = g / n; rgb[i * 3 + 2] = b / n; nh[i] = 1 }
    }
    have.set(nh)
  }
  // alpha: the core, blurred over a few pixels and then re-steepened, so the cut edge is a smooth curve and not a staircase
  const soft = blurMask(core, w, h, 2)
  const out = Buffer.alloc(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    const v = Math.min(1, Math.max(0, (soft[i] - 0.18) / 0.64))
    const o = i * 4
    if (have[i]) { out[o] = rgb[i * 3]; out[o + 1] = rgb[i * 3 + 1]; out[o + 2] = rgb[i * 3 + 2] }
    out[o + 3] = Math.round(v * v * (3 - 2 * v) * 255)
  }
  return { width: w, height: h, data: out }
}

/** A mask blurred (two passes of a box of the given radius), as numbers from 0 to 1. */
function blurMask(m, w, h, r) {
  let cur = Float32Array.from(m)
  for (let pass = 0; pass < 2; pass++) {
    const tmp = new Float32Array(w * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, n = 0
      for (let d = -r; d <= r; d++) { const xx = x + d; if (xx >= 0 && xx < w) { s += cur[y * w + xx]; n++ } }
      tmp[y * w + x] = s / n
    }
    const out = new Float32Array(w * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, n = 0
      for (let d = -r; d <= r; d++) { const yy = y + d; if (yy >= 0 && yy < h) { s += tmp[yy * w + x]; n++ } }
      out[y * w + x] = s / n
    }
    cur = out
  }
  return cur
}

/** Trims the empty margin. */
function trim(p) {
  let x0 = p.width, y0 = p.height, x1 = 0, y1 = 0
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) if (p.data[(y * p.width + x) * 4 + 3] > 8) {
    if (x < x0) x0 = x
    if (x >= x1) x1 = x + 1
    if (y < y0) y0 = y
    if (y >= y1) y1 = y + 1
  }
  return crop(p, x0, y0, x1, y1)
}

function crop(p, x0, y0, x1, y1) {
  const w = x1 - x0, h = y1 - y0
  const out = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++) p.data.copy(out, y * w * 4, ((y0 + y) * p.width + x0) * 4, ((y0 + y) * p.width + x1) * 4)
  return { width: w, height: h, data: out }
}

/** Area-averaged resize (premultiplied, so soft edges stay clean). */
function resize(p, nw, nh) {
  const out = Buffer.alloc(nw * nh * 4)
  const sx = p.width / nw, sy = p.height / nh
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
    const xa = x * sx, xb = (x + 1) * sx, ya = y * sy, yb = (y + 1) * sy
    let r = 0, g = 0, b = 0, a = 0, wsum = 0
    for (let yy = Math.floor(ya); yy < Math.ceil(yb); yy++) for (let xx = Math.floor(xa); xx < Math.ceil(xb); xx++) {
      const wt = (Math.min(xb, xx + 1) - Math.max(xa, xx)) * (Math.min(yb, yy + 1) - Math.max(ya, yy))
      if (wt <= 0 || xx >= p.width || yy >= p.height) continue
      const o = (yy * p.width + xx) * 4
      const al = p.data[o + 3] / 255
      r += p.data[o] * al * wt; g += p.data[o + 1] * al * wt; b += p.data[o + 2] * al * wt; a += al * wt; wsum += wt
    }
    const o = (y * nw + x) * 4
    if (a > 0) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a }
    out[o + 3] = Math.round((a / wsum) * 255)
  }
  return { width: nw, height: nh, data: out }
}

const fitHeight = (p, h) => (p.height <= h ? p : resize(p, Math.round((p.width * h) / p.height), h))
const fitWidth = (p, w) => (p.width <= w ? p : resize(p, w, Math.round((p.height * w) / p.width)))

/* ------------------------------------------------------------- the sheets */

const sheetOf = (name) => {
  const img = read(SHEETS[name])
  const mask = fillHoles(foreground(img), img.width, img.height)
  const { label, list } = components(mask, img.width, img.height, 400)
  return { img, label, list }
}

/** The pieces matching a test, in the order given by `sortBy`. */
const pieces = (sheet, test, sortBy) => sheet.list.filter(test).sort(sortBy)
const cx = (c) => (c.x0 + c.x1) / 2
const cy = (c) => (c.y0 + c.y1) / 2

const parts = {}
const manifest = {}
/** Gives the clear pixels beside a piece's edge the edge's own colour, so smooth scaling never blends in black (a dark outline). */
function bleed(p, passes = 10) {
  const { width: w, height: h, data } = p
  const have = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) have[i] = data[i * 4 + 3] > 0 ? 1 : 0
  for (let k = 0; k < passes; k++) {
    const next = Uint8Array.from(have)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (have[i]) continue
      let n = 0, r = 0, g = 0, b = 0
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const xx = x + dx, yy = y + dy
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue
        const j = yy * w + xx
        if (have[j]) { n++; r += data[j * 4]; g += data[j * 4 + 1]; b += data[j * 4 + 2] }
      }
      if (n) { data[i * 4] = r / n; data[i * 4 + 1] = g / n; data[i * 4 + 2] = b / n; next[i] = 1 }
    }
    have.set(next)
  }
}

const save = (name, p, holes) => {
  bleed(p)
  parts[name] = p
  writeFileSync(join(OUT, name + '.png'), encodePng(p))
  manifest[name] = { w: p.width, h: p.height, ...(holes && holes.length ? { holes } : {}) }
}

/** Where the pieces join, measured by eye from a magnified view (pixels in the cut-out): shoulder and elbow rivets of a sleeve, the elbow and the cuff rivet of a forearm, the ankle of a shoe. */
const ANCHORS = {
  'sleeve-L': [[32, 25], [24, 173]],
  'sleeve-R': [[26, 25], [36, 173]],
  'forearm-L': [[26, 18], [30, 149]],
  'forearm-R': [[24, 18], [21, 150]],
  'shoe-L': [[68, 16]],
  'shoe-R': [[26, 16]],
}
const anchors = (name) => (ANCHORS[name] ?? []).map(([x, y]) => ({ x, y, r: 6 }))

/** Shadows cling to some pieces (between fingers, under a heel): anything much darker than the piece itself goes. */
function dropDark(p, fraction) {
  const { width: w, height: h, data } = p
  const ls = []
  for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] > 200) ls.push(0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2])
  ls.sort((a, b) => a - b)
  const limit = ls[ls.length >> 1] * fraction
  let m = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) m[i] = data[i * 4 + 3] > 128 && 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2] >= limit ? 1 : 0
  m = dilate(erode(m, w, h, 1), w, h, 1)
  const { label, list } = components(m, w, h, 1)
  const keep = list.length ? list[0].id : -1
  const out = Buffer.from(data)
  for (let i = 0; i < w * h; i++) if (label[i] !== keep) out[i * 4 + 3] = 0
  return trim({ width: w, height: h, data: out })
}

/** Where a hand meets the wrist: the middle of its bottom edge. */
function wristOf(p) {
  const { width: w, height: h, data } = p
  let yMax = 0
  for (let y = h - 1; y >= 0 && !yMax; y--) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 128) { yMax = y; break }
  let sx = 0, n = 0
  for (let y = Math.max(0, yMax - 6); y <= yMax; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 128) { sx += x; n++ }
  return [{ x: n ? sx / n : w / 2, y: yMax, r: 6 }]
}

/** The brass rivets already painted on a piece (the legs come assembled): gold, round, top to bottom. */
function goldRivets(p, { minArea = 25, maxArea = 1400 } = {}) {
  const { width: w, height: h, data } = p
  const gold = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], a = data[i * 4 + 3]
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b)
    if (a > 200 && mx > 0 && (mx - mn) / mx > 0.42 && r > g && g > b && r > 120 && (g - b) > 25) gold[i] = 1
  }
  // a rivet shows as a few gold fragments (the ring, the glints): gather the ones that are close together
  const { list } = components(gold, w, h, minArea)
  const groups = []
  for (const c of list.filter((c) => c.area <= maxArea)) {
    const x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2
    const g = groups.find((q) => Math.hypot(q.x - x, q.y - y) < 26)
    if (g) { g.x = (g.x * g.n + x) / (g.n + 1); g.y = (g.y * g.n + y) / (g.n + 1); g.n++ } else groups.push({ x, y, n: 1 })
  }
  return groups.map((g) => ({ x: g.x, y: g.y, r: 8 })).sort((a, b) => a.y - b.y)
}

/** The punched holes (grey where the background showed through): made really transparent, and where they are, top to bottom. */
function punchHoles(p, { minArea = 18, maxArea = 700 } = {}) {
  const { width: w, height: h, data } = p
  const grey = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], a = data[i * 4 + 3]
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b)
    const l = 0.299 * r + 0.587 * g + 0.114 * b
    if (a > 200 && (mx === 0 ? 0 : (mx - mn) / mx) < 0.14 && l > 30 && l < 205) grey[i] = 1
  }
  const { label, list } = components(grey, w, h, minArea)
  const holes = []
  for (const c of list) {
    if (c.area > maxArea) continue
    // a hole is roundish: its box is about as wide as it is tall, and it is mostly full
    const bw = c.x1 - c.x0, bh = c.y1 - c.y0
    if (bw / bh < 0.6 || bw / bh > 1.7 || c.area < 0.55 * bw * bh) continue
    holes.push({ x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2, r: (bw + bh) / 4 })
    for (let y = c.y0 - 1; y <= c.y1; y++) for (let x = c.x0 - 1; x <= c.x1; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue
      const i = y * w + x
      if (label[i] === c.id || grey[i]) data[i * 4 + 3] = 0
    }
  }
  return holes.sort((a, b) => a.y - b.y)
}
const cut = (sheet, c, opts) => cutOut(sheet.img, sheet.label, c.id, c, opts)

// --- the body sheet: hair, collar, blouse, sleeves, forearms
{
  const s = sheetOf('body')
  const find = (x, y) => s.list.filter((c) => x >= c.x0 && x < c.x1 && y >= c.y0 && y < c.y1).sort((a, b) => a.area - b.area)[0]
  save('hair-front', trim(cut(s, find(330, 230))))
  save('hair-back', trim(cut(s, find(640, 200))))
  save('hairpin', trim(cut(s, find(785, 170), { open: 0 })))
  save('collar', trim(cut(s, find(150, 460))))
  save('blouse', trim(cut(s, find(430, 560))))
  for (const [name, x, y] of [['sleeve-L', 115, 680], ['sleeve-R', 225, 680], ['forearm-L', 110, 870], ['forearm-R', 232, 870]]) {
    const p = dropDark(trim(cut(s, find(x, y))), 0.62)
    save(name, p, anchors(name))
  }
}

// --- the vest, from the large picture that already has a transparent background
{
  const v = read(SHEETS.vest)
  save('vest', fitWidth(trim(v), 420))
}

// --- the lower sheet: skirt, legs and shoes
{
  const s = sheetOf('lower')
  const strips = pieces(s, (c) => c.area > 20000 && c.y0 < 120 && c.y1 < 540, (a, b) => cx(a) - cx(b))
  if (strips.length !== 7) throw new Error('expected 7 skirt pieces, found ' + strips.length)
  const names = ['skirt-1', 'skirt-2', 'skirt-3', 'skirt-center', 'skirt-5', 'skirt-6', 'skirt-7']
  // only the whole skirt (the fourth) is used; the six narrow strips on the sheet are not (the lining is cut from the whole skirt's picture)
  strips.forEach((c, i) => { if (i === 3) save(names[i], fitWidth(trim(cut(s, c)), 360)) })
  const legs = pieces(s, (c) => c.area > 20000 && c.y0 > 530 && c.y0 < 580, (a, b) => cx(a) - cx(b))
  const shoes = pieces(s, (c) => c.area > 5000 && c.y0 > 990, (a, b) => cx(a) - cx(b))
  if (legs.length !== 2 || shoes.length !== 2) throw new Error('expected 2 legs and 2 shoes')
  for (const [side, c] of [['L', legs[0]], ['R', legs[1]]]) {
    const p = dropDark(trim(cut(s, c)), 0.4)
    const holes = goldRivets(p)
    if (holes.length !== 3) throw new Error('leg ' + side + ': expected 3 rivet holes, found ' + holes.length)
    const knee = Math.round(holes[1].y)
    // the thigh down a little past the knee rivet, the shin up a little above it: they overlap, as the paper pieces do
    const thigh = crop(p, 0, 0, p.width, Math.min(p.height, knee + 9))
    const shin = crop(p, 0, Math.max(0, knee - 9), p.width, p.height)
    save('thigh-' + side, thigh, [holes[0], holes[1]])
    save('shin-' + side, shin, [{ ...holes[1], y: holes[1].y - (knee - 9) }, { ...holes[2], y: holes[2].y - (knee - 9) }])
  }
  for (const [side, c] of [['L', shoes[0]], ['R', shoes[1]]]) {
    const p = dropDark(trim(cut(s, c)), 0.45)
    save('shoe-' + side, p, anchors('shoe-' + side))
  }
}

// --- the hands: four poses, left and right
{
  const s = sheetOf('hands')
  const hs = pieces(s, (c) => c.area > 10000, (a, b) => (Math.abs(cy(a) - cy(b)) > 60 ? cy(a) - cy(b) : cx(a) - cx(b)))
  if (hs.length !== 8) throw new Error('expected 8 hands, found ' + hs.length)
  const poses = ['relaxed', 'open', 'point', 'hold']
  hs.forEach((c, i) => {
    const p = dropDark(trim(cut(s, c)), 0.7)
    save(`hand-${poses[i >> 1]}-${i % 2 === 0 ? 'L' : 'R'}`, p, wristOf(p))
  })
}

// --- the faces. Every face is cut to the same width, with the same top, and with the SAME OUTLINE: the blink sheet's faces have a whole,
// natural chin (the others came with a neck tab), so that outline is taken from one of them and laid over all the rest. One face then
// swaps for another, or fades into it, without the head changing shape.
const FACE_W = 256
const faceOnly = (p) => {
  const f = trim(p)
  return resize(f, FACE_W, Math.round((f.height * FACE_W) / f.width))
}
const rowWidths = (p) => {
  const out = []
  for (let y = 0; y < p.height; y++) {
    let n = 0
    for (let x = 0; x < p.width; x++) if (p.data[(y * p.width + x) * 4 + 3] > 128) n++
    out.push(n)
  }
  return out
}
const rowCentre = (p, y) => {
  let s = 0, n = 0
  for (let x = 0; x < p.width; x++) if (p.data[(y * p.width + x) * 4 + 3] > 128) { s += x; n++ }
  return n ? s / n : p.width / 2
}
const topRow = (p) => {
  const w = rowWidths(p)
  return w.findIndex((n) => n > 3)
}
/** The chin: the row, below the widest part, where the face has narrowed to under 29% of its widest. The same landmark on every face, with or without a neck tab. */
const chinRowOf = (p) => {
  const w = rowWidths(p)
  const mx = Math.max(...w)
  for (let y = w.indexOf(mx); y < w.length; y++) if (w[y] < 0.29 * mx) return y
  return w.length - 1
}

/**
 * Lines a face up with the master by the parts of a face that do not move with an expression (the nose and the skin round it), once the head
 * and chin are on the master's. Two faces of one character drawn separately differ by a few pixels in where the nose sits on the head; lined
 * up head to chin alone, the whole face seemed to jump by that much when one faded into another. Moves the picture, in place.
 */
function nudge(out, master) {
  const w = out.width, h = out.height
  const y0 = Math.round(h * 0.46), y1 = Math.round(h * 0.66), x0 = Math.round(w * 0.4), x1 = Math.round(w * 0.6)
  const lum = (p, x, y) => { const i = (y * w + x) * 4; return 0.299 * p.data[i] + 0.587 * p.data[i + 1] + 0.114 * p.data[i + 2] }
  let best = [0, 0], bestCost = Infinity
  for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) {
    let sa = 0, sb = 0, n = 0
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { sa += lum(out, x - dx, y - dy); sb += lum(master, x, y); n++ }
    const ma = sa / n, mb = sb / n
    let cost = 0
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const d = lum(out, x - dx, y - dy) - ma - (lum(master, x, y) - mb); cost += d * d }
    if (cost < bestCost) { bestCost = cost; best = [dx, dy] }
  }
  nudges.push(best)
  const [dx, dy] = best
  if (!dx && !dy) return
  const copy = Buffer.from(out.data)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = x - dx, sy = y - dy, o = (y * w + x) * 4
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) { out.data[o + 3] = 0; continue }
    const s = (sy * w + sx) * 4
    out.data[o] = copy[s]; out.data[o + 1] = copy[s + 1]; out.data[o + 2] = copy[s + 2]; out.data[o + 3] = copy[s + 3]
  }
}
const nudges = []

/**
 * Registers a face to the master: stretched up and down so that the top of the head and the chin fall on the master's, moved sideways to
 * the master's centre, and given the master's outline. Faces drawn by hand, or by a generator, differ by a few percent in how long the head
 * is and where the eyes and mouth sit on it; lined up by their top alone, the features jumped by up to twenty pixels from one face to the
 * next. Lined up head to chin they move only as much as the expression itself moves them.
 */
function register(p, master) {
  const tp = topRow(p), cp = chinRowOf(p), tm = topRow(master), cm = chinRowOf(master)
  const w = master.width, h = master.height
  const midP = [Math.round(tp + 0.55 * (cp - tp)), Math.round(tp + 0.8 * (cp - tp))]
  const midM = [Math.round(tm + 0.55 * (cm - tm)), Math.round(tm + 0.8 * (cm - tm))]
  let cxP = 0, cxM = 0, n = 0
  for (let k = 0; k < 8; k++) {
    cxP += rowCentre(p, Math.round(midP[0] + ((midP[1] - midP[0]) * k) / 7))
    cxM += rowCentre(master, Math.round(midM[0] + ((midM[1] - midM[0]) * k) / 7))
    n++
  }
  const dx = (cxM - cxP) / n
  const out = { width: w, height: h, data: Buffer.alloc(w * h * 4) }
  const rowFor = (y) => (y < tm ? tp + (y - tm) : y > cm ? cp + (y - cm) : tp + ((y - tm) * (cp - tp)) / (cm - tm))
  for (let y = 0; y < h; y++) {
    const ys = rowFor(y)
    for (let x = 0; x < w; x++) {
      const xs = x - dx
      // bilinear, premultiplied
      const x0 = Math.floor(xs), y0 = Math.floor(ys), fx = xs - x0, fy = ys - y0
      let r = 0, g = 0, b = 0, a = 0
      for (const [ox, oy, wt] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
        const xx = x0 + ox, yy = y0 + oy
        if (xx < 0 || yy < 0 || xx >= p.width || yy >= p.height || wt <= 0) continue
        const i = (yy * p.width + xx) * 4
        const al = (p.data[i + 3] / 255) * wt
        r += p.data[i] * al; g += p.data[i + 1] * al; b += p.data[i + 2] * al; a += al
      }
      const o = (y * w + x) * 4
      if (a > 0) { out.data[o] = r / a; out.data[o + 1] = g / a; out.data[o + 2] = b / a }
      out.data[o + 3] = Math.round(a * 255)
    }
  }
  nudge(out, master)
  // skin colour out past the face's own edge (the master's outline may reach a little further), then the master's outline
  bleed(out, 16)
  for (let i = 0; i < w * h; i++) out.data[i * 4 + 3] = master.data[i * 4 + 3]
  keepHead(out, master)
  return out
}

/** 0 to 1, smoothly: 1 inside the rectangle, falling to 0 at `feather` pixels outside it (rounded corners). */
function softBox(x, y, x0, y0, x1, y1, feather, radius = 0) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 - radius, hy = (y1 - y0) / 2 - radius
  const dx = Math.max(0, Math.abs(x - cx) - hx), dy = Math.max(0, Math.abs(y - cy) - hy)
  const d = Math.hypot(dx, dy) - radius
  const u = Math.min(1, Math.max(0, 1 - d / feather))
  return u * u * (3 - 2 * u)
}

/**
 * The head is the same head in every face. Only the brows, the eyes, the nose, the cheeks and the mouth change with a mood; the outline,
 * the ears, the forehead and the edge of the cheeks and jaw are the master's, copied over, so that when one face fades into another the
 * edge does not shimmer, no stray hair colour from a source picture shows on the skin, and nothing but the expression moves.
 */
function keepHead(out, master) {
  const w = out.width, h = out.height
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4
    if (master.data[o + 3] === 0) continue
    const px = x / w * 256, py = y / h * 264 // in the master's own pixels
    const wt = Math.max(softBox(px, py, 42, 90, 214, 242, 22, 26), softBox(px, py, 26, 90, 230, 116, 16, 6))
    for (let c = 0; c < 3; c++) out.data[o + c] = master.data[o + c] * (1 - wt) + out.data[o + c] * wt
  }
}

// the blink sheet first: its faces are the master
{
  const s = sheetOf('blink')
  const fs = pieces(s, (c) => c.area > 40000, (a, b) => cx(a) - cx(b))
  if (fs.length !== 5) throw new Error('expected 5 blink faces, found ' + fs.length)
  // the open-eyed face is the master; the other four are registered to it like all the rest
  save('blink-0', faceOnly(trim(cut(s, fs[0], { open: 0 }))))
  const m0 = parts['blink-0']
  // the other four are the eyes closing. They are kept only as strips across the eyes (the lids and what is round them), to lay over whichever
  // face is showing: the mouth and the brows then stay as the mood has them, and she blinks in every mood
  const LID = { x0: 22, y0: 112, x1: 234, y1: 176 }
  fs.slice(1).forEach((c, i) => {
    const f = register(faceOnly(trim(cut(s, c, { open: 0 }))), m0)
    const sw = LID.x1 - LID.x0, sh = LID.y1 - LID.y0
    const strip = { width: sw, height: sh, data: Buffer.alloc(sw * sh * 4) }
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const o = (y * sw + x) * 4, q = ((y + LID.y0) * f.width + x + LID.x0) * 4
      strip.data[o] = f.data[q]; strip.data[o + 1] = f.data[q + 1]; strip.data[o + 2] = f.data[q + 2]
      // across the eyes in full, fading away at the top (under the brows), the bottom (the cheeks) and the two ends
      const wt = softBox(x + LID.x0, y + LID.y0, 36, 121, 220, 163, 12, 8) * Math.min(1, f.data[q + 3] / 255 * 4)
      strip.data[o + 3] = Math.round(255 * wt)
    }
    save('lids-' + (i + 1), strip)
    manifest['lids-' + (i + 1)].at = [LID.x0, LID.y0]
  })
}
const master = parts['blink-0']
const conformed = (p) => register(faceOnly(p), master)
{
  const s = sheetOf('faces')
  const fs = pieces(s, (c) => c.area > 40000, (a, b) => (Math.abs(cy(a) - cy(b)) > 100 ? cy(a) - cy(b) : cx(a) - cx(b)))
  if (fs.length !== 6) throw new Error('expected 6 faces, found ' + fs.length)
  const names = ['gentleSmile', 'surprise', 'delight', 'curious', 'thoughtful', 'reading']
  fs.forEach((c, i) => save('face-' + names[i], conformed(trim(cut(s, c, { open: 0 })))))
}
// the mouth-stage faces: from a gentle smile to a wide-eyed "oh", five frames
{
  const s = sheetOf('mouths')
  const fs = pieces(s, (c) => c.area > 40000, (a, b) => cx(a) - cx(b))
  if (fs.length !== 5) throw new Error('expected 5 mouth-stage faces, found ' + fs.length)
  // the first is the gentle smile again (already the base face), so only the four stages after it are kept
  fs.forEach((c, i) => { if (i > 0) save('mouth-' + i, conformed(trim(cut(s, c, { open: 0 })))) })
}
// the gaze-and-brow faces: from a gentle smile to a raised brow and a sideways glance. Two pairs on this sheet touch, so they are split
{
  const s = sheetOf('gaze')
  const W = s.img.width
  const split = (c, estX) => {
    let best = estX, bestN = Infinity
    for (let x = estX - 30; x <= estX + 30; x++) {
      let n = 0
      for (let y = c.y0; y < c.y1; y++) if (s.label[y * W + x] === c.id) n++
      if (n < bestN) { bestN = n; best = x }
    }
    const idB = 1000000 + c.id
    for (let y = c.y0; y < c.y1; y++) for (let x = best; x < c.x1; x++) if (s.label[y * W + x] === c.id) s.label[y * W + x] = idB
    return [{ ...c, x1: best }, { id: idB, x0: best, x1: c.x1, y0: c.y0, y1: c.y1 }]
  }
  const big = pieces(s, (c) => c.area > 40000, (a, b) => cx(a) - cx(b))
  const out = []
  for (const c of big) {
    if (c.x1 - c.x0 > 400) out.push(...split(c, c.x0 + Math.round((c.x1 - c.x0) / 2)))
    else out.push(c)
  }
  out.sort((a, b) => a.x0 - b.x0)
  if (out.length !== 5) throw new Error('expected 5 gaze faces, found ' + out.length)
  // as with the mouth stages, the first is the gentle smile again
  out.forEach((c, i) => { if (i > 0) save('gaze-' + i, conformed(trim(cut(s, c, { open: 0 })))) })
}

// where the eye line falls on the faces (they all share the same top and width): the middle of the dark liner, from the master face
{
  const p = master
  let sy = 0, n = 0
  for (let y = Math.round(p.height * 0.34); y < Math.round(p.height * 0.62); y++) for (let x = 0; x < p.width; x++) {
    const i = (y * p.width + x) * 4
    if (p.data[i + 3] > 200 && 0.299 * p.data[i] + 0.587 * p.data[i + 1] + 0.114 * p.data[i + 2] < 50) { sy += y; n++ }
  }
  manifest['blink-0'].eyeY = n ? sy / n : p.height * 0.5
  console.log('eye line at', manifest['blink-0'].eyeY.toFixed(1), 'of', p.height)
}
// the smile-stage faces, on a transparent background (so they are cut by their own alpha, which is cleaner than any guess): a gentle smile
// widening to an open smile and a laugh. Two rows of three. The last carries the generator's white sparkle mark on its cheek, which is erased.
{
  const img = read(SHEETS.smiles)
  const { width: w, height: h, data } = img
  const m = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) m[i] = data[i * 4 + 3] > 128 ? 1 : 0
  const { list } = components(m, w, h, 5000)
  const fs = list.filter((c) => c.area > 40000).sort((a, b) => (Math.abs(cy(a) - cy(b)) > 150 ? cy(a) - cy(b) : cx(a) - cx(b)))
  if (fs.length !== 6) throw new Error('expected 6 smile faces, found ' + fs.length)
  fs.forEach((c, i) => {
    const p = trim(crop(img, c.x0, c.y0, c.x1, c.y1))
    if (i === 5) {
      // the generator's sparkle: a translucent pale star on the right cheek that straddles the jaw. Where it hangs outside the face it is
      // simply erased; where it lies on the skin, the other cheek (the face is nearly symmetric) is painted over it, blended at the edge.
      const cx = 0.776 * p.width, cy = 0.726 * p.height, R = 0.105 * p.width
      for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
        const d = Math.hypot(x - cx, y - cy)
        if (d > R) continue
        const o = (y * p.width + x) * 4, q = (y * p.width + (p.width - 1 - x)) * 4
        if (p.data[o + 3] < 250) { p.data[o + 3] = 0; continue }
        const wt = Math.min(1, (R - d) / (R * 0.35))
        if (p.data[q + 3] < 250) continue
        for (let c = 0; c < 3; c++) p.data[o + c] = p.data[o + c] * (1 - wt) + p.data[q + c] * wt
      }
    }
    save('smile-' + i, conformed(p))
  })
  // the laugh is the delighted face
  save('face-delight', parts['smile-5'])
  delete parts['smile-5']
  delete manifest['smile-5']
  rmSync(join(OUT, 'smile-5.png'), { force: true })
}

// the inner-leg garment: a fitted panel for each leg, under the pleated skirt (the picture already has a transparent background)
{
  const img = read(SHEETS.legwear)
  const { width: w, height: h, data } = img
  const m = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) m[i] = data[i * 4 + 3] > 128 ? 1 : 0
  const { list } = components(m, w, h, 5000)
  const two = list.filter((c) => c.area > 50000).sort((a, b) => a.x0 - b.x0)
  if (two.length !== 2) throw new Error('expected 2 leg garment panels, found ' + two.length)
  two.forEach((c, i) => save('legwear-' + (i === 0 ? 'L' : 'R'), fitHeight(trim(crop(img, c.x0, c.y0, c.x1, c.y1)), 560)))
}

writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1))

// --- a contact sheet, to check the cut by eye
{
  const names = Object.keys(parts)
  const cell = 230
  const cols = 8
  const rows = Math.ceil(names.length / cols)
  const sheet = { width: cols * cell, height: rows * cell, data: Buffer.alloc(cols * cell * rows * cell * 4) }
  for (let i = 0; i < sheet.data.length; i += 4) { const px = (i / 4) % sheet.width, py = ((i / 4) / sheet.width) | 0; const c = ((px >> 4) + (py >> 4)) & 1 ? 52 : 70; sheet.data[i] = sheet.data[i + 1] = sheet.data[i + 2] = c; sheet.data[i + 3] = 255 }
  names.forEach((n, i) => {
    let p = parts[n]
    const k = Math.min((cell - 12) / p.width, (cell - 12) / p.height, 1)
    if (k < 1) p = resize(p, Math.max(1, Math.round(p.width * k)), Math.max(1, Math.round(p.height * k)))
    const ox = (i % cols) * cell + ((cell - p.width) >> 1), oy = ((i / cols) | 0) * cell + ((cell - p.height) >> 1)
    for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
      const s = (y * p.width + x) * 4, d = ((oy + y) * sheet.width + ox + x) * 4, a = p.data[s + 3] / 255
      for (let c = 0; c < 3; c++) sheet.data[d + c] = p.data[s + c] * a + sheet.data[d + c] * (1 - a)
    }
  })
  writeFileSync(join(process.env.TEMP ?? '.', 'ismerie', 'contact.png'), encodePng(sheet))
}
console.log(Object.entries(manifest).map(([k, v]) => `${k} ${v.w}x${v.h}`).join('\n'))
