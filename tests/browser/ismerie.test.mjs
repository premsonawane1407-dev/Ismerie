// The two designs of the librarian: the cut-paper one (the default) and the textured Ismerie, switchable at any time. The textured one's
// pictures are made from private reference sheets and are not part of the repository, so without them this test says so and passes.
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pictureStats, sleep, withStage } from './stage.mjs'

const here = dirname(fileURLToPath(import.meta.url))
if (!existsSync(join(here, '..', '..', 'public', 'ismerie', 'manifest.json'))) {
  console.log('SKIP the textured puppet\'s pictures are not installed (public/ismerie), so there is nothing to test')
  console.log('ismerie: 0 passed, 0 failed')
  process.exit(0)
}

const status = (page) => page.eval(`(({ look, status, message }) => ({ look, status, message }))(window.__look.getState())`)
const visible = (page) => page.eval(`({ paper: window.__scene.getObjectByName('librarian')?.visible, textured: window.__scene.getObjectByName('librarian-textured')?.visible })`)

await withStage({ name: 'ismerie', ready: '!!window.__look && !!window.__puppet && !!window.__step' }, async ({ page, url, ok }) => {
  // the paper one is the default, and the textured one costs nothing until asked for
  let s = await status(page)
  ok(s.look === 'paper' && s.status === 'idle', `the paper librarian is the default and the textured one is not fetched (${s.look}, ${s.status})`)
  ok((await visible(page)).textured === undefined, 'there is no textured librarian in the scene yet')

  // asking for her builds her, and shows her instead of the paper one
  await page.key('v')
  await page.waitFor(`window.__look.getState().status === 'ready'`, 30000, 'the textured librarian')
  await sleep(1200)
  let v = await visible(page)
  ok((await status(page)).look === 'textured' && v.textured === true && v.paper === false, `V switches to the textured librarian and hides the paper one (${JSON.stringify(v)})`)
  const shot = await pictureStats(page, await page.screenshot())
  ok(shot.mean > 25 && shot.colours > 200, 'the stage still draws')

  // she is the same puppet: her joints follow the pose, her face follows the mood, a blink closes her eyes
  const probe = () =>
    page.eval(`(() => {
      const r = window.__scene.getObjectByName('librarian-textured'); const elbows = []
      r.traverse((o) => { if (o.name === 'elbow') elbows.push(o) })
      const ys = elbows.map((e) => +e.getWorldPosition(new r.position.constructor()).y.toFixed(3))
      const face = r.getObjectByName('face').children[0]
      return { elbowY: Math.max(...ys), face: face.material.map.uuid } })()`)
  await page.eval(`window.__puppet.setState({ mode: 'pose', cadence: 'smooth', idle: false })`)
  await page.eval(`window.__puppet.getState().preset('Rest'); window.__step(1.5, 30)`)
  const rest = await probe()
  await page.eval(`window.__puppet.getState().preset('Wave'); window.__step(2, 30)`)
  const wave = await probe()
  ok(Math.abs(wave.elbowY - rest.elbowY) > 0.05, `her arm follows the pose (the higher elbow goes from ${rest.elbowY} to ${wave.elbowY})`)
  ok(wave.face !== rest.face, 'her face changes with the mood (Wave is delighted)')
  await page.eval(`window.__puppet.getState().preset('Rest'); window.__step(1.5, 30)`)
  const smile = await probe()
  await page.eval(`window.__puppet.getState().preset('Think'); window.__step(1.5, 30)`)
  const think = await probe()
  ok(think.face !== smile.face, 'and another mood shows another face (Think is thoughtful)')

  // her hands hang from her wrists (the painted hands are drawn fingers up, and were once hung upside down, out of sight behind the arm)
  await page.eval(`window.__puppet.getState().preset('Rest'); window.__puppet.setState({ handL: 'relaxed', handR: 'open' }); window.__step(1.5, 30)`)
  const hands = await page.eval(`(() => {
    const r = window.__scene.getObjectByName('librarian-textured'); const out = []
    for (const [name, vis] of [['hand-relaxed', true], ['hand-open', true]]) r.traverse((g) => {
      if (g.name !== name) return
      let shown = true; for (let p = g; p; p = p.parent) if (!p.visible) shown = false
      if (!shown) return
      const wrist = g.parent.getWorldPosition(new g.position.constructor()); const m = g.children[0]
      m.updateWorldMatrix(true, false); m.geometry.computeBoundingBox(); const box = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
      out.push({ name, below: +(wrist.y - (box.min.y + box.max.y) / 2).toFixed(3), tall: +(box.max.y - box.min.y).toFixed(3) }) })
    return out })()`)
  ok(hands.length === 2 && hands.every((h) => h.below > 0.015 && h.tall > 0.04), `both shown hands hang below their wrists and are a hand's size (${JSON.stringify(hands)})`)

  // a change of mood fades through the painted stages: the face on show changes several times, and a fade is caught part-way
  await page.eval(`window.__puppet.getState().setExpr('gentleSmile'); window.__step(1, 30)`)
  const fade = await page.eval(`(async () => {
    const r = window.__scene.getObjectByName('librarian-textured'); const [base, over] = r.getObjectByName('face').children
    window.__puppet.getState().setExpr('surprise')
    const seen = new Set(); let partway = 0
    for (let i = 0; i < 24; i++) {
      window.__step(0.02, 60)
      seen.add(base.material.map.uuid)
      if (over.visible && over.material.opacity > 0.05 && over.material.opacity < 0.95) partway++
    }
    return { pictures: seen.size, partway } })()`)
  ok(fade.pictures >= 4, `a change of mood shows the stages painted between the two faces (${fade.pictures} different pictures)`)
  ok(fade.partway >= 3, `and fades from one to the next (a fade was caught part-way in ${fade.partway} frames)`)
  // a blink: eyelids over the face that shows. The face itself does not change, in any mood, and the lids come and go
  const blink = await page.eval(`(async () => {
    const out = []
    for (const mood of ['thoughtful', 'surprise', 'gentleSmile']) {
      window.__puppet.getState().setExpr(mood); window.__step(1, 30)
      const r = window.__scene.getObjectByName('librarian-textured'); const [base, over, lidA, lidB] = r.getObjectByName('face').children
      const face = base.material.map.uuid; const seen = new Set(); let faceChanged = false, shut = false
      window.__holdBlink(0); window.__step(0.1, 60); const openHidden = !lidA.visible && !lidB.visible
      for (const v of [0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25]) {
        window.__holdBlink(v); window.__step(0.045, 60)
        if (base.material.map.uuid !== face) faceChanged = true
        for (const l of [lidA, lidB]) if (l.visible) seen.add(l.material.map.uuid)
        if (v === 1 && lidB.visible && lidB.material.opacity > 0.99) shut = true
      }
      window.__holdBlink(0); window.__step(0.2, 60)
      out.push({ mood, stages: seen.size, faceChanged, openHidden, shut, backOpen: !lidA.visible && !lidB.visible })
    }
    window.__holdBlink(NaN); window.__step(0.5, 30)
    return out })()`)
  for (const r of blink) ok(r.stages >= 4 && !r.faceChanged && r.openHidden && r.shut && r.backOpen, `a blink in the ${r.mood} mood goes down through the lid stages over the same face, shuts, and opens again (${r.stages} stages; face changed: ${r.faceChanged}; shut: ${r.shut})`)

  // the strings, the moves and the show work on her unchanged: a move plays, and the whole show runs to the end
  await page.eval(`window.__puppet.setState({ mode: 'strings' }); window.__puppet.getState().letGo(); window.__show.playShow()`)
  await sleep(300)
  await page.eval(`window.__step(60, 30)`)
  const end = await page.eval(`(() => { const s = window.__show; return { mode: s.director.mode, curtain: s.stage.getState().curtain, house: s.stage.getState().house } })()`)
  ok(end.mode === 'done' && end.curtain === 0 && end.house === 1, `the whole show plays on her and the stage is put back (${JSON.stringify(end)})`)

  // switching back and forth: exactly one is shown each time, and the choice is remembered
  await page.key('v')
  await sleep(300)
  v = await visible(page)
  ok((await status(page)).look === 'paper' && v.paper === true && v.textured === false, 'V again brings the paper librarian back')
  ok((await page.eval(`localStorage.getItem('puppetshow.look')`)) === 'paper', 'the choice is remembered')
  await page.eval(`window.__look.getState().setLook('textured')`)
  await sleep(500)
  v = await visible(page)
  ok(v.textured === true && v.paper === false, 'and the second time she is there at once (nothing to fetch again)')

  // a visit that starts on the textured design: she is fetched straight away
  await page.goto(url + '?look=textured')
  await page.waitFor(`!!window.__look && window.__look.getState().status === 'ready'`, 45000, 'the textured librarian on load')
  ok((await visible(page)).textured === true, 'an address with ?look=textured starts on her')

  // the textured pictures missing: the paper librarian stays, with a clear message
  await page.send('Network.enable')
  await page.send('Network.setBlockedURLs', { urls: ['*ismerie/manifest.json*'] })
  await page.eval(`localStorage.removeItem('puppetshow.look')`)
  await page.goto(url + '?look=textured')
  await page.waitFor(`!!window.__look && window.__look.getState().status === 'error'`, 45000, 'the error')
  s = await status(page)
  ok(s.look === 'paper' && /not installed/.test(s.message), `with her pictures missing the paper librarian stays, and it says why (${s.message.slice(0, 60)}...)`)
  await sleep(500)
  ok(await page.eval(`!!document.querySelector('.pc-toast')`), 'the message is on screen')
  ok((await visible(page)).paper === true, 'and the paper librarian is still on stage')
  await page.send('Network.setBlockedURLs', { urls: [] })
})
