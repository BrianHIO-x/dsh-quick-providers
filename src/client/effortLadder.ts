/**
 * Reasoning-effort ladder for the quick provider popup.
 *
 * The host documents `reasoning.efforts` as ordered from least to greatest,
 * but adapters in the wild send other orders (for example
 * `xhigh, high, low, max, medium`). The slider is a strength scale: the left
 * end is faster and the right end is stronger, so known ids take their
 * documented strength slot while unknown ids keep the slot the adapter gave
 * them. Nothing here invents an id: every step comes from the model catalog.
 *
 * The strength table and slot-preserving ordering are a trimmed adaptation of
 * dsh-claude-style's effort ladder
 * (https://github.com/Nwflower/dsh-claude-style, commit d9feb535c1ee2b811af7e35562a934ae2b59b1c9,
 * Copyright (c) 2026 Nwflower, MIT). See LICENSE.
 */
import type { ModelCatalogModel } from '@deepseek-ai/dsh-api-session-controller/types'

/** Label the popup shows for the model's own default level (undefined id). */
export const DEFAULT_EFFORT_LABEL = '默认'

/**
 * Known effort ids mapped to strength, larger being stronger. These are the
 * ids DSH adapters and the OpenAI protocol use, plus the provider-private
 * `light` and `on` (thinking on, carrying no strength of its own).
 */
const EFFORT_STRENGTH: Readonly<Record<string, number>> = Object.freeze({
  none: 0,
  off: 0,
  minimal: 1,
  light: 2,
  low: 3,
  medium: 4,
  high: 5,
  on: 5,
  xhigh: 6,
  max: 7,
  ultra: 8,
})

/** Whether an effort id has a known strength slot. */
export function isRankedEffort(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(EFFORT_STRENGTH, id)
}

/** One rung of a model's ladder: the catalog id, or undefined for its own default. */
export interface EffortStep {
  readonly id: string | undefined
  readonly name: string
}

/** A model's ordered ladder plus the rung that matches the host selection. */
export interface EffortLadder {
  readonly steps: readonly EffortStep[]
  readonly index: number
}

/**
 * Order a model's level ids by strength.
 *
 * Ranked ids are sorted among the slots they already occupy, so an unknown id
 * never changes its index. `undefined` marks the model's own default level
 * and always leads the ladder.
 * @param ids - catalog ids, in adapter order.
 * @returns the same ids, ranked where known.
 */
export function orderEffortIds(ids: readonly (string | undefined)[]): (string | undefined)[] {
  const ranked = ids.filter((id): id is string => id !== undefined && isRankedEffort(id))
  ranked.sort((left, right) => (EFFORT_STRENGTH[left] ?? 0) - (EFFORT_STRENGTH[right] ?? 0))
  let next = 0
  const levels: (string | undefined)[] = []
  for (const id of ids) {
    if (id === undefined) continue
    levels.push(isRankedEffort(id) ? ranked[next++] : id)
  }
  return [...ids.filter(id => id === undefined), ...levels]
}

function stepName(step: { readonly id: string; readonly name: string }): string {
  const name = step.name.trim()
  return name === '' ? step.id : name
}

/**
 * Build the slider ladder for a model.
 *
 * A model without reasoning metadata has no ladder. When the catalog names no
 * default effort, the model's own default ("默认") is a real rung at the far
 * left; when it names one, that level is already part of the declared ids.
 * An unknown or absent selection rests on the first rung.
 * @param model - catalog model.
 * @param effective - the host's current legal effort, if any.
 * @returns ordered steps and the selected index.
 */
export function effortLadder(model: ModelCatalogModel, effective: string | undefined): EffortLadder {
  const reasoning = model.reasoning
  if (reasoning === undefined) return { steps: [], index: 0 }
  const ids: (string | undefined)[] = [
    ...reasoning.defaultEffort === undefined ? [undefined] : [],
    ...reasoning.efforts.map(effort => effort.id),
  ]
  const names = new Map(reasoning.efforts.map(effort => [effort.id, stepName(effort)]))
  const steps = orderEffortIds(ids).map((id): EffortStep => id === undefined
    ? { id, name: DEFAULT_EFFORT_LABEL }
    : { id, name: names.get(id) ?? id })
  const found = steps.findIndex(step => step.id === effective)
  return { steps, index: found < 0 ? 0 : found }
}

/**
 * Whether a rung is the strongest one the model declares. The top rung gets
 * the popup's light apex accent.
 * @param steps - ordered ladder.
 * @param index - rung in force.
 * @returns true only for the last rung of a multi-rung ladder.
 */
export function isTopEffort(steps: readonly EffortStep[], index: number): boolean {
  return steps.length > 1 && index === steps.length - 1
}
