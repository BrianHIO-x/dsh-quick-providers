/**
 * Pure quick-provider logic: provider filtering/ordering, search, invalid
 * favorites, and legal reasoning-effort selection.
 *
 * This module has no React, DOM, transport, or storage dependency so the
 * behavior can be tested directly. It never hardcodes a provider id: every
 * group is treated as an ordinary provider, and names come from the catalog.
 */
import type {
  ModelCatalogModel,
  ModelCatalogFailure,
  ModelProviderGroup,
  ModelReasoningEffort,
  ModelSelection,
} from '@deepseek-ai/dsh-api-session-controller/types'
import type { ModelDirectoryState } from '@deepseek-ai/dsh-client-ui-model-selection/client'
import { MAX_FAVORITES } from './preferences.ts'

/** A provider group that survives favorite filtering and search. */
export interface ProviderView {
  readonly id: string
  readonly name: string
  readonly models: readonly ModelCatalogModel[]
}

/** A favorite provider that cannot currently be selected. */
export interface UnavailableProvider {
  readonly id: string
  readonly name: string
  readonly message: string
}

/** One row of the manage-providers pane. */
export interface ManageProvider {
  readonly id: string
  readonly name: string
  readonly modelCount: number
  readonly available: boolean
  readonly failure?: string
}

/** A catalog model resolved inside its provider group. */
export interface FoundModel {
  readonly group: ModelProviderGroup
  readonly model: ModelCatalogModel
}

/**
 * Display a provider name without special-casing any provider id.
 * @param provider - catalog provider or failure row.
 * @returns trimmed name, falling back to the id.
 */
export function providerDisplayName(provider: { readonly id: string; readonly name?: string }): string {
  const name = typeof provider.name === 'string' ? provider.name.trim() : ''
  return name === '' ? provider.id : name
}

/**
 * Whether the directory has produced a usable or failed catalog snapshot.
 * Favorites are only reported unavailable after this point; a loading catalog
 * is not evidence that a provider disappeared.
 * @param state - shared directory snapshot.
 * @returns true for ready or error.
 */
export function catalogSettled(state: Pick<ModelDirectoryState, 'status'>): boolean {
  return state.status === 'ready' || state.status === 'error'
}

/**
 * Find the current selection in the loaded catalog.
 * @param groups - provider groups.
 * @param selection - provider/model pair, or null.
 * @returns the group and model, or undefined when unavailable.
 */
export function findModel(
  groups: readonly ModelProviderGroup[],
  selection: ModelSelection | null,
): FoundModel | undefined {
  if (selection === null) return undefined
  for (const group of groups) {
    if (group.id !== selection.provider) continue
    const model = group.models.find(candidate => candidate.id === selection.model)
    if (model !== undefined) return { group, model }
  }
  return undefined
}

/**
 * Compare two routes by provider AND model. The same model id under two
 * providers is deliberately a different route.
 * @param selection - first route.
 * @param provider - second provider id.
 * @param model - second model id.
 * @returns whether both name the same provider/model pair.
 */
export function sameRoute(
  selection: ModelSelection | null | undefined,
  provider: string,
  model: string,
): boolean {
  return selection !== null && selection !== undefined
    && selection.provider === provider && selection.model === model
}

function normalizeQuery(query: string): string {
  return query.trim().toLocaleLowerCase()
}

function isSubsequence(text: string, term: string): boolean {
  let at = 0
  for (const character of term) {
    const found = text.indexOf(character, at)
    if (found < 0) return false
    at = found + 1
  }
  return true
}

function scoreTerm(text: string, term: string): number | null {
  if (text === term) return 0
  if (text.startsWith(term)) return 1
  const index = text.indexOf(term)
  if (index >= 0) return 2 + Math.min(index, 500) / 1000
  if (isSubsequence(text, term)) return 10 + Math.min(text.length, 500) / 1000
  return null
}

