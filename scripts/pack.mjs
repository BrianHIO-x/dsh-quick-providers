/**
 * Pack the installable tarball into release/ and write its SHA256.
 * Prebuilt artifacts only: no build script runs at install time.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const release = join(root, 'release')
mkdirSync(release, { recursive: true })
// Replace only this version's artifacts. Older delivered releases stay intact.
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
const current = 'dsh-quick-providers-' + version + '.tgz'
for (const name of [current, current + '.sha256']) {
  rmSync(join(release, name), { force: true })
}

// Validate the exact artifact before it is packed.
await import('./check-bundle.mjs')

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const output = execFileSync(npm, [
  'pack',
  '--ignore-scripts',
  '--json',
  '--pack-destination',
  release,
], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' })
const parsed = JSON.parse(output)
const filename = parsed[0].filename
const tarball = join(release, filename)
if (!existsSync(tarball)) throw new Error('pack did not create ' + tarball)

const hash = createHash('sha256').update(readFileSync(tarball)).digest('hex')
const checksum = filename + '.sha256'
writeFileSync(join(release, checksum), hash + '  ' + filename + '\n', 'utf8')

const entries = execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' })
  .split(/\r?\n/u)
  .filter(line => line !== '')
const allowed = new Set([
  'package/package.json',
  'package/README.md',
  'package/LICENSE',
  'package/cordis.patch.yml',
  'package/lib/index.js',
  'package/lib/client.js',
])
const unexpected = entries.filter(entry => !allowed.has(entry) && entry !== 'package/lib/')
if (unexpected.length > 0) throw new Error('unexpected tarball entries: ' + unexpected.join(', '))
if (entries.some(entry => entry.includes('node_modules') || entry.includes('/test') || entry.includes('/src/'))) {
  throw new Error('tarball contains source, tests, or dependencies')
}
console.log('packed ' + filename + ' (' + readFileSync(tarball).length + ' bytes)')
console.log('sha256 ' + hash)
console.log('entries ' + entries.join(', '))
