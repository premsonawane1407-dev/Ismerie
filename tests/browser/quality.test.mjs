// The picture quality: on Auto it starts high and steps down by itself when the stage cannot keep up (here, a CPU slowed fourteen
// times stands in for a weak computer), tells the person, and never steps back up; a tier chosen by hand stays put.
import { sleep, withStage } from './stage.mjs'

await withStage({ name: 'quality' }, async ({ page, ok }) => {
  const q = () => page.eval(`(() => { const s = window.__quality.getState(); return { tier: s.tier, choice: s.choice, notice: s.notice } })()`)
  const pick = (label) =>
    page.eval(`(() => { const b = [...document.querySelectorAll('[aria-label="Picture quality"] button')].find((b) => b.textContent.trim() === ${JSON.stringify(label)}); if (!b) throw new Error('no ${label} button'); b.click() })()`)

  let s = await q()
  ok(s.tier === 'high' && s.choice === 'auto', `it starts on Auto at the high tier (${s.choice}, ${s.tier})`)

  // a weak computer
  await page.cpuThrottle(14)
  await page.waitFor(`window.__quality.getState().tier !== 'high'`, 90000, 'Auto to lower the picture')
  s = await q()
  ok(s.tier === 'medium' && /lowered/i.test(s.notice), `Auto lowers the picture one step and says so (${s.tier}: "${s.notice.slice(0, 50)}...")`)
  ok(await page.eval(`!!document.querySelector('.pc-toast')`), 'the notice is on screen')
  await page.cpuThrottle(1)
  await sleep(1500)

  // the person chooses: it stays chosen, however slow the machine
  await page.eval(`window.__puppet.getState().closeCards(); window.__puppet.getState().toggle('moves')`)
  await sleep(200)
  await pick('High')
  s = await q()
  ok(s.tier === 'high' && s.choice === 'high' && s.notice === '', 'choosing High by hand sets it and clears the notice')
  await page.cpuThrottle(14)
  await sleep(14000)
  s = await q()
  ok(s.tier === 'high', `a tier chosen by hand is not lowered behind the person's back (${s.tier})`)
  await page.cpuThrottle(1)
  await sleep(1000)

  // Auto never raises the picture by itself, even on a fast machine
  await pick('Low')
  await pick('Auto')
  s = await q()
  ok(s.choice === 'auto' && s.tier === 'low', `going back to Auto keeps the current tier (${s.choice}, ${s.tier})`)
  await sleep(8000)
  ok((await q()).tier === 'low', 'and a fast machine does not raise it by itself')
  ok(await page.eval(`document.querySelector('[aria-label="Picture quality"] [aria-pressed="true"]').textContent.trim() === 'Auto'`, ), 'the Moves card shows which choice is on')
})
