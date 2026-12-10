// Shared by the browser tests: start the dev server and a headless Chrome, open the theatre, and tally checks.
import { launchChrome } from './chrome.mjs'
import { startDevServer } from './server.mjs'

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function checker(name) {
  let passed = 0
  let failed = 0
  return {
    ok(cond, msg) {
      console.log((cond ? 'PASS ' : 'FAIL ') + msg)
      cond ? passed++ : failed++
    },
    done() {
      console.log(`${name}: ${passed} passed, ${failed} failed`)
      if (failed) process.exitCode = 1
    },
  }
}

/**
 * Opens the theatre in a fresh headless browser and runs `fn({ page, url, ok })`, then shuts down what it started.
 * `query` is added to the address (for example "?q=low"). `args` are extra Chrome flags.
 */
export async function withStage({ name, width = 1440, height = 900, args = [], query = '', ready = '!!window.__stats && !!window.__puppet', settle = 2500 }, fn) {
  const t = checker(name)
  let server
  let chrome
  try {
    server = await startDevServer()
    chrome = await launchChrome({ width, height, args })
    await chrome.page.goto(server.url + query)
    await chrome.page.waitFor(ready, 45000, 'the stage to start')
    await sleep(settle)
    await fn({ page: chrome.page, url: server.url, ok: t.ok })
  } catch (e) {
    t.ok(false, 'the test ran to the end without an error: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e))
  } finally {
    await chrome?.close()
    server?.close()
    t.done()
  }
}

/** Open and close the cards through the page's own store, the way the buttons do. */
export const card = (page, name) => page.eval(`window.__puppet.getState().closeCards(); ${name ? `window.__puppet.getState().toggle(${JSON.stringify(name)})` : ''}`)

/** Rough facts about a screenshot (base64 PNG): how bright, how much is lit, how many different colours. */
export function pictureStats(page, b64) {
  return page.eval(`(async () => {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,${b64}' })
    const c = document.createElement('canvas'); c.width = 160; c.height = 100; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 160, 100)
    const d = x.getImageData(0, 0, 160, 100).data; let sum = 0, lit = 0; const colours = new Set()
    for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i+1] + 0.0722 * d[i+2]; sum += l; if (l > 30) lit++; colours.add((d[i] >> 4) * 256 + (d[i+1] >> 4) * 16 + (d[i+2] >> 4)) }
    return { mean: sum / (d.length / 4), litShare: lit / (d.length / 4), colours: colours.size } })()`)
}
