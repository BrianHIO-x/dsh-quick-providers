/**
 * Level-one model sections for the composer seat's compact menu.
 *
 * The first screen must always offer a model, even before the reader has
 * favourited anything. Following the Claude-style picker, the DeepSeek
 * providers lead — official first, the account provider second — then the
 * reader's favourite providers in preference order. Only when neither a
 * leading provider nor any favourite has models does the menu fall back to the
 * whole non-empty catalog.
 *
 * The two provider ids are the ones the native model-selection entry ships
 * (ui-model-selection/src/client/provider-order.ts); every other group is an
 * ordinary provider whose name comes from the catalog.
 */
import type { ModelProviderGroup } from '@deepseek-ai/dsh-api-session-controller/types'
import type { ProviderView } from './logic.ts'
import { providerDisplayName } from './logic.ts'

/** Official DeepSeek provider id (first choice for the leading section). */
export const OFFICIAL_PROVIDER_ID = 'deepseek-official'

/** DeepSeek account provider id (fallback leading section). */
export const ACCOUNT_PROVIDER_ID = 'deepseek-account'

/**
 * Pick the provider that leads the menu: official, else account, else none.
 * @param groups - loaded catalog groups.
 * @returns the leading group when it currently has models.
 */
export function leadingProvider(groups: readonly ModelProviderGroup[]): ModelProviderGroup | undefined {
  const nonEmpty = groups.filter(group => group.models.length > 0)
  return nonEmpty.find(group => group.id === OFFICIAL_PROVIDER_ID)
    ?? nonEmpty.find(group => group.id === ACCOUNT_PROVIDER_ID)
}

function view(group: ModelProviderGroup): ProviderView {
  return { id: group.id, name: providerDisplayName(group), models: group.models }
}

/**
 * Build the level-one sections.
 *
 * @param groups - loaded catalog groups.
 * @param favorites - favourite provider ids in preference order.
 * @returns the leading provider, then favourites with models; the whole
 *   non-empty catalog when that would otherwise be empty.
 */
export function levelOneSections(
  groups: readonly ModelProviderGroup[],
  favorites: readonly string[],
): ProviderView[] {
  const byId = new Map(groups.map(group => [group.id, group]))
  const sections: ProviderView[] = []
  const seen = new Set<string>()
  const append = (group: ModelProviderGroup | undefined): void => {
    if (group === undefined || group.models.length === 0 || seen.has(group.id)) return
    seen.add(group.id)
    sections.push(view(group))
  }
  append(leadingProvider(groups))
  for (const id of favorites) append(byId.get(id))
  if (sections.length === 0) {
    for (const group of groups) append(group)
  }
  return sections
}
