/**
 * Build the installable package artifacts.
 *
 * Host half: ESM Node module (no runtime imports).
 * Browser half: esbuild CJS body wrapped in DSH's CommonJS factory loader.
 * React and react-dom are platform-shared and stay external.
 */
import { build } from 'esbuild'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const lib = join(root, 'lib')
const allowedExternals = new Set([
  'react',
  'react-dom',
  'react-dom/client',
  'react/jsx-runtime',
])

await rm(lib, { recursive: true, force: true })
await mkdir(lib, { recursive: true })

const host = await build({
  entryPoints: [join(root, 'src/index.ts')],
  outfile: join(lib, 'index.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  legalComments: 'none',
  logLevel: 'silent',
})

const client = await build({
  entryPoints: [join(root, 'src/client/index.tsx')],
  bundle: true,
  write: false,
  platform: 'browser',
  format: 'cjs',
  target: 'es2022',
  jsx: 'automatic',
  external: [...allowedExternals],
  legalComments: 'none',
  charset: 'utf8',
  logLevel: 'silent',
  metafile: true,
})

const clientFile = client.outputFiles[0]
if (clientFile === undefined) throw new Error('client build produced no JavaScript output')
const body = clientFile.text
const requires = [...body.matchAll(/require\(["']([^"']+)["']\)/gu)].map(match => match[1])
const unexpected = [...new Set(requires)].filter(request => request !== undefined && !allowedExternals.has(request))
if (unexpected.length > 0) {
  throw new Error('client bundle requires non-platform modules: ' + unexpected.join(', '))
}
if (!requires.includes('react') || !requires.includes('react/jsx-runtime')) {
  throw new Error('client bundle did not externalize the shared React runtime')
}

const wrapped = '/* dsh-quick-providers client bundle — original implementation, MIT. */\n'
  + 'window.__ModuleLoader__.load({\n'
  + '  id: "dsh-quick-providers",\n'
  + '  factory(require) {\n'
  + '    var module = { exports: {} };\n'
  + '    var exports = module.exports;\n'
  + body
  + '\n    return module.exports;\n'
  + '  }\n'
  + '});\n'

await writeFile(join(lib, 'client.js'), wrapped, 'utf8')

const hostInputs = Object.keys(host.metafile?.inputs ?? {})
const clientInputs = Object.keys(client.metafile?.inputs ?? {})
console.log('built lib/index.js (' + hostInputs.length + ' inputs)')
console.log('built lib/client.js (' + clientInputs.length + ' inputs, ' + wrapped.length + ' bytes)')
console.log('client externals: ' + [...new Set(requires)].sort().join(', '))
