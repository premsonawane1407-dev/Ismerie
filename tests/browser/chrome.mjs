// A small driver for Chrome (or Edge) over its debugging protocol: no extra package and no browser download, it uses the one
// already installed. Used by the browser tests. Node 22+ has WebSocket and fetch built in.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
]

/** The path of an installed Chromium browser, or null. Set CHROME_PATH to choose one. */
export function findChrome() {
  return CANDIDATES.find((p) => p && existsSync(p)) ?? null
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** One open page. */
export class Page {
  constructor(ws) {
    this.ws = ws
    this.nextId = 1
    this.pending = new Map()
    this.handlers = new Map()
    /** Everything the page printed or threw, in order: { type, text }. */
    this.console = []
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message + ' (' + JSON.stringify(msg.error.data ?? '') + ')'))
        else resolve(msg.result)
      } else if (msg.method) {
        for (const h of this.handlers.get(msg.method) ?? []) h(msg.params)
      }
    })
    ws.addEventListener('close', () => {
      for (const { reject } of this.pending.values()) reject(new Error('the browser closed'))
      this.pending.clear()
    })
  }

  send(method, params = {}) {
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, [])
    this.handlers.get(method).push(fn)
  }

  async init() {
    await this.send('Runtime.enable')
    await this.send('Page.enable')
    await this.send('Log.enable')
    this.on('Runtime.consoleAPICalled', (p) => this.console.push({ type: p.type, text: p.args.map((a) => a.value ?? a.description ?? '').join(' ') }))
    this.on('Runtime.exceptionThrown', (p) => this.console.push({ type: 'exception', text: p.exceptionDetails.exception?.description ?? p.exceptionDetails.text }))
    this.on('Log.entryAdded', (p) => this.console.push({ type: p.entry.level === 'error' ? 'error' : p.entry.level, text: p.entry.text + (p.entry.url ? ' ' + p.entry.url : '') }))
  }

  /** Loads a page and waits for it to finish loading. */
  async goto(url) {
    const loaded = new Promise((resolve) => this.on('Page.loadEventFired', resolve))
    await this.send('Page.navigate', { url })
    await Promise.race([loaded, sleep(20000)])
  }

  /** Runs an expression in the page and gives its value (promises are awaited). Throws if it throws. */
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }

  /** Waits until an expression in the page is truthy; gives its value, or throws after the time limit. */
  async waitFor(expression, ms = 15000, what = expression) {
    const t0 = Date.now()
    while (Date.now() - t0 < ms) {
      try {
        const v = await this.eval(expression)
        if (v) return v
      } catch {
        /* the page may not be ready yet */
      }
      await sleep(100)
    }
    throw new Error('timed out waiting for: ' + what)
  }

  /** The browser's own counters (script time, task time, ...) as a plain object, in seconds where they are times. */
  async metrics() {
    await this.send('Performance.enable')
    const r = await this.send('Performance.getMetrics')
    return Object.fromEntries(r.metrics.map((m) => [m.name, m.value]))
  }

  /** Samples where the script time goes for a while: the busiest functions by their own time, in milliseconds per second. */
  async profile(ms = 4000, top = 25) {
    await this.send('Profiler.enable')
    await this.send('Profiler.setSamplingInterval', { interval: 200 })
    await this.send('Profiler.start')
    await sleep(ms)
    const { profile } = await this.send('Profiler.stop')
    const dt = profile.timeDeltas
    const self = new Map()
    const byId = new Map(profile.nodes.map((n) => [n.id, n]))
    profile.samples.forEach((id, i) => {
      const n = byId.get(id)
      const cf = n.callFrame
      const key = (cf.functionName || '(anonymous)') + ' ' + cf.url.split('/').slice(-2).join('/') + ':' + cf.lineNumber
      self.set(key, (self.get(key) ?? 0) + (dt[i] ?? 0))
    })
    return [...self.entries()]
      .sort((x, y) => y[1] - x[1])
      .slice(0, top)
      .map(([k, v]) => ({ fn: k, msPerSec: Math.round((v / 1000 / (ms / 1000)) * 10) / 10 }))
  }

  async viewport(width, height, deviceScaleFactor = 1) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
  }

  /** Slows the page's script by this factor (1 is normal), to see how the game behaves on a much weaker machine. */
  async cpuThrottle(rate) {
    await this.send('Emulation.setCPUThrottlingRate', { rate })
  }

  async emulateMedia(features) {
    await this.send('Emulation.setEmulatedMedia', { features: Object.entries(features).map(([name, value]) => ({ name, value })) })
  }

  async screenshot(file) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' })
    if (file) writeFileSync(file, Buffer.from(r.data, 'base64'))
    return r.data
  }

  /** Presses and releases a key. `key` is a KeyboardEvent.key such as "ArrowRight", " " or "Tab". */
  async key(key, { hold = 0, modifiers = 0 } = {}) {
    const codes = { ArrowRight: 39, ArrowLeft: 37, ArrowUp: 38, ArrowDown: 40, Tab: 9, Escape: 27, Enter: 13, ' ': 32 }
    const code = codes[key] ?? key.toUpperCase().charCodeAt(0)
    const base = { key, code: key.length === 1 ? 'Key' + key.toUpperCase() : key, windowsVirtualKeyCode: code, modifiers }
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, text: key.length === 1 ? key : key === 'Enter' ? '\r' : undefined })
    if (hold) await sleep(hold)
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base })
  }

  async click(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
  }
}

/** Starts a headless browser and gives { page, close }. `close` stops the browser this started, and only that one. */
export async function launchChrome({ width = 1280, height = 800, args = [] } = {}) {
  const exe = findChrome()
  if (!exe) throw new Error('No Chrome or Edge found. Install one, or set CHROME_PATH.')
  const dir = mkdtempSync(join(tmpdir(), 'librarians-theatre-chrome-'))
  const proc = spawn(
    exe,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${dir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--mute-audio',
      '--hide-scrollbars',
      '--autoplay-policy=no-user-gesture-required',
      '--enable-unsafe-swiftshader',
      `--window-size=${width},${height}`,
      ...args,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true },
  )
  let log = ''
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome did not start. ' + log.slice(-400))), 20000)
    proc.stderr.on('data', (d) => {
      log += d
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(log)
      if (m) {
        clearTimeout(timer)
        resolve(m[1])
      }
    })
    proc.on('exit', () => reject(new Error('Chrome exited early. ' + log.slice(-400))))
  })
  const port = new URL(wsUrl).port
  let target = null
  for (let i = 0; i < 50 && !target; i++) {
    const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json())
    target = list.find((t) => t.type === 'page')
    if (!target) await sleep(100)
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve)
    ws.addEventListener('error', () => reject(new Error('could not connect to the page')))
  })
  const page = new Page(ws)
  await page.init()
  await page.viewport(width, height)
  const close = async () => {
    try {
      ws.close()
    } catch {
      /* already closed */
    }
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { windowsHide: true })
    else proc.kill('SIGKILL')
    await sleep(300)
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* the browser may still hold a file; the system temp folder is cleared in time */
    }
  }
  return { page, close, exe }
}
