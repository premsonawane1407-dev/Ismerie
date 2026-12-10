// Starts this project's own dev server on a spare port for the browser tests, and stops that one (and only that one) afterwards.
// The development server is used because it carries the hooks the tests read (window.__stats, __puppet and so on).
import { spawn, spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

function freePort() {
  return new Promise((resolve, reject) => {
    const s = createServer()
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address()
      s.close(() => resolve(port))
    })
    s.on('error', reject)
  })
}

export async function startDevServer() {
  const port = await freePort()
  const proc = spawn(process.execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })
  let log = ''
  proc.stdout.on('data', (d) => (log += d))
  proc.stderr.on('data', (d) => (log += d))
  const url = `http://127.0.0.1:${port}/`
  const t0 = Date.now()
  for (;;) {
    if (proc.exitCode !== null) throw new Error('the dev server stopped: ' + log.slice(-500))
    try {
      const r = await fetch(url)
      if (r.ok) break
    } catch {
      /* not up yet */
    }
    if (Date.now() - t0 > 30000) throw new Error('the dev server did not start: ' + log.slice(-500))
    await new Promise((r) => setTimeout(r, 150))
  }
  const close = () => {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { windowsHide: true })
    else proc.kill('SIGKILL')
  }
  return { url, close }
}
