// What the stage costs to draw, measured on the live scene in a real browser (a real graphics card if there is one, else software).
// Limits sit a little above what it measures now; see docs/ARCHITECTURE_AND_ROADMAP.md for what the numbers mean.
import { sleep, withStage } from './stage.mjs'

const measure = (page, seconds = 4) =>
  page.eval(`(async () => {
    const gl = window.__gl; gl.info.autoReset = false; gl.info.reset(); let ticks = 0; const t0 = performance.now()
    await new Promise((res) => { const f = () => { ticks++; if (performance.now() - t0 < ${seconds * 1000}) requestAnimationFrame(f); else res() }; requestAnimationFrame(f) })
    const o = { fps: ticks / ((performance.now() - t0) / 1000), calls: gl.info.render.calls / ticks, triangles: gl.info.render.triangles / ticks }
    gl.info.autoReset = true; return o })()`)

await withStage({ name: 'perf' }, async ({ page, ok }) => {
  const stats = await page.eval(`window.__stats()`)
  const before = await page.metrics()
  const m = await measure(page)
  const after = await page.metrics()
  const scriptMs = ((after.ScriptDuration - before.ScriptDuration) / (m.fps * 4)) * 1000
  console.log(`  measured: ${m.fps.toFixed(0)} fps, ${m.calls.toFixed(0)} draw calls and ${(m.triangles / 1000).toFixed(0)}k triangles a frame, ${scriptMs.toFixed(1)} ms of script a frame, ${stats.meshes} meshes, ${stats.materials} materials, ${stats.textureMB} MB of textures`)
  ok(m.fps >= 30, `at least 30 frames a second (${m.fps.toFixed(0)})`)
  ok(scriptMs <= 25, `at most 25 ms of script per frame, so a 40 fps machine has room (${scriptMs.toFixed(1)} ms; about 10 ms when last measured)`)
  ok(m.calls <= 1000, `at most 1,000 draw calls a frame on average (${m.calls.toFixed(0)}; it was 1,930 before the still parts were merged)`)
  ok(m.triangles <= 520_000, `at most 520k triangles a frame including the shadow pass (${(m.triangles / 1000).toFixed(0)}k)`)
  ok(stats.meshes <= 420, `at most 420 meshes in the scene (${stats.meshes}; it was 584)`)
  ok(stats.materials <= 320, `at most 320 materials (${stats.materials}; it was 1,100)`)
  ok(stats.geometries <= 420, `at most 420 geometries (${stats.geometries})`)
  ok(stats.textureMB <= 100, `at most 100 MB of graphics memory in textures (${stats.textureMB} MB; the design budget is 250)`)
  ok(stats.texturePictures <= 40, `the textures are shared: ${stats.textureObjects} texture objects are ${stats.texturePictures} pictures`)

  // the shadow map is redrawn on paper steps only, so the average frame is lighter than one that redraws it every time
  await page.eval(`window.__gl.shadowMap.autoUpdate = true`)
  const every = await measure(page, 2)
  await page.eval(`window.__gl.shadowMap.autoUpdate = false`)
  ok(every.calls > m.calls * 1.15, `redrawing the shadow only on paper steps saves work (${m.calls.toFixed(0)} calls a frame, against ${every.calls.toFixed(0)} if it were redrawn every frame)`)
  await sleep(100)
})

// the low tier must be lighter, not heavier
await withStage({ name: 'perf-low', query: '?q=low' }, async ({ page, ok }) => {
  const m = await measure(page, 3)
  ok(m.calls <= 1000 && m.fps >= 30, `the low tier draws no more than the high one (${m.calls.toFixed(0)} calls, ${m.fps.toFixed(0)} fps)`)
  ok(await page.eval(`window.__quality.getState().tier === 'low' && window.__quality.getState().choice === 'low'`), 'an address with ?q=low fixes the low tier')
})
