import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createPreferenceStore, EMPTY_PREFERENCES, loadPreferences, MAX_FAVORITES,
  normalizeFavorites, parsePreferences, PREFERENCES_KEY, savePreferences,
  serializePreferences, type PreferenceStorage,
} from '../src/client/preferences.ts'

class MemoryStorage implements PreferenceStorage {
  readonly values = new Map<string, string>()
  failGet = false
  failSet = false
  getItem(key: string): string | null {
    if (this.failGet) throw new Error('blocked')
    return this.values.get(key) ?? null
  }
  setItem(key: string, value: string): void {
    if (this.failSet) throw new Error('blocked')
    this.values.set(key, value)
  }
}

test('empty storage reads as an empty document without a degradation issue', () => {
  const storage = new MemoryStorage()
  assert.deepEqual(loadPreferences(storage), { preferences: EMPTY_PREFERENCES, issue: null })
  assert.deepEqual(parsePreferences(null), { preferences: EMPTY_PREFERENCES, issue: null })
})

test('valid documents round-trip and persist only provider ids', () => {
  const storage = new MemoryStorage()
  const preferences = { version: 1 as const, favorites: ['provider-a', 'provider-b'] }
  const result = savePreferences(storage, preferences)
  assert.deepEqual(result, { ok: true, issue: null })
  assert.deepEqual(loadPreferences(storage), { preferences, issue: null })
  const raw = storage.values.get(PREFERENCES_KEY) ?? ''
  assert.notEqual(raw, '')
  assert.deepEqual(Object.keys(JSON.parse(raw) as object), ['version', 'favorites'])
})

test('corrupt JSON and wrong shapes reset to empty with a corrupt issue', () => {
  assert.deepEqual(parsePreferences('{'), { preferences: EMPTY_PREFERENCES, issue: 'corrupt' })
  assert.deepEqual(parsePreferences('[]'), { preferences: EMPTY_PREFERENCES, issue: 'corrupt' })
  assert.deepEqual(parsePreferences('{"version":2,"favorites":["a"]}'), {
    preferences: EMPTY_PREFERENCES, issue: 'corrupt',
  })
  assert.deepEqual(parsePreferences('{"version":1,"favorites":"a"}'), {
    preferences: EMPTY_PREFERENCES, issue: 'corrupt',
  })
})

test('damaged entries are salvaged, de-duplicated, trimmed, and bounded', () => {
  const parsed = parsePreferences(JSON.stringify({
    version: 1,
    favorites: [' a ', 'a', '', 42, 'b', 'b'],
  }))
  assert.deepEqual(parsed.preferences.favorites, ['a', 'b'])
  assert.equal(parsed.issue, 'corrupt')

  const many = Array.from({ length: MAX_FAVORITES + 5 }, (_, index) => 'p' + index)
  const bounded = normalizeFavorites(many)
  assert.equal(bounded.favorites.length, MAX_FAVORITES)
  assert.equal(bounded.changed, true)
})

test('storage read and write failures degrade instead of throwing', () => {
  const storage = new MemoryStorage()
  storage.failGet = true
  assert.deepEqual(loadPreferences(storage), { preferences: EMPTY_PREFERENCES, issue: 'unavailable' })
  storage.failGet = false
  storage.failSet = true
  assert.deepEqual(savePreferences(storage, { version: 1, favorites: ['a'] }), {
    ok: false, issue: 'unavailable',
  })
})

test('createPreferenceStore tolerates a throwing storage resolver', () => {
  const bridge = createPreferenceStore(() => {
    throw new Error('localStorage blocked')
  })
  assert.deepEqual(bridge.load(), { preferences: EMPTY_PREFERENCES, issue: 'unavailable' })
  assert.deepEqual(bridge.save({ version: 1, favorites: ['a'] }), { ok: false, issue: 'unavailable' })
})

test('serialization normalizes and contains no secret fields', () => {
  const raw = serializePreferences({ version: 1, favorites: [' a ', 'a', 'b'] })
  assert.equal(raw, '{"version":1,"favorites":["a","b"]}')
  assert.equal(raw.includes('key'), false)
  assert.equal(raw.includes('token'), false)
})
