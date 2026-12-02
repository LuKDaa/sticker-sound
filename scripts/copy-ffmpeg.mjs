import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dest = join(root, 'public', 'ffmpeg')
mkdirSync(dest, { recursive: true })

const files = [
  ['node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js', 'ffmpeg-core.js'],
  ['node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm', 'ffmpeg-core.wasm'],
  ['node_modules/@ffmpeg/ffmpeg/dist/esm/worker.js', 'worker.js'],
  ['node_modules/@ffmpeg/ffmpeg/dist/esm/const.js', 'const.js'],
  ['node_modules/@ffmpeg/ffmpeg/dist/esm/errors.js', 'errors.js'],
]

for (const [from, to] of files) {
  const src = join(root, from)
  if (!existsSync(src)) throw new Error(`Falta ${from}. Corré npm install primero.`)
  cpSync(src, join(dest, to))
  console.log(`copiado ${to}`)
}
