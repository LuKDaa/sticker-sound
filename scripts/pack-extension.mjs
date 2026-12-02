import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const target = process.argv[2] || join(root, 'public', 'soundsticker-extension.zip')

mkdirSync(dirname(target), { recursive: true })
rmSync(target, { force: true })
execFileSync('zip', ['-r', '-q', target, '.'], {
  cwd: join(root, 'extension'),
  stdio: 'inherit',
})

console.log(`listo: ${target} (${Math.round(statSync(target).size / 1024)} KB)`)
