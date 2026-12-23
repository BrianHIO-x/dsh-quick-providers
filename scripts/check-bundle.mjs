/**
 * Load the packaged browser bundle in an isolated CommonJS factory harness.
 * This proves the artifact registers exactly one DSH client module and exports
 * the plugin face, without starting DSH or a browser.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const code = readFileSync(join(root, 'lib/client.js'), 'utf8')
const registrations = []
const sandbox = {
  window: {
    __ModuleLoader__: {
      load(record) {
        registrations.push(record)
      },
    },
  },
  console,
}
vm.runInNewContext(code, sandbox, { filename: 'lib/client.js' })

assert.equal(registrations.length, 1, 'bundle must register exactly one module')
const record = registrations[0]
assert.equal(record.id, 'dsh-quick-providers')
assert.equal(typeof record.factory, 'function')

const required = []
const mocks = {
  react: {},
  'react/jsx-runtime': {
    Fragment: Symbol('Fragment'),
    jsx: () => null,
    jsxs: () => null,
  },
  'react-dom': {
    createPortal: () => null,
  },
}
const exports = record.factory((id) => {
  required.push(id)
  if (!Object.hasOwn(mocks, id)) throw new Error('unexpected require: ' + id)
  return mocks[id]
})

assert.equal(typeof exports.apply, 'function', 'bundle must export apply')
assert.deepEqual(Array.from(exports.inject), ['slots', 'modelDirectories', 'sessions', 'remoteAccess', 'remote'])
assert.deepEqual([...new Set(required)].sort(), ['react', 'react-dom', 'react/jsx-runtime'])
console.log('bundle check: 1 factory (dsh-quick-providers), exports apply/inject, externals ' + [...new Set(required)].sort().join(', '))
