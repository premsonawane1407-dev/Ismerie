// Runs the tests.
//
//   npm test                 the plain-TypeScript tests (solver, moves, director, hand tracking, props, ...)
//   npm run test:browser     the browser tests, in headless Chrome or Edge (needs one installed; nothing is downloaded)
//   npm run test:budget      builds the game and checks its sizes against the budgets
//   npm run test:all         all of them
//
// An optional word after the group keeps only the tests whose file name contains it:  npm test -- solver
// Add -v to show every check, not only the failures.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const verbose = args.includes('-v')
const [group = 'unit', filter = ''] = args.filter((a) => a !== '-v')

const files = (dir, ext) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir)).filter((f) => f.endsWith(ext) && !f.startsWith('harness') && !f.startsWith('chrome') && !f.startsWith('server') && !f.startsWith('fakecamera') && !f.startsWith('stage')).sort() : [])

/** Runs one script with node, shows its failures (or everything with -v), and gives its exit code. */
function run(label, script, cwd = root) {
  return new Promise((resolve) => {
    const t0 = Date.now()
    const p = spawn(process.execPath, [script], { cwd, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    let out = ''
    p.stdout.on('data', (d) => (out += d))
    p.stderr.on('data', (d) => (out += d))
    p.on('close', (code) => {
      const lines = out.split('\n').filter((l) => l.trim())
      const shown = verbose ? lines : lines.filter((l) => !l.startsWith('PASS'))
      const secs = ((Date.now() - t0) / 1000).toFixed(1)
      const summary = lines.filter((l) => /passed, \d+ failed/.test(l)).pop()
      console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${label} (${secs} s)${summary ? ' - ' + summary : ''}`)
      if (code !== 0 || verbose) for (const l of shown) if (l !== summary) console.log('       ' + l)
      resolve(code ?? 1)
    })
  })
}

let failures = 0

async function unit() {
  const { rolldown } = await import('rolldown')
  // inside the project, so the bundled tests can find the packages (Rapier) the way the game does
  const out = join(root, 'node_modules', '.cache', 'librarians-theatre-tests')
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  for (const f of files('tests/unit', '.test.ts')) {
    if (filter && !f.includes(filter)) continue
    const file = join(out, f.replace('.ts', '.mjs'))
    try {
      // built as the shipped game is built (not the development server), for node
      const bundle = await rolldown({ input: join(root, 'tests/unit', f), platform: 'node', logLevel: 'silent', transform: { define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.MODE': '"test"' } } })
      await bundle.write({ file, format: 'esm' })
    } catch (e) {
      console.log(`FAIL ${f} could not be built: ${e.message}`)
      failures++
      continue
    }
    failures += (await run(f.replace('.test.ts', ''), file)) === 0 ? 0 : 1
  }
}

async function browser() {
  for (const f of files('tests/browser', '.test.mjs')) {
    if (filter && !f.includes(filter)) continue
    failures += (await run('browser/' + f.replace('.test.mjs', ''), join(root, 'tests/browser', f))) === 0 ? 0 : 1
  }
}

async function budget() {
  console.log('building...')
  const b = spawnSync(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--logLevel', 'error'], { cwd: root, stdio: 'inherit', windowsHide: true })
  if (b.status !== 0) {
    console.log('FAIL the build failed')
    failures++
    return
  }
  failures += (await run('budget', join(root, 'tests/budget.test.mjs'))) === 0 ? 0 : 1
}

if (group === 'unit' || group === 'all') await unit()
if (group === 'browser' || group === 'all') await browser()
if (group === 'budget' || group === 'all') await budget()
if (!['unit', 'browser', 'budget', 'all'].includes(group)) {
  console.log('usage: node tools/test.mjs [unit|browser|budget|all] [filter] [-v]')
  process.exit(2)
}
console.log(failures === 0 ? '\nall passed' : `\n${failures} failed`)
process.exit(failures === 0 ? 0 : 1)
