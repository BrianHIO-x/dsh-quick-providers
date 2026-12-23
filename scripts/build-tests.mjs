/**
 * Compile the Node unit tests and the browser harness used by Playwright.
 */
import { build } from 'esbuild'
import { mkdir, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const out = join(root, 'test-dist')
await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })

for (const name of ['logic.test', 'storage.test']) {
  await build({
    entryPoints: [join(root, 'test', name + '.ts')],
    outfile: join(out, name + '.mjs'),
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    legalComments: 'none',
    logLevel: 'silent',
  })
}

await build({
  entryPoints: [join(root, 'test/browser/harness.tsx')],
  outfile: join(out, 'harness.js'),
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2022',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'none',
  logLevel: 'silent',
})

console.log('built test-dist/logic.test.mjs, test-dist/storage.test.mjs, test-dist/harness.js')
