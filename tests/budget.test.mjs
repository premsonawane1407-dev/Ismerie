// The size budgets, checked against the built game in dist/ (tools/test.mjs builds it first).
// The numbers are what the game measures today with a little room; if a change pushes one over, the question is whether the change
// is worth it, and if it is, the budget (and docs/ARCHITECTURE_AND_ROADMAP.md) moves on purpose.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
let failed = 0
let passed = 0
const ok = (cond, msg) => {
  console.log((cond ? 'PASS ' : 'FAIL ') + msg)
  cond ? passed++ : failed++
}
const kb = (n) => Math.round(n / 1024)

if (!existsSync(join(dist, 'index.html'))) {
  console.log('FAIL there is no dist/ folder: build the game first (npm run build)')
  process.exit(1)
}

const html = readFileSync(join(dist, 'index.html'), 'utf8')
const assets = readdirSync(join(dist, 'assets'))
const size = (f) => {
  const buf = readFileSync(join(dist, 'assets', f))
  return { raw: buf.length, gz: gzipSync(buf).length }
}
const named = (prefix, ext = '.js') => assets.find((f) => f.startsWith(prefix + '-') && f.endsWith(ext))

// what the first page load fetches: the scripts and styles the page names, which pull in their imports
const first = new Set([...html.matchAll(/(?:src|href)="\/assets\/([^"]+)"/g)].map((m) => m[1]))
const entry = [...first].find((f) => f.startsWith('index-') && f.endsWith('.js'))
const seen = new Set(first)
const queue = [...first].filter((f) => f.endsWith('.js'))
while (queue.length) {
  const f = queue.pop()
  const src = readFileSync(join(dist, 'assets', f), 'utf8')
  // static imports only: a dynamic import() is fetched later, on demand
  for (const m of src.matchAll(/(?:^|[;}\n])\s*(?:import|export)\s[^'"]*?from\s*["']\.\/([^"']+\.js)["']/g)) {
    if (!seen.has(m[1])) {
      seen.add(m[1])
      queue.push(m[1])
    }
  }
}
const firstLoad = [...seen].map((f) => ({ f, ...size(f) }))
const firstGz = firstLoad.reduce((a, x) => a + x.gz, 0)
console.log('first load: ' + firstLoad.map((x) => `${x.f.split('-')[0]} ${kb(x.gz)} kB`).join(', ') + ` = ${kb(firstGz)} kB gzipped`)

ok(!!entry, 'the page loads one entry script')
ok(firstGz <= 600 * 1024, `the first page load is at most 600 kB gzipped (${kb(firstGz)} kB; design budget 25 MB for everything)`)
ok(!firstLoad.some((x) => x.f.startsWith('rapier')), 'the physics engine (4 MB) is not part of the first load')
ok(!firstLoad.some((x) => x.f.startsWith('vision_bundle')), 'the hand tracker is not part of the first load')

const limits = { index: [260, 80], three: [820, 210], r3f: [420, 130], react: [250, 80], rapier: [4500, 1800], vision_bundle: [170, 55] }
for (const [name, [rawKb, gzKb]] of Object.entries(limits)) {
  const f = named(name)
  if (!f) {
    ok(false, `the ${name} chunk exists`)
    continue
  }
  const s = size(f)
  ok(s.raw <= rawKb * 1024 && s.gz <= gzKb * 1024, `${name}: ${kb(s.raw)} kB, ${kb(s.gz)} kB gzipped (limits ${rawKb} and ${gzKb})`)
}

const css = assets.filter((f) => f.endsWith('.css')).reduce((a, f) => a + size(f).gz, 0)
ok(css <= 12 * 1024, `the styles are at most 12 kB gzipped (${kb(css)} kB)`)

// the hand tracker's files: present, and only fetched when the camera is turned on
const model = join(dist, 'mediapipe', 'hand_landmarker.task')
ok(existsSync(model) && statSync(model).size > 5e6 && statSync(model).size < 9e6, 'the hand model is in the build (about 7.8 MB)')
ok(existsSync(join(dist, 'mediapipe', 'wasm', 'vision_wasm_internal.wasm')), 'the hand tracker runtime is in the build')

// nothing from the private references folder may ever be in the build
const all = []
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) (e.isDirectory() ? walk(join(d, e.name)) : all.push(join(d, e.name)))
}
walk(dist)
ok(!all.some((f) => /reference|idea\.txt|lesgo|character appearance/i.test(f)), 'no reference file is in the build')
// the textured librarian's pictures (optional, fetched only when she is asked for) are counted apart from the game itself
const textured = all.filter((f) => /[\\/]ismerie[\\/]/.test(f))
const game = all.filter((f) => !textured.includes(f))
ok(game.length < 40, `the build is a small set of files (${game.length}, besides the textured pictures)`)
const texturedBytes = textured.reduce((a, f) => a + statSync(f).size, 0)
ok(texturedBytes < 6 * 1024 * 1024, `the textured librarian's pictures, if present, are under 6 MB (${textured.length} files, ${(texturedBytes / 1048576).toFixed(1)} MB)`)
ok(!game.some((f) => /ismerie/i.test(f) && !textured.includes(f)), 'and nothing else in the build mentions them')

console.log(`budget: ${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
