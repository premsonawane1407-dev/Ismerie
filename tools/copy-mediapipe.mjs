// Copies MediaPipe's WebAssembly runtime out of node_modules into public/mediapipe/wasm, so the page loads it from its own
// server (nothing is fetched from anyone else's). Runs after install and before dev and build. The copies are not committed.
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const from = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm')
const to = join(root, 'public', 'mediapipe', 'wasm')
if (!existsSync(from)) {
  console.log('copy-mediapipe: @mediapipe/tasks-vision is not installed, nothing to copy')
  process.exit(0)
}
mkdirSync(to, { recursive: true })
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) cpSync(join(from, f), join(to, f))
console.log('copy-mediapipe: runtime copied to public/mediapipe/wasm')
