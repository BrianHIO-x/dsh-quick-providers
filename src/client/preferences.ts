/**
 * Provider preferences for the quick provider popup.
 *
 * Only provider ids are persisted, and only in localStorage. The popup never
 * reads credentials, API keys, or provider connection settings. Storage access
 * is deliberately defensive: private browsing, quota failures, and disabled
 * storage must not break model selection.
 */

/** localStorage key owned by this plugin. */
export const PREFERENCES_KEY = 'dsh-quick-providers/preferences/v1'

/** Schema version of the stored document. */
export const PREFERENCES_VERSION = 1 as const

/** Upper bound keeps a damaged or hostile document from growing the UI without limit. */
export const MAX_FAVORITES = 200

/** Persisted preference document. */
export interface Preferences {
  readonly version: 1
  readonly favorites: readonly string[]
}

/** Why a preference read or write degraded. */
export type PreferenceIssue = 'corrupt' | 'unavailable' | null

/** Result of reading the preference document. */
export interface PreferenceLoad {
  readonly preferences: Preferences
  readonly issue: PreferenceIssue
}

/** Result of writing the preference document. */
export interface PreferenceSave {
  readonly ok: boolean
  readonly issue: 'unavailable' | null
}

/** The tiny storage face the component needs (localStorage-compatible). */
export interface PreferenceStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/** Injected preference access; the component never touches localStorage directly. */
export interface PreferenceBridge {
  load(): PreferenceLoad
  save(preferences: Preferences): PreferenceSave
}

/** Frozen empty document shared by first render and degraded reads. */
export const EMPTY_PREFERENCES: Preferences = Object.freeze({
  version: 1,
  favorites: Object.freeze([]) as readonly string[],
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Sanitize a provider-id list: strings only, trimmed, de-duplicated, bounded.
 * @param value - untrusted value from storage.
 * @returns the clean list and whether anything had to be discarded.
 */
export function normalizeFavorites(value: unknown): { favorites: string[]; changed: boolean } {
  if (!Array.isArray(value)) {
    return { favorites: [], changed: value !== undefined }
  }
  const favorites: string[] = []
  const seen = new Set<string>()
  let changed = false
  for (const item of value) {
    if (typeof item !== 'string') {
      changed = true
      continue
    }
    const id = item.trim()
    if (id === '') {
      changed = true
      continue
    }
    if (seen.has(id)) {
      changed = true
      continue
    }
    seen.add(id)
    favorites.push(id)
    if (favorites.length >= MAX_FAVORITES) {
      if (value.length > MAX_FAVORITES) changed = true
      break
    }
  }
  return { favorites, changed }
}

/**
 * Parse one raw preference document.
 * @param raw - raw localStorage value.
 * @returns sanitized preferences plus a corruption/unavailability issue.
 */
export function parsePreferences(raw: string | null): PreferenceLoad {
  if (raw === null || raw.trim() === '') {
    return { preferences: EMPTY_PREFERENCES, issue: null }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw) as unknown
  } catch {
    return { preferences: EMPTY_PREFERENCES, issue: 'corrupt' }
  }
  if (!isRecord(parsed) || parsed['version'] !== PREFERENCES_VERSION || !Array.isArray(parsed['favorites'])) {
    return { preferences: EMPTY_PREFERENCES, issue: 'corrupt' }
  }
  const normalized = normalizeFavorites(parsed['favorites'])
  return {
    preferences: Object.freeze({
      version: PREFERENCES_VERSION,
      favorites: Object.freeze(normalized.favorites),
    }),
    issue: normalized.changed ? 'corrupt' : null,
  }
}

/**
 * Serialize a preference document after normalization.
 * @param preferences - preferences to persist.
 * @returns compact JSON with no secrets and no extra fields.
 */
export function serializePreferences(preferences: Preferences): string {
  const normalized = normalizeFavorites(preferences.favorites)
  return JSON.stringify({ version: PREFERENCES_VERSION, favorites: normalized.favorites })
}

function defaultStorage(): PreferenceStorage | undefined {
  try {
    const candidate = globalThis.localStorage
    return candidate === undefined ? undefined : candidate
  } catch {
    return undefined
  }
}

function safeStorage(getStorage: () => PreferenceStorage | undefined): PreferenceStorage | undefined {
  try {
    return getStorage()
  } catch {
    return undefined
  }
}

/**
 * Read preferences from an explicit storage face, or localStorage when omitted.
 * @param storage - storage face, when the caller already resolved one.
 * @returns preferences and a degradation issue.
 */
export function loadPreferences(storage?: PreferenceStorage): PreferenceLoad {
  const target = storage ?? defaultStorage()
  if (target === undefined) {
    return { preferences: EMPTY_PREFERENCES, issue: 'unavailable' }
  }
  let raw: string | null
  try {
    raw = target.getItem(PREFERENCES_KEY)
  } catch {
    return { preferences: EMPTY_PREFERENCES, issue: 'unavailable' }
  }
  return parsePreferences(raw)
}

/**
 * Write preferences through an explicit storage face.
 * @param storage - resolved storage, or undefined when unavailable.
 * @param preferences - preferences to persist.
 * @returns whether the write succeeded.
 */
export function savePreferences(
  storage: PreferenceStorage | undefined,
  preferences: Preferences,
): PreferenceSave {
  if (storage === undefined) return { ok: false, issue: 'unavailable' }
  try {
    storage.setItem(PREFERENCES_KEY, serializePreferences(preferences))
    return { ok: true, issue: null }
  } catch {
    return { ok: false, issue: 'unavailable' }
  }
}

/**
 * Build the bridge injected into the slot component. Every call re-resolves
 * storage so a browser that starts blocking storage mid-session degrades with a
 * notice instead of throwing.
 * @param getStorage - resolves localStorage or an equivalent test double.
 * @returns load/save functions bound to this plugin instance.
 */
export function createPreferenceStore(
  getStorage: () => PreferenceStorage | undefined = defaultStorage,
): PreferenceBridge {
  return {
    load: () => {
      const storage = safeStorage(getStorage)
      return storage === undefined
        ? { preferences: EMPTY_PREFERENCES, issue: 'unavailable' }
        : loadPreferences(storage)
    },
    save: (preferences) => savePreferences(safeStorage(getStorage), preferences),
  }
}