/**
 * Score a text against a whitespace-separated query. Every term must match.
 * @param text - haystack.
 * @param query - user query.
 * @returns a lower-is-better score, or null when some term does not match.
 */
export function scoreText(text: string, query: string): number | null {
  const haystack = text.toLocaleLowerCase()
  const needle = normalizeQuery(query)
  if (needle === '') return 0
  const terms = needle.split(/\s+/u).filter(term => term !== '')
  if (terms.length === 0) return 0
  let total = 0
  for (const term of terms) {
    const score = scoreTerm(haystack, term)
    if (score === null) return null
    total += score
  }
  return total
}

function modelSearchText(model: ModelCatalogModel): string {
  return [model.name, model.id, model.description ?? ''].join(' ')
}

/**
 * Filter providers and their models, preserving catalog order when the query
 * is empty and ranking matches when it is not. A provider-name match includes
 * all of that provider's models.
 * @param groups - loaded provider groups.
 * @param include - whether a group belongs in the result.
 * @param query - search query.
 * @returns ordered provider views with only matching models.
 */
function searchProviderGroups(
  groups: readonly ModelProviderGroup[],
  include: (group: ModelProviderGroup) => boolean,
  query: string,
): ProviderView[] {
  const needle = normalizeQuery(query)
  const scoredGroups: Array<{
    group: ModelProviderGroup
    index: number
    models: Array<{ model: ModelCatalogModel; index: number; score: number }>
    best: number
  }> = []

  groups.forEach((group, groupIndex) => {
    if (!include(group) || group.models.length === 0) return
    const providerScore = needle === '' ? 0 : scoreText(providerDisplayName(group) + ' ' + group.id, needle)
    const models = group.models.flatMap((model, modelIndex) => {
      const ownScore = needle === '' ? 0 : scoreText(modelSearchText(model), needle)
      if (providerScore === null && ownScore === null) return []
      const score = providerScore === null
        ? ownScore as number
        : ownScore === null ? providerScore : Math.min(providerScore, ownScore)
      return [{ model, index: modelIndex, score }]
    })
    if (models.length === 0) return
    models.sort((left, right) => left.score - right.score || left.index - right.index)
    scoredGroups.push({
      group,
      index: groupIndex,
      models,
      best: models[0]?.score ?? 0,
    })
  })

  if (needle !== '') {
    scoredGroups.sort((left, right) => left.best - right.best || left.index - right.index)
  }
  return scoredGroups.map(entry => ({
    id: entry.group.id,
    name: providerDisplayName(entry.group),
    models: entry.models.map(item => item.model),
  }))
}

/**
 * Filter favourite providers and their models for the level-one menu.
 * @param groups - loaded provider groups.
 * @param favorites - selected provider ids.
 * @param query - search query.
 * @returns ordered provider views with only matching models.
 */
export function searchGroups(
  groups: readonly ModelProviderGroup[],
  favorites: readonly string[],
  query: string,
): ProviderView[] {
  const favoriteSet = new Set(favorites)
  return searchProviderGroups(groups, group => favoriteSet.has(group.id), query)
}

/**
 * Filter the whole catalog (not only favourites) for the more-models pane.
 * @param groups - loaded provider groups.
 * @param query - search query.
 * @returns ordered provider views with only matching models.
 */
export function searchAllGroups(
  groups: readonly ModelProviderGroup[],
  query: string,
): ProviderView[] {
  return searchProviderGroups(groups, group => group.models.length > 0, query)
}

/**
 * List favorite providers that are missing, failed, or have no models.
 * @param favorites - selected provider ids.
 * @param state - shared directory snapshot.
 * @returns one warning row per unavailable favorite.
 */
