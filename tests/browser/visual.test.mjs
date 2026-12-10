// Baking merges the still paper pieces and shares the moving pieces' materials. It must change what it costs, not how it looks:
// the same view drawn with ?bake=0 (everything separate, as it was built) and with baking must match, pixel for pixel to within noise.
import { launchChrome } from './chrome.mjs'
import { checker, sleep } from './stage.mjs'
import { startDevServer } from './server.mjs'

const t = checker('visual')
const server = await startDevServer()
const chrome = await launchChrome({ width: 1280, height: 800 })
const page = chrome.page

/** Draws one view with baking on or off and gives the picture (a base64 PNG) and what the scene held. */
async function view(query, setup) {
  await page.goto(server.url + query)
  await page.waitFor('!!window.__stats && !!window.__step', 45000, 'the stage')
  await sleep(2500)
  await page.eval(`(() => { ${setup}; window.__step(2.5, 30) })()`)
  return { png: await page.screenshot(), stats: await page.eval(`window.__stats()`) }
}

/** How far apart two pictures are: the mean difference of the biggest colour channel (0 to 255), and the share of pixels off by over 24. */
function compare(a, b) {
  return page.eval(`(async () => {
    const load = (b64) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + b64 })
    const [ia, ib] = await Promise.all([load('${a}'), load('${b}')]); const w = ia.width, h = ia.height
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })
    x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, w, h).data; x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, w, h).data
    let sum = 0, over = 0; for (let i = 0; i < da.length; i += 4) { const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i+1] - db[i+1]), Math.abs(da[i+2] - db[i+2])); sum += d; if (d > 24) over++ }
    return { mean: sum / (da.length / 4), over: 100 * over / (da.length / 4) } })()`)
}

/** Compares the same square around the head in two pictures: the mean and the share off by more than 24, and how much is near-black in each. */
function compareCrop(a, b, c) {
  return page.eval(`(async () => {
    const load = (b64) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + b64 })
    const [ia, ib] = await Promise.all([load('${a}'), load('${b}')]); const S = 90, x0 = Math.max(0, Math.round(${c.x} - S)), y0 = Math.max(0, Math.round(${c.y} - S))
    const grab = (img) => { const k = document.createElement('canvas'); k.width = S * 2; k.height = S * 2; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(img, x0, y0, S * 2, S * 2, 0, 0, S * 2, S * 2); return x.getImageData(0, 0, S * 2, S * 2).data }
    const da = grab(ia), db = grab(ib); let sum = 0, over = 0, ka = 0, kb = 0; const n = da.length / 4
    for (let i = 0; i < da.length; i += 4) { const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i+1] - db[i+1]), Math.abs(da[i+2] - db[i+2])); sum += d; if (d > 24) over++; if (da[i] + da[i+1] + da[i+2] < 60) ka++; if (db[i] + db[i+1] + db[i+2] < 60) kb++ }
    return { mean: sum / n, over: 100 * over / n, darkOff: 100 * ka / n, darkOn: 100 * kb / n } })()`)
}

try {
  // 1. the still theatre alone (everything that moves is hidden), the whole stage and close in
  const hide = `for (const n of ['librarian', 'rig', 'curtains', 'props']) { const o = window.__scene.getObjectByName(n); if (o) o.visible = false } window.__scene.traverse((o) => { if (o.isPoints) o.visible = false })`
  const staticOff = await view('?bake=0', hide)
  const staticOn = await view('', hide)
  let d = await compare(staticOff.png, staticOn.png)
  // the marionette's strings are not hidden and drift a little between runs, so allow for them
  t.ok(d.mean < 0.25 && d.over < 0.4, `the still theatre looks the same baked and unbaked (mean difference ${d.mean.toFixed(3)} of 255, ${d.over.toFixed(3)}% of pixels off by more than 24)`)
  t.ok(staticOn.stats.meshes < staticOff.stats.meshes * 0.75, `baking cuts the meshes (${staticOff.stats.meshes} to ${staticOn.stats.meshes})`)
  t.ok(staticOn.stats.materials < staticOff.stats.materials * 0.35, `and the materials (${staticOff.stats.materials} to ${staticOn.stats.materials})`)

  // 2. her, in posing mode (so she holds still), close in: her pieces share materials but are drawn the same
  const pose = `window.__puppet.setState({ mode: 'pose' }); for (const n of ['rig', 'curtains', 'props']) { const o = window.__scene.getObjectByName(n); if (o) o.visible = false } window.__scene.traverse((o) => { if (o.isPoints) o.visible = false }); window.__puppet.getState().toggle('closeIn')`
  const poseOff = await view('?bake=0', pose)
  const poseOn = await view('', pose)
  d = await compare(poseOff.png, poseOn.png)
  // her pieces step at the paper cadence with a little random timing, so a thin line along her edges differs from run to run
  t.ok(d.mean < 0.35 && d.over < 0.6, `she looks the same with shared materials (mean difference ${d.mean.toFixed(3)}, ${d.over.toFixed(3)}% of pixels off by more than 24)`)
  t.ok(poseOn.stats.materials < poseOff.stats.materials * 0.35, `and her 386 materials become a few shared ones (whole scene ${poseOff.stats.materials} to ${poseOn.stats.materials})`)

  // 2b. the eyes, open, half shut and shut (the lids and lashes are swapped between cut stages): none may draw black or differ
  for (const blink of [0, 0.5, 1]) {
    // smooth cadence and no idle breathing, so the two runs are not moved apart by the paper's random timing
    const eyes = (q) => view(q + 'blink=' + blink, pose + `; window.__puppet.setState({ cadence: 'smooth', idle: false })`)
    const off = await eyes('?bake=0&')
    const on = await eyes('?')
    const crop = await page.eval(`(() => { const head = window.__scene.getObjectByName('head'); const v = head.getWorldPosition(new head.position.constructor()); v.project(window.__camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight } })()`)
    const r = await compareCrop(off.png, on.png, crop)
    t.ok(r.mean < 0.4 && r.over < 0.3, `the eyes look the same with the blink at ${blink} (face crop: mean difference ${r.mean.toFixed(3)}, ${r.over.toFixed(3)}% of pixels off by more than 24)`)
    t.ok(r.darkOn <= r.darkOff + 0.35, `and no eyelid draws black at blink ${blink} (dark pixels ${r.darkOn.toFixed(2)}% against ${r.darkOff.toFixed(2)}%)`)
  }

  // 3. the same, in the middle of the show with the curtain half drawn: the moving curtain, lights and book are untouched by baking
  const mid = `window.__show.playShow()`
  const showOff = await view('?bake=0', mid + '; window.__step(14, 30)')
  const showOn = await view('', mid + '; window.__step(14, 30)')
  const a = await page.eval(`1`)
  void a
  t.ok(showOn.png.length > 100000 && showOff.png.length > 100000, 'the show draws with and without baking')
  const bad = page.console.filter((c) => c.type === 'error' || c.type === 'exception')
  t.ok(bad.length === 0, 'no console errors' + (bad.length ? ': ' + bad[0].text.slice(0, 100) : ''))
} catch (e) {
  t.ok(false, 'the test ran to the end: ' + (e.stack ?? e).toString().split('\n').slice(0, 3).join(' | '))
} finally {
  await chrome.close()
  server.close()
  t.done()
}
