/** Concise, sourced introductions. Never infer capabilities from a route name. */
const SENTENCES = new Intl.Segmenter(undefined, { granularity: 'sentence' })
const USE_CASE = /\b(?:suited (?:for|to)|designed (?:for|to)|built (?:for|to)|optimized (?:for|to)|excels (?:at|in)|strong at|specializes in|ideal for|intended for|model for)\b|适合|擅长|专为|可用于/u

// The public directory sometimes ends a description mid-sentence. Preserve
// only demonstrably complete uses or clauses; never make up the missing tail.
function completeSentence(line: string): string | undefined {
  if (!/(?:\.{3}|…)$/u.test(line)) return line
  const stem = line.replace(/(?:\.{3}|…)$/u, '').trimEnd()
  const uses = stem.match(/^((?:It|This model) is (?:designed|suited|built|optimized) for )([\w -]+(?:, [\w -]+)*),$/iu)
  const prefix = uses?.[1], phrases = uses?.[2]
  if (prefix !== undefined && phrases !== undefined) {
    const list = phrases.split(', ')
    const last = list.pop() ?? ''
    return prefix + (list.length > 0 ? list.join(', ') + ' and ' + last : last) + '.'
  }
  const clause = stem.match(/^(.+\bmodel for [^,]+), (?:suited|designed|built|optimized)$/iu)
  return clause?.[1] === undefined ? undefined : clause[1] + '.'
}

export function modelIntro(text: string | undefined): string | undefined {
  const plain = text?.slice(0, 8000)
    .replace(/\[([^\]\r\n]+)\]\([^\r\n)]+\)/gu, '$1')
    .replace(/^\s*(?:#{1,6} |[-*] )/gmu, '')
    .replace(/\*\*|__/gu, '')
    .replace(/\x60/gu, '')
    .trim()
  if (!plain) return undefined
  const sentences = plain.split(/\r?\n+/u).flatMap(line =>
    Array.from(SENTENCES.segment(line), item => completeSentence(item.segment.trim()))
      .filter((sentence): sentence is string => Boolean(sentence)))
  const sentence = sentences.find(line => USE_CASE.test(line.toLowerCase()))
    ?? sentences.find(line => /\bsupports?\b|支持/iu.test(line)) ?? sentences[0]
  return sentence?.replace(/\s+/gu, ' ')
}

type IntroMap = ReadonlyMap<string, string | null>
const modelKey = (value: string): string => value.trim().toLowerCase()

function addAlias(map: Map<string, string | null>, key: string, intro: string | undefined): void {
  if (!key) return
  const candidate = intro ?? null
  if (!map.has(key)) map.set(key, candidate)
  else if (map.get(key) !== candidate) map.set(key, null)
}

export interface PublicModelIntros {
  readonly exact: IntroMap
  readonly aliases: IntroMap
}

/** Public names are matched locally by full ID, canonical slug or unique bare ID. */
export function publicModelIntros(payload: unknown): PublicModelIntros | undefined {
  if (typeof payload !== 'object' || payload === null || !('data' in payload) || !Array.isArray(payload.data)) return undefined
  const exact = new Map<string, string | null>()
  const aliases = new Map<string, string | null>()
  const owners = new Map<string, string>()
  for (const row of payload.data) {
    if (typeof row !== 'object' || row === null || typeof row.id !== 'string') continue
    const id = modelKey(row.id)
    // Namespace-qualified real model IDs only. Auto-routing aliases aren't models.
    if (!/^[a-z0-9_-]+\/[a-z0-9._:+-]+$/u.test(id)) continue
    const intro = modelIntro(typeof row.description === 'string' ? row.description : undefined)
    addAlias(exact, id, intro)
    const slug = typeof row.canonical_slug === 'string' ? modelKey(row.canonical_slug) : ''
    for (const alias of new Set([id.split('/')[1] ?? '', slug, slug.split('/')[1] ?? ''])) {
      if (!alias || alias === id) continue
      const owner = slug || id
      if (!owners.has(alias)) owners.set(alias, owner)
      if (owners.get(alias) !== owner) aliases.set(alias, null)
      else addAlias(aliases, alias, intro)
    }
  }
  return exact.size > 0 ? { exact, aliases } : undefined
}

export function lookupPublicIntro(index: PublicModelIntros | undefined, modelId: string, modelName: string): string | undefined {
  if (index === undefined) return undefined
  const key = modelKey(modelId)
  if (index.exact.has(key)) return index.exact.get(key) ?? undefined
  if (index.aliases.has(key)) return index.aliases.get(key) ?? undefined
  // An exact, versioned public name (with spaces vs. hyphens) can identify a
  // provider-local ID. Don't guess from family names, annotations or substrings.
  if (key.includes('/')) return undefined
  const name = modelKey(modelName).replace(/[ _]+/gu, '-')
  return /\d/u.test(name) ? index.aliases.get(name) ?? undefined : undefined
}

const PUBLIC_CATALOG = 'https://openrouter.ai/api/v1/models'
let cached: PublicModelIntros | undefined
let refreshAfter = 0
let pending: Promise<PublicModelIntros | undefined> | undefined

/** One anonymous catalog request, shared by all seats; no local model IDs leave the page. */
export async function loadPublicModelIntros(): Promise<PublicModelIntros | undefined> {
  if (pending !== undefined) return pending
  if (Date.now() < refreshAfter) return cached
  pending = (async () => {
    try {
      const response = await fetch(PUBLIC_CATALOG, {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000),
      })
      const index = response.ok ? publicModelIntros(await response.json()) : undefined
      if (index !== undefined) {
        cached = index
        refreshAfter = Date.now() + 60 * 60 * 1000
        return cached
      }
    } catch {
      // No descriptions from a blocked/offline catalog; the model picker still works.
    }
    refreshAfter = Date.now() + 60 * 1000
    return cached
  })()
  try { return await pending }
  finally { pending = undefined }
}