export function unavailableFavoriteProviders(
  favorites: readonly string[],
  state: Pick<ModelDirectoryState, 'groups' | 'failures'>,
): UnavailableProvider[] {
  const groupById = new Map(state.groups.map(group => [group.id, group]))
  const failureById = new Map(state.failures.map(failure => [failure.id, failure]))
  const rows: UnavailableProvider[] = []
  const seen = new Set<string>()
  for (const rawId of favorites) {
    const id = rawId.trim()
    if (id === '' || seen.has(id)) continue
    seen.add(id)
    const group = groupById.get(id)
    if (group !== undefined && group.models.length > 0) continue
    const failure: ModelCatalogFailure | undefined = failureById.get(id)
    if (failure !== undefined) {
      rows.push({
        id,
        name: providerDisplayName(failure),
        message: failure.message.trim() === '' ? '供应商加载失败' : failure.message,
      })
      continue
    }
    rows.push({
      id,
      name: group === undefined ? id : providerDisplayName(group),
      message: group === undefined ? '当前模型目录中没有此供应商' : '此供应商当前没有可用模型',
    })
  }
  return rows
}

/**
 * Build the manage-providers roster: loaded groups, failed providers, then
 * favorites that vanished from the catalog entirely.
 * @param state - shared directory snapshot.
 * @param favorites - selected provider ids.
 * @returns rows in stable display order.
 */
export function manageProviders(
  state: Pick<ModelDirectoryState, 'groups' | 'failures'>,
  favorites: readonly string[],
): ManageProvider[] {
  const rows: ManageProvider[] = []
  const seen = new Set<string>()
  for (const group of state.groups) {
    if (seen.has(group.id)) continue
    seen.add(group.id)
    const available = group.models.length > 0
    rows.push({
      id: group.id,
      name: providerDisplayName(group),
      modelCount: group.models.length,
      available,
      ...available ? {} : { failure: '此供应商当前没有可用模型' },
    })
  }
  for (const failure of state.failures) {
    if (seen.has(failure.id)) continue
    seen.add(failure.id)
    rows.push({
      id: failure.id,
      name: providerDisplayName(failure),
      modelCount: 0,
      available: false,
      failure: failure.message.trim() === '' ? '供应商加载失败' : failure.message,
    })
  }
  for (const rawId of favorites) {
    const id = rawId.trim()
    if (id === '' || seen.has(id)) continue
    seen.add(id)
    rows.push({
      id,
      name: id,
      modelCount: 0,
      available: false,
      failure: '当前模型目录中没有此供应商',
    })
  }
  return rows
}

/**
 * Toggle one provider id while preserving the remaining order.
 * @param favorites - current selection.
 * @param id - provider id to add or remove.
 * @returns a new bounded list.
 */
export function toggleFavorite(favorites: readonly string[], id: string): string[] {
  const normalizedId = id.trim()
  if (normalizedId === '') return [...favorites]
  const next = new Set(favorites)
  if (next.has(normalizedId)) next.delete(normalizedId)
  else next.add(normalizedId)
  return [...next].slice(0, MAX_FAVORITES)
}

/**
 * Merge provider ids into a favorite list without reordering existing entries.
 * @param favorites - current selection.
 * @param ids - ids to add.
 * @returns a new bounded list.
 */
export function mergeFavorites(favorites: readonly string[], ids: readonly string[]): string[] {
  const next = new Set(favorites)
  for (const rawId of ids) {
    const id = rawId.trim()
    if (id !== '') next.add(id)
    if (next.size >= MAX_FAVORITES) break
  }
  return [...next].slice(0, MAX_FAVORITES)
}

/** Legal reasoning efforts declared for one model route. */
export function modelEfforts(model: ModelCatalogModel): readonly ModelReasoningEffort[] {
  return model.reasoning?.efforts ?? []
}

/**
 * The model's declared default effort, only when it is one of its legal efforts.
 * @param model - catalog model.
 * @returns legal default effort or undefined.
 */
export function modelDefaultEffort(model: ModelCatalogModel): string | undefined {
  const configured = model.reasoning?.defaultEffort
  if (configured === undefined) return undefined
  return modelEfforts(model).some(effort => effort.id === configured) ? configured : undefined
}

