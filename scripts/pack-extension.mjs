import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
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

const manifest = JSON.parse(readFileSync(join(root, 'extension', 'manifest.json'), 'utf8'))
writeFileSync(
  join(root, 'public', 'version.json'),
  JSON.stringify({ version: manifest.version }, null, 2) + '\n',
)

console.log(`listo: ${target} v${manifest.version} (${Math.round(statSync(target).size / 1024)} KB)`)
