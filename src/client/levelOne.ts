/**
 * Level-one model sections for the composer seat's compact menu.
 *
 * Once the reader has configured favourites (including an explicitly cleared
 * list), only checked providers are shown — an unchecked provider is never
 * force-inserted. Before any preference is saved (fresh install), show a usable
 * first screen: leading provider first, otherwise every non-empty provider.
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
 * Build the level-one sections from the reader's checked providers.
 *
 * @param groups - loaded catalog groups.
 * @param favorites - checked provider ids in preference order.
 * @param hasSavedPreferences - whether a preference document was saved (an
 *   empty list then means "none checked", never "show everything").
 * @returns sections strictly matching checked providers once configured.
 */
export function levelOneSections(
  groups: readonly ModelProviderGroup[],
  favorites: readonly string[],
  hasSavedPreferences = favorites.length > 0,
): ProviderView[] {
  const byId = new Map(groups.map(group => [group.id, group]))
  const sections: ProviderView[] = []
  const seen = new Set<string>()
  const append = (group: ModelProviderGroup | undefined): void => {
    if (group === undefined || group.models.length === 0 || seen.has(group.id)) return
    seen.add(group.id)
    sections.push(view(group))
  }
  if (hasSavedPreferences) {
    for (const id of favorites) append(byId.get(id))
    return sections
  }
  append(leadingProvider(groups))
  for (const id of favorites) append(byId.get(id))
  if (sections.length === 0) {
    for (const group of groups) append(group)
  }
  return sections
}