/**
 * Keep an effort only when it belongs to the model; otherwise use the model's
 * legal default.
 * @param model - catalog model.
 * @param effort - candidate effort.
 * @returns legal effort or undefined.
 */
export function legalEffort(model: ModelCatalogModel, effort: string | undefined): string | undefined {
  if (effort !== undefined && modelEfforts(model).some(candidate => candidate.id === effort)) return effort
  return modelDefaultEffort(model)
}

/**
 * Effective effort for a current selection on a model route. A same-route
 * selection keeps its legal existing effort; a different route uses the new
 * model's default.
 * @param current - saved selection.
 * @param providerId - route provider.
 * @param model - route model.
 * @returns legal effort or undefined.
 */
export function effectiveEffort(
  current: ModelSelection | null,
  providerId: string,
  model: ModelCatalogModel,
): string | undefined {
  if (current === null || current.provider !== providerId || current.model !== model.id) {
    return modelDefaultEffort(model)
  }
  return legalEffort(model, current.reasoningEffort)
}

function withEffort(
  route: { readonly provider: string; readonly model: string },
  effort: string | undefined,
): ModelSelection {
  return effort === undefined ? route : { ...route, reasoningEffort: effort }
}

/**
 * Build the selection for clicking a model row. A same-route click keeps the
 * current legal effort; a new route takes the new model's default effort.
 * @param current - saved selection.
 * @param providerId - clicked provider.
 * @param model - clicked model.
 * @returns complete selection for the shared directory.
 */
export function selectionForModel(
  current: ModelSelection | null,
  providerId: string,
  model: ModelCatalogModel,
): ModelSelection {
  const same = current !== null && current.provider === providerId && current.model === model.id
  const effort = same ? legalEffort(model, current.reasoningEffort) : modelDefaultEffort(model)
  return withEffort({ provider: providerId, model: model.id }, effort)
}

/**
 * Build the selection for an effort chip on the current route.
 * @param providerId - current provider.
 * @param model - current model.
 * @param effort - chosen effort; undefined means the provider default.
 * @returns complete selection, normalized to a legal effort.
 */
export function selectionForEffort(
  providerId: string,
  model: ModelCatalogModel,
  effort: string | undefined,
): ModelSelection {
  const resolved = effort === undefined ? modelDefaultEffort(model) : legalEffort(model, effort)
  return withEffort({ provider: providerId, model: model.id }, resolved)
}

/**
 * Human label for an effort on a model.
 * @param model - catalog model.
 * @param effort - effort id or undefined.
 * @returns effort name, "默认", or the id as fallback.
 */
export function effortLabel(model: ModelCatalogModel, effort: string | undefined): string {
  if (model.reasoning === undefined) return ''
  if (effort === undefined) return '默认'
  return model.reasoning.efforts.find(candidate => candidate.id === effort)?.name ?? effort
}

/**
 * Compact reasoning summary for a model row.
 * @param model - catalog model.
 * @returns summary text, or empty when the model has no reasoning metadata.
 */
export function reasoningSummary(model: ModelCatalogModel): string {
  if (model.reasoning === undefined) return ''
  const fallback = modelDefaultEffort(model)
  if (fallback !== undefined) return '默认 ' + effortLabel(model, fallback)
  const count = modelEfforts(model).length
  return count === 0 ? '默认' : count + ' 档推理'
}

/**
 * Compare a saved selection with a proposed one, including effort.
 * @param current - saved selection.
 * @param proposed - proposed selection.
 * @returns whether no request is needed.
 */
export function selectionEquals(current: ModelSelection | null, proposed: ModelSelection): boolean {
  return current !== null
    && current.provider === proposed.provider
    && current.model === proposed.model
    && current.reasoningEffort === proposed.reasoningEffort
}
