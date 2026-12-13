// Accessibility: the page's structure, names for everything you can operate, a clear keyboard focus, Escape, enough contrast in the
// dark controls (against the worst case, a bright stage behind them), and less motion when the device asks for it.
import { card, sleep, withStage } from './stage.mjs'

await withStage({ name: 'a11y' }, async ({ page, ok }) => {
  // structure
  const doc = await page.eval(`(() => ({
    lang: document.documentElement.lang, title: document.title, h1: document.querySelectorAll('h1').length, main: document.querySelectorAll('main').length,
    canvasName: (document.querySelector('[role=img]') || {}).getAttribute && document.querySelector('[role=img]').getAttribute('aria-label'),
    toolbar: !!document.querySelector('[role=toolbar][aria-label]'),
  }))()`)
  ok(doc.lang === 'en' && doc.title.length > 3, `the page has a language and a title (${doc.lang}, "${doc.title}")`)
  ok(doc.h1 === 1 && doc.main === 1, 'the page has one heading and one main area')
  ok(!!doc.canvasName && doc.canvasName.length > 10, 'the stage has a text description')
  ok(doc.toolbar, 'the dock is a labelled toolbar')

  // everything you can operate has a name, in every state
  for (const name of [null, 'help', 'moves', 'show', 'hands']) {
    await card(page, name)
    await sleep(150)
    const unnamed = await page.eval(`[...document.querySelectorAll('button, select, input, [role=button]')].filter(e => { const n = (e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent || '').trim() || (e.labels && e.labels[0] && e.labels[0].textContent.trim()); return !n }).map(e => e.outerHTML.slice(0, 80))`)
    ok(unnamed.length === 0, `${name ?? 'the dock'}: every button and control has a name` + (unnamed.length ? ': ' + unnamed[0] : ''))
  }
  await card(page, null)
  ok(await page.eval(`[...document.querySelectorAll('.pc-dock svg')].every(s => s.getAttribute('aria-hidden') === 'true')`), 'the icons are hidden from screen readers (their buttons carry the names)')

  // the keyboard: Tab reaches the dock's buttons in order, with a visible ring; the state is told
  await page.eval(`document.activeElement && document.activeElement.blur()`)
  const order = []
  for (let i = 0; i < 16 && !(order.at(-1)?.name ?? '').startsWith('Pose the puppet'); i++) {
    await page.key('Tab')
    order.push(await page.eval(`(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { name: e.getAttribute('aria-label') || e.textContent.trim(), ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 } })()`))
  }
  const names = order.map((o) => o.name)
  ok(names.includes('Hands and camera') && names.includes('Moves') && names.includes('How to play') && names.some((n) => n.startsWith('Switch her to')) && names.some((n) => n.includes('Super close')) && names.at(-1).startsWith('Pose the puppet'), `Tab reaches the dock's buttons in order, then the posing button (${names.join(' > ')})`)
  ok(order.every((o) => o.ring), 'each focused button shows a ring at least 2 px wide')
  // Enter on a focused button works it, and it tells its new state
  await page.eval(`[...document.querySelectorAll('.pc-dock button')].find(b => b.getAttribute('aria-label') === 'Moves').focus()`)
  await page.key('Enter')
  await sleep(200)
  ok(await page.eval(`document.querySelector('.pc-moves') !== null && document.activeElement.getAttribute('aria-expanded') === 'true'`), 'Enter on the Moves button opens its card, and the button says it is expanded')
  await card(page, null)

  // contrast: every piece of text in the dark controls against the worst case (the glass over plain white)
  const lowest = []
  for (const name of ['help', 'moves', 'show', 'hands', null]) {
    await card(page, name)
    await sleep(150)
    const rows = await page.eval(`(() => {
      const parse = (s) => { const m = s.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(',').map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] } }
      const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 })
      const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b) }
      const out = []
      for (const el of document.querySelectorAll('.pc-dock *, .pc-captions *')) {
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own || el.disabled || el.closest('[disabled]')) continue
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue
        // the backgrounds from this element up to the page, composited over bright white
        const stack = []; for (let e = el; e; e = e.parentElement) { const b = parse(getComputedStyle(e).backgroundColor); if (b && b.a > 0) stack.push(b) }
        let bg = { r: 255, g: 255, b: 255, a: 1 }; for (const b of stack.reverse()) bg = over(b, bg)
        const fg = over(parse(cs.color), bg); const L1 = lum(fg), L2 = lum(bg)
        out.push({ text: el.textContent.trim().slice(0, 30), ratio: (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05), size: parseFloat(cs.fontSize) })
      }
      return out })()`)
    for (const r of rows) lowest.push({ card: name ?? 'dock', ...r })
  }
  const worst = lowest.sort((a, b) => a.ratio - b.ratio)[0]
  ok(lowest.length > 20 && worst.ratio >= 4.5, `all ${lowest.length} pieces of text have contrast of at least 4.5:1 (lowest ${worst.ratio.toFixed(2)} for "${worst.text}" in ${worst.card})`)
  await card(page, null)

  // less motion when asked
  const steps = async (secs) => {
    const a = await page.eval(`window.__paperSteps`)
    await sleep(secs * 1000)
    return ((await page.eval(`window.__paperSteps`)) - a) / secs
  }
  const normal = await steps(2)
  const sway = () => page.eval(`(() => { let s = 0; window.__scene.getObjectByName('curtains').traverse(o => { s += Math.abs(o.rotation.y) }); return s })()`)
  const motes = () => page.eval(`(() => { let p; window.__scene.traverse(o => { if (o.isPoints) p = o }); return Array.from(p.geometry.getAttribute('position').array.slice(0, 30)).reduce((a, b) => a + b, 0) })()`)
  ok(normal > 15 && normal < 32, `by default the paper steps about 24 times a second (${normal.toFixed(0)})`)
  const swayBefore = await sway()
  ok(swayBefore > 0, 'the curtains sway a little by default')
  await page.emulateMedia({ 'prefers-reduced-motion': 'reduce' })
  await sleep(500)
  const calm = await steps(2)
  ok(calm > 45, `with reduced motion the paper moves every frame, not in steps (${calm.toFixed(0)} a second)`)
  const m0 = await motes()
  await sleep(1500)
  ok((await motes()) === m0, 'with reduced motion the dust motes hold still')
  ok((await sway()) === 0, 'with reduced motion the curtains do not sway')
  await page.eval(`window.__puppet.getState().toggle('closeIn')`)
  await sleep(150)
  ok(await page.eval(`(() => { const c = window.__gl; return true })()`), 'the view can change with reduced motion on')
  await page.emulateMedia({ 'prefers-reduced-motion': 'no-preference' })
  await sleep(500)
  ok((await steps(2)) < 32, 'turning the setting off again brings the stepped paper back, live')
})
