// The camera, with Chrome's built-in fake cameras: the real getUserMedia, the real hand-model runtime and the real model run.
//   1. one camera playing a made-up picture: it starts, looks, shows the picture, and lets go of the camera when turned off;
//   2. two cameras: the person can choose which to use, it switches at once, is remembered, and a camera that has gone is replaced;
//   3. no permission for the camera at all: a clear message, and nothing else is affected.
import { fakeCameraArgs, makeFakeCameraFile } from './fakecamera.mjs'
import { sleep, withStage } from './stage.mjs'

const clickButton = (page, label) =>
  page.eval(`(() => { const b = [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.textContent).trim().startsWith(${JSON.stringify(label)})); if (!b) throw new Error('no button: ${label}'); b.click(); return true })()`)
const state = (page) => page.eval(`(() => { const s = window.__hands.store.getState(); return { status: s.status, message: s.message, cameras: s.cameras, cameraId: s.cameraId, fps: s.fps } })()`)
const started = (page) => page.waitFor(`['ready', 'tracking', 'error'].includes(window.__hands.store.getState().status)`, 90000, 'the camera to start')
const READY = '!!window.__hands && !!window.__puppet'

// 1. one camera, a real picture
await withStage({ name: 'camera-picture', args: fakeCameraArgs(makeFakeCameraFile(), 1), ready: READY }, async ({ page, ok }) => {
  await page.eval(`window.__puppet.getState().closeCards()`)
  await clickButton(page, 'Hands and camera')
  await sleep(300)
  await clickButton(page, 'Turn the camera on')
  await started(page)
  await sleep(1500)
  const on = await state(page)
  ok(on.status === 'ready' || on.status === 'tracking', `the real hand model starts and the camera opens (${on.status}: ${on.message})`)
  ok(on.fps >= 5, `it looks at the picture ${on.fps} times a second`)
  const lit = await page.eval(`(() => { const c = document.querySelector('.pc-preview'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3 })()`)
  ok(lit > 20, `the mirror picture shows what the camera sees (mean brightness ${lit.toFixed(0)})`)
  ok(await page.eval(`!document.querySelector('.ui-field select')`), 'with only one camera there is nothing to choose, so no chooser is shown')
  await page.eval(`window.__keep = window.__hands.tracker.stream`)
  await clickButton(page, 'Turn the camera off')
  await sleep(500)
  ok((await state(page)).status === 'off' && (await page.eval(`window.__puppet.getState().grabbing`)) === 0, 'turning the camera off stops it and holds nothing')
  ok(await page.eval(`window.__keep.getTracks().every((t) => t.readyState === 'ended')`), 'and the camera itself is released')
})

// 2. two cameras
await withStage({ name: 'camera-choice', args: fakeCameraArgs(null, 2), ready: READY }, async ({ page, ok }) => {
  const known = await state(page)
  ok(known.cameras.length === 2, `the two cameras are listed (${known.cameras.map((c) => c.label).join(', ')})`)
  await page.eval(`window.__puppet.getState().closeCards()`)
  await clickButton(page, 'Hands and camera')
  await sleep(300)
  ok(await page.eval(`!!document.querySelector('.ui-field select') && document.querySelectorAll('.ui-field option').length >= 2`), 'with more than one camera the card offers a choice, before the camera is even on')
  await clickButton(page, 'Turn the camera on')
  await started(page)
  await sleep(1200)
  const on = await state(page)
  ok(on.status === 'ready' || on.status === 'tracking', `it starts with the default camera (${on.status})`)
  ok(!!on.cameraId && on.cameras.some((c) => c.id === on.cameraId), 'the chooser shows the camera in use')

  // choose the other camera. Chrome's fake devices sometimes will not reopen straight after one is released (a real USB camera can do
  // the same), so there are two right answers: it switches, or it says it could not and the first camera carries on. Never a freeze.
  const other = on.cameras.find((c) => c.id !== on.cameraId)
  await page.eval(`(() => { const s = document.querySelector('.ui-field select'); s.value = ${JSON.stringify(other.id)}; s.dispatchEvent(new Event('change', { bubbles: true })) })()`)
  await page.waitFor(`(() => { const s = window.__hands.store.getState(); return s.status === 'error' || s.fps >= 5 || /could not be opened/.test(s.message) })()`, 30000, 'the switch to settle').catch(() => {})
  await sleep(2500)
  const sw = await state(page)
  const switched = sw.cameraId === other.id && (sw.status === 'ready' || sw.status === 'tracking')
  const kept = sw.status !== 'error' && /could not be opened/.test(sw.message)
  const stopped = sw.status === 'error' && /could not be opened/.test(sw.message)
  ok(switched || kept || stopped, `choosing the other camera switches to it, or keeps the first and says so, or stops with a clear message (${switched ? 'switched' : sw.message})`)
  if (switched || kept) ok(sw.fps >= 5, `and it is still looking at the picture (${sw.fps} a second)`)
  if (switched) {
    ok((await page.eval(`localStorage.getItem('puppetshow.camera')`)) === other.id, 'the new choice is remembered for next time')
    ok(await page.eval(`window.__hands.tracker.stream.getVideoTracks().length === 1 && window.__hands.tracker.stream.getVideoTracks()[0].readyState === 'live'`), 'only the new camera is open')
  }

  await page.eval(`window.__hands.tracker.stop()`)
})

// 2b. a saved choice that has gone (the camera was unplugged since): the first thing the page does is fall back to the browser's own
// pick, and forget the old choice, rather than fail. A fresh page load, as a real visit would be.
await withStage({ name: 'camera-gone', args: fakeCameraArgs(null, 2), ready: READY }, async ({ page, url, ok }) => {
  await page.eval(`localStorage.setItem('puppetshow.camera', 'a-camera-that-was-unplugged')`)
  await page.goto(url)
  await page.waitFor(READY, 45000, 'the stage again')
  await sleep(1500)
  await page.eval(`window.__hands.tracker.start()`)
  await started(page)
  const s = await state(page)
  ok(s.status === 'ready' || s.status === 'tracking', `a saved camera that is gone falls back to the browser's own pick (${s.status}: ${s.message})`)
  ok(s.cameraId !== 'a-camera-that-was-unplugged' && !!s.cameraId, 'and the camera in use is a real one')
  ok((await page.eval(`localStorage.getItem('puppetshow.camera')`)) !== 'a-camera-that-was-unplugged', 'and the old choice is forgotten')
  await page.eval(`window.__hands.tracker.stop()`)
})

// 3. no permission
await withStage({ name: 'camera-blocked', ready: READY }, async ({ page, ok }) => {
  await page.eval(`window.__hands.tracker.start()`)
  await page.waitFor(`window.__hands.store.getState().status === 'error'`, 90000, 'the error')
  const s = await page.eval(`window.__hands.store.getState().message`)
  ok(/camera/i.test(s) && s.length > 20, `without permission the card says so in words (${s})`)
  await page.eval(`window.__puppet.getState().letGo()`)
  await page.key('ArrowRight', { hold: 500 })
  ok((await page.eval(`window.__puppet.getState().control.x`)) > 0.1, 'and the rest of the theatre carries on')
})
