// The theatre in a real browser: it loads clean, draws, fits any window, recovers from a lost graphics context, takes the keyboard,
// plays its whole show, and takes a pinch from a (made-up) hand.
import { card, pictureStats, sleep, withStage } from './stage.mjs'

await withStage({ name: 'smoke' }, async ({ page, ok }) => {
  // loads clean
  const bad = page.console.filter((c) => c.type === 'error' || c.type === 'exception')
  ok(bad.length === 0, 'it loads with no errors in the console' + (bad.length ? ': ' + bad.map((b) => b.text.slice(0, 100)).join(' | ') : ''))
  ok(await page.eval(`!document.getElementById('boot')`), 'the "setting up the stage" note has gone once the stage is drawing')

  // draws
  const first = await pictureStats(page, await page.screenshot())
  ok(first.mean > 25 && first.litShare > 0.4 && first.colours > 200, `the canvas is not blank (mean ${first.mean.toFixed(0)}, lit ${(first.litShare * 100).toFixed(0)}%, ${first.colours} colours)`)

  // fits any window: the stage fills it, nothing scrolls sideways, the dock and every card stay on screen
  for (const [w, h] of [[1440, 900], [1024, 640], [768, 1024], [560, 760], [390, 844]]) {
    await page.viewport(w, h)
    await sleep(500)
    const fit = await page.eval(`(() => {
      const c = document.querySelector('canvas'); const r = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom } }
      const dock = r(document.querySelector('.pc-dock')); return { canvas: [c.clientWidth, c.clientHeight], win: [innerWidth, innerHeight], scrollW: document.scrollingElement.scrollWidth, dock }
    })()`)
    ok(Math.abs(fit.canvas[0] - w) <= 1 && Math.abs(fit.canvas[1] - h) <= 1, `${w}x${h}: the stage fills the window`)
    ok(fit.scrollW <= w, `${w}x${h}: nothing scrolls sideways`)
    ok(fit.dock.l >= 0 && fit.dock.r <= w + 0.5 && fit.dock.t >= 0 && fit.dock.b <= h + 0.5, `${w}x${h}: the dock is fully on screen`)
    for (const name of ['help', 'moves', 'show', 'hands']) {
      await card(page, name)
      await sleep(120)
      const box = await page.eval(`(() => { const e = document.querySelector('.pc-help, .pc-moves'); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom } })()`)
      ok(box && box.l >= -0.5 && box.t >= -0.5 && box.r <= w + 0.5 && box.b <= h + 0.5, `${w}x${h}: the ${name} card fits on screen`)
    }
    await card(page, null)
  }
  await page.viewport(1440, 900)
  await sleep(400)

  // the keyboard works the strings; Space lets go; Escape puts a card away
  await page.eval(`window.__puppet.getState().letGo()`)
  await sleep(300)
  const x0 = await page.eval(`window.__puppet.getState().control.x`)
  await page.key('ArrowRight', { hold: 700 })
  const x1 = await page.eval(`window.__puppet.getState().control.x`)
  ok(x1 - x0 > 0.15, `holding the right arrow moves the bar to the right (${x0.toFixed(2)} to ${x1.toFixed(2)})`)
  await page.key(' ')
  await sleep(150)
  ok(Math.abs(await page.eval(`window.__puppet.getState().control.x`)) < 0.01, 'Space lets go of the strings')
  await page.key('h')
  await sleep(150)
  ok(await page.eval(`!!document.querySelector('.pc-help')`), 'H opens the how-to-play card')
  await page.key('Escape')
  await sleep(150)
  ok(await page.eval(`!document.querySelector('.pc-help')`), 'Escape puts it away')

  // super close: B brings the camera right in on her (the whole puppet fills the view), and B again lets it go
  const camDist = () => page.eval(`(() => { const r = window.__scene.getObjectByName('librarian'); const p = r.getWorldPosition(new r.position.constructor()); return +window.__camera.position.distanceTo(p).toFixed(2) })()`)
  await page.eval(`window.__puppet.setState({ closeIn: false, superClose: false })`)
  await sleep(2200)
  const wide = await camDist()
  await page.key('b')
  await sleep(2400)
  const near = await camDist()
  const head = await page.eval(`(() => { const r = window.__scene.getObjectByName('librarian'); const v = r.getWorldPosition(new r.position.constructor()); v.y += 0.9; v.project(window.__camera); return { y: v.y, onScreen: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 } })()`)
  ok(near < wide * 0.55, `B comes right in on her (the camera goes from ${wide} m to ${near} m away)`)
  ok(head.onScreen, 'and her head is still in view')
  await page.key('b')
  await sleep(2400)
  ok((await camDist()) > near * 1.5, 'B again lets go of it')

  // the hand tracker's pipeline: a made-up pinch takes the bar, moves it, and lets go (no camera needed)
  const pinch = await page.eval(`(() => {
    const H = window.__hands, P = window.__puppet; H.store.setState({ status: 'ready' })
    const hand = (x, pinch) => ({ x, y: 0.5, size: 0.2, roll: 0, pinch }); let t = 0; const out = {}
    const feed = (fn, n) => { for (let i = 0; i < n; i++) { t += 1 / 30; H.tracker.inject([fn(i)], t) } }
    feed(() => hand(0.6, 0.9), 10); out.open = P.getState().grabbing
    feed(() => hand(0.6, 0.12), 10); out.pinched = P.getState().grabbing
    feed((i) => hand(0.6 + i * 0.01, 0.12), 30); out.x = P.getState().control.x
    feed(() => hand(0.9, 0.9), 12); out.released = P.getState().grabbing
    H.tracker.driver.releaseAll(); H.store.setState({ status: 'off', hands: 0, holdingBar: false }); return out })()`)
  ok(pinch.open === 0 && pinch.pinched === 1 && pinch.x > 0.15 && pinch.released === 0, `a pinch takes the bar, moves it and lets go (grabs ${pinch.open}/${pinch.pinched}/${pinch.released}, bar x ${pinch.x.toFixed(2)})`)
  await page.eval(`window.__puppet.getState().letGo()`)

  // the pinch meter shows what the camera sees of the hand, and calibration learns this hand's own pinch (made-up hands, no camera)
  await card(page, 'hands')
  await page.eval(`window.__hands.store.setState({ status: 'ready' })`)
  await sleep(300)
  const meter = await page.eval(`(async () => {
    const H = window.__hands; let t = 100; const out = {}; const paint = () => new Promise((r) => setTimeout(r, 150)); H.tracker.running = true
    const hand = (pinch, x = 0.6, y = 0.5) => ({ x, y, size: 0.2, roll: 0, pinch })
    const look = (fn, n) => { for (let i = 0; i < n; i++) { t += 1 / 30; H.tracker.inject([fn(i)], t) } }
    look(() => hand(0.62), 8); await paint(); out.openText = document.querySelector('.pc-pinch .pc-note').textContent; out.openNow = H.store.getState().pinch
    // a hand whose pinch only reaches 0.5 (and opens to 1.0): the built-in guess never grabs, calibration learns it
    look(() => hand(0.5), 8); out.grabbedBefore = window.__puppet.getState().grabbing
    H.tracker.calibrator.start(t); look(() => hand(0.5), 1); out.step1 = H.store.getState().calStep
    look(() => hand(0.5), 60); out.step2 = H.store.getState().calStep
    look(() => hand(1.0), 60); out.step3 = H.store.getState().calStep
    look((i) => hand(1.0, 0.6 + 0.3 * Math.sin(i / 8), 0.5 + 0.15 * Math.sin(i / 6)), 200)
    out.done = H.store.getState().calStep; out.limits = H.driver.pinchLimits
    look(() => hand(0.62), 10); look(() => hand(0.5), 10); out.grabbedAfter = window.__puppet.getState().grabbing; await paint()
    out.pinchedText = document.querySelector('.pc-pinch .pc-note').textContent
    look(() => hand(1.0), 10); out.released = window.__puppet.getState().grabbing
    H.tracker.driver.releaseAll(); H.tracker.running = false; H.store.setState({ status: 'off', hands: 0, holdingBar: false, pinch: null }); localStorage.removeItem('puppetshow.handcal'); H.driver.calib = { spanX: 0.6, spanY: 0.36 }
    return out })()`)
  ok(meter.openNow === 0.62 && /0\.62/.test(meter.openText) && /under 0\.36/.test(meter.openText), `the card shows the live gap and where it grabs (${meter.openText})`)
  ok(meter.grabbedBefore === 0, 'a hand that only closes to 0.50 does not grab under the built-in limits')
  ok(meter.step1 === 'pinch' && meter.step2 === 'spread' && meter.step3 === 'sweep' && meter.done === 'done', `calibration goes pinch, open, sweep, done (${meter.step1}, ${meter.step2}, ${meter.step3}, ${meter.done})`)
  ok(meter.limits.on > 0.5 && meter.limits.off > meter.limits.on, `it learns this hand's limits (grab under ${meter.limits.on.toFixed(2)}, let go over ${meter.limits.off.toFixed(2)})`)
  ok(meter.grabbedAfter === 1 && /holding the bar/.test(meter.pinchedText) && meter.released === 0, `after that the same hand takes hold, the card says so, and opening lets go (${meter.pinchedText})`)
  await card(page, null)
  await page.eval(`window.__puppet.getState().letGo()`)

  // the show runs from the curtain to "The End" and puts everything back
  await page.eval(`window.__show.playShow()`)
  await sleep(300)
  await page.eval(`window.__step(60, 30)`)
  const end = await page.eval(`(() => { const s = window.__show; return { mode: s.director.mode, curtain: s.stage.getState().curtain, house: s.stage.getState().house, spot: s.stage.getState().spot } })()`)
  ok(end.mode === 'done' && end.curtain === 0 && end.house === 1 && end.spot === 1, `the whole show plays and the stage is put back (${JSON.stringify(end)})`)
  await page.eval(`window.__puppet.getState().letGo(); window.__show.stopShow()`)
  await sleep(300)

  // context loss: the stage says so, comes back, and keeps drawing
  await page.eval(`(() => { const gl = window.__gl.getContext(); window.__lose = gl.getExtension('WEBGL_lose_context'); window.__lose.loseContext() })()`)
  await page.waitFor(`!!document.querySelector('.paper-note')`, 5000, 'the lost-context note')
  ok(true, 'a lost graphics context shows the "curtain stuck" note')
  await page.eval(`window.__lose.restoreContext()`)
  await page.waitFor(`!document.querySelector('.paper-note')`, 8000, 'the note to go')
  const f0 = await page.eval(`window.__gl.info.render.frame`)
  await sleep(1200)
  const f1 = await page.eval(`window.__gl.info.render.frame`)
  ok(f1 - f0 > 20, `after the context returns the stage keeps drawing (${f1 - f0} frames in 1.2 s)`)

  const late = page.console.filter((c) => c.type === 'exception')
  ok(late.length === 0, 'no uncaught exception in the whole run' + (late.length ? ': ' + late[0].text.slice(0, 120) : ''))
})
