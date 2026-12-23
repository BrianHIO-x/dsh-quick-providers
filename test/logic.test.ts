import assert from 'node:assert/strict'
import test from 'node:test'
import {
  catalogSettled, effortLabel, effectiveEffort, findModel,
  legalEffort, manageProviders, mergeFavorites, modelDefaultEffort, modelEfforts,
  providerDisplayName, reasoningSummary, sameRoute, scoreText, searchAllGroups,
  searchGroups, selectionEquals, selectionForEffort, selectionForModel, toggleFavorite,
  unavailableFavoriteProviders,
} from '../src/client/logic.ts'
import {
  DEFAULT_EFFORT_LABEL, effortLadder, isRankedEffort, isTopEffort, orderEffortIds,
} from '../src/client/effortLadder.ts'
import { ACCOUNT_PROVIDER_ID, OFFICIAL_PROVIDER_ID, leadingProvider, levelOneSections } from '../src/client/levelOne.ts'
import { dampedTravel, nearestIndex } from '../src/client/detent.ts'
import type { ModelCatalogModel, ModelProviderGroup } from '@deepseek-ai/dsh-api-session-controller/types'

const alpha: ModelCatalogModel = {
  id: 'alpha',
  name: 'Alpha',
  reasoning: {
    efforts: [{ id: 'low', name: '低' }, { id: 'high', name: '高' }],
    defaultEffort: 'high',
  },
}
const beta: ModelCatalogModel = { id: 'beta', name: 'Beta' }
const gamma: ModelCatalogModel = { id: 'gamma', name: 'Gamma' }
const shared: ModelCatalogModel = { id: 'shared', name: '同名模型' }
const mediumModel: ModelCatalogModel = {
  id: 'medium',
  name: 'Medium',
  reasoning: { efforts: [{ id: 'medium', name: '中' }], defaultEffort: 'medium' },
}
const defaultless: ModelCatalogModel = {
  id: 'defaultless',
  name: 'Defaultless',
  reasoning: { efforts: [{ id: 'one', name: '一' }, { id: 'two', name: '二' }] },
}

const groups: ModelProviderGroup[] = [
  { id: 'provider-b', name: '乙供应商', models: [beta, gamma] },
  { id: 'provider-a', name: '甲供应商', models: [alpha] },
  { id: 'provider-c', name: '', models: [shared] },
]

test('provider names are catalog data, never a hardcoded special provider', () => {
  assert.equal(providerDisplayName({ id: 'deepseek-account', name: '账户供应商' }), '账户供应商')
  assert.equal(providerDisplayName({ id: 'provider-c', name: '' }), 'provider-c')
  assert.equal(providerDisplayName({ id: 'x', name: '  X  ' }), 'X')
})

test('favorites filter providers and keep catalog order when not searching', () => {
  assert.deepEqual(searchGroups(groups, [], ''), [])
  const views = searchGroups(groups, ['provider-a', 'provider-b'], '')
  assert.deepEqual(views.map(view => view.id), ['provider-b', 'provider-a'])
  assert.deepEqual(views[0]?.models.map(model => model.id), ['beta', 'gamma'])
  assert.deepEqual(views[1]?.models.map(model => model.id), ['alpha'])
})

test('search matches provider names, model names, and ranks prefixes first', () => {
  const byProvider = searchGroups(groups, ['provider-a', 'provider-b'], '乙供应商')
  assert.deepEqual(byProvider.map(view => view.id), ['provider-b'])
  assert.deepEqual(byProvider[0]?.models.map(model => model.id), ['beta', 'gamma'])

  const byModel = searchGroups(groups, ['provider-a', 'provider-b'], 'beta')
  assert.deepEqual(byModel.map(view => view.id), ['provider-b'])
  assert.deepEqual(byModel[0]?.models.map(model => model.id), ['beta'])

  assert.ok((scoreText('alpha', 'a') ?? 99) < (scoreText('beta', 'a') ?? 99))
  assert.deepEqual(searchGroups(groups, ['provider-a'], 'zzzz'), [])
})

test('the same model id under two providers stays two distinct routes', () => {
  const split: ModelProviderGroup[] = [
    { id: 'one', name: 'One', models: [shared] },
    { id: 'two', name: 'Two', models: [shared] },
  ]
  const current = { provider: 'two', model: 'shared' }
  assert.equal(findModel(split, current)?.group.id, 'two')
  assert.equal(sameRoute(current, 'one', 'shared'), false)
  assert.equal(sameRoute(current, 'two', 'shared'), true)
  assert.deepEqual(selectionForModel(current, 'one', shared), { provider: 'one', model: 'shared' })
})

test('new routes use the new model default; same routes keep a legal existing effort', () => {
  assert.equal(modelDefaultEffort(alpha), 'high')
  assert.equal(legalEffort(alpha, 'low'), 'low')
  assert.equal(legalEffort(alpha, 'bogus'), 'high')
  assert.equal(effectiveEffort({ provider: 'provider-a', model: 'alpha', reasoningEffort: 'low' }, 'provider-a', alpha), 'low')
  assert.equal(effectiveEffort({ provider: 'provider-b', model: 'beta' }, 'provider-a', alpha), 'high')

  assert.deepEqual(selectionForModel(null, 'provider-a', alpha), {
    provider: 'provider-a', model: 'alpha', reasoningEffort: 'high',
  })
  assert.deepEqual(selectionForModel({ provider: 'provider-a', model: 'alpha', reasoningEffort: 'low' }, 'provider-a', alpha), {
    provider: 'provider-a', model: 'alpha', reasoningEffort: 'low',
  })
  assert.deepEqual(selectionForModel({ provider: 'provider-a', model: 'alpha', reasoningEffort: 'high' }, 'provider-a', mediumModel), {
    provider: 'provider-a', model: 'medium', reasoningEffort: 'medium',
  })
  assert.deepEqual(selectionForModel(null, 'provider-b', beta), { provider: 'provider-b', model: 'beta' })
})

test('effort labels and selection helpers stay tied to the declared enum', () => {
  assert.equal(effortLabel(alpha, 'high'), '高')
  assert.equal(effortLabel(alpha, undefined), '默认')
  assert.equal(reasoningSummary(alpha), '默认 高')

  assert.deepEqual(selectionForEffort('provider-a', alpha, 'bogus'), {
    provider: 'provider-a', model: 'alpha', reasoningEffort: 'high',
  })
  assert.deepEqual(selectionForEffort('provider-a', defaultless, undefined), {
    provider: 'provider-a', model: 'defaultless',
  })
  assert.equal(selectionEquals({ provider: 'a', model: 'm', reasoningEffort: 'low' }, {
    provider: 'a', model: 'm', reasoningEffort: 'low',
  }), true)
  assert.equal(selectionEquals({ provider: 'a', model: 'm', reasoningEffort: 'low' }, {
    provider: 'a', model: 'm', reasoningEffort: 'high',
  }), false)
})

test('the strength table covers the documented ids and orders shuffled levels', () => {
  assert.equal(isRankedEffort('none'), true)
  assert.equal(isRankedEffort('off'), true)
  assert.equal(isRankedEffort('on'), true)
  assert.equal(isRankedEffort('ultra'), true)
  assert.equal(isRankedEffort('turbo'), false)

  assert.deepEqual(
    orderEffortIds(['xhigh', 'high', 'low', 'max', 'medium']),
    ['low', 'medium', 'high', 'xhigh', 'max'],
  )
  assert.deepEqual(
    orderEffortIds(['ultra', 'none', 'on', 'minimal', 'light', 'max']),
    ['none', 'minimal', 'light', 'on', 'max', 'ultra'],
  )
  // none and off share the lowest slot; the adapter order breaks the tie.
  assert.deepEqual(orderEffortIds(['low', 'off', 'none', 'medium']), ['off', 'none', 'low', 'medium'])
})

test('unknown effort ids keep their own adapter slot', () => {
  assert.deepEqual(orderEffortIds(['turbo', 'medium', 'high', 'low']), ['turbo', 'low', 'medium', 'high'])
  assert.deepEqual(orderEffortIds(['high', 'turbo', 'low']), ['low', 'turbo', 'high'])
  // The undefined default rung always leads, then known ids fill known slots.
  assert.deepEqual(orderEffortIds(['high', undefined, 'low']), [undefined, 'low', 'high'])
})

test('a model ladder maps the default rung and the host effort to one index', () => {
  const alphaLadder = effortLadder(alpha, 'low')
  assert.deepEqual(alphaLadder.steps.map(step => step.id), ['low', 'high'])
  assert.deepEqual(alphaLadder.steps.map(step => step.name), ['低', '高'])
  assert.equal(alphaLadder.index, 0)
  assert.equal(effortLadder(alpha, 'high').index, 1)

  const defaultlessLadder = effortLadder(defaultless, undefined)
  assert.deepEqual(defaultlessLadder.steps.map(step => step.id), [undefined, 'one', 'two'])
  assert.equal(defaultlessLadder.steps[0]?.name, DEFAULT_EFFORT_LABEL)
  assert.equal(defaultlessLadder.index, 0)
  assert.equal(effortLadder(defaultless, 'two').index, 2)
  assert.equal(effortLadder(defaultless, 'bogus').index, 0)

  // A declared default is a normal declared rung: no extra undefined step.
  assert.deepEqual(effortLadder(alpha, undefined).steps.map(step => step.id), ['low', 'high'])
  assert.deepEqual(effortLadder(beta, undefined), { steps: [], index: 0 })
})

test('shuffled and unknown catalog ids produce the slider ladder without invention', () => {
  const mixed: ModelCatalogModel = {
    id: 'mixed',
    name: 'Mixed',
    reasoning: {
      efforts: [
        { id: 'xhigh', name: '超高' },
        { id: 'mystery', name: '神秘' },
        { id: 'low', name: '低' },
        { id: 'max', name: '最大' },
        { id: 'high', name: '高' },
        { id: 'medium', name: '中' },
      ],
      defaultEffort: 'medium',
    },
  }
  const ladder = effortLadder(mixed, 'medium')
  // Known ids fill the known slots; the unknown id keeps index 1.
  assert.deepEqual(ladder.steps.map(step => step.id), ['low', 'mystery', 'medium', 'high', 'xhigh', 'max'])
  assert.equal(ladder.index, 2)
  assert.equal(isTopEffort(ladder.steps, 5), true)
  assert.equal(isTopEffort(ladder.steps, 4), false)
  assert.equal(isTopEffort(ladder.steps.slice(0, 1), 0), false)

  const blank: ModelCatalogModel = {
    id: 'blank',
    name: 'Blank',
    reasoning: { efforts: [{ id: 'weird', name: '   ' }], defaultEffort: 'weird' },
  }
  assert.deepEqual(effortLadder(blank, 'weird').steps, [{ id: 'weird', name: 'weird' }])
})

test('unavailable favorites are missing, failed, or empty providers only', () => {
  const state = {
    groups: [
      { id: 'provider-a', name: '甲供应商', models: [alpha] },
      { id: 'empty', name: '空供应商', models: [] },
    ],
    failures: [{ id: 'failed', name: '失败供应商', message: '连接超时' }],
  }
  const rows = unavailableFavoriteProviders(['provider-a', 'missing', 'failed', 'empty', 'missing'], state)
  assert.deepEqual(rows.map(row => row.id), ['missing', 'failed', 'empty'])
  assert.equal(rows[1]?.message, '连接超时')
  assert.equal(rows[2]?.message, '此供应商当前没有可用模型')
})

test('manage roster includes loaded, failed, and vanished favorites once', () => {
  const rows = manageProviders({
    groups: [
      { id: 'provider-a', name: '甲供应商', models: [alpha] },
      { id: 'empty', name: '空供应商', models: [] },
    ],
    failures: [{ id: 'failed', name: '失败供应商', message: '连接超时' }],
  }, ['provider-a', 'missing', 'failed', 'provider-a'])
  assert.deepEqual(rows.map(row => row.id), ['provider-a', 'empty', 'failed', 'missing'])
  assert.equal(rows[0]?.available, true)
  assert.equal(rows[1]?.failure, '此供应商当前没有可用模型')
  assert.equal(rows[2]?.failure, '连接超时')
  assert.equal(rows[3]?.failure, '当前模型目录中没有此供应商')
})

test('favorites toggle and merge without duplicates or unbounded growth', () => {
  assert.deepEqual(toggleFavorite(['a', 'b'], 'a'), ['b'])
  assert.deepEqual(toggleFavorite(['a'], 'b'), ['a', 'b'])
  assert.deepEqual(mergeFavorites(['a'], ['b', 'a', 'c']), ['a', 'b', 'c'])
  const many = Array.from({ length: 240 }, (_, index) => 'p' + index)
  assert.equal(mergeFavorites([], many).length, 200)
})

test('catalog settled only after ready or error', () => {
  assert.equal(catalogSettled({ status: 'loading' }), false)
  assert.equal(catalogSettled({ status: 'idle' }), false)
  assert.equal(catalogSettled({ status: 'ready' }), true)
  assert.equal(catalogSettled({ status: 'error' }), true)
  assert.equal(modelEfforts(alpha).length, 2)
  assert.equal(modelEfforts(beta).length, 0)
})


test('configured level-one shows only checked providers; unconfigured keeps first-open defaults', () => {
  assert.equal(OFFICIAL_PROVIDER_ID, 'deepseek-official')
  assert.equal(ACCOUNT_PROVIDER_ID, 'deepseek-account')

  const catalog: ModelProviderGroup[] = [
    { id: 'provider-a', name: '甲供应商', models: [alpha] },
    { id: 'deepseek-account', name: '账户', models: [beta] },
    { id: 'deepseek-official', name: '官方', models: [gamma] },
    { id: 'empty', name: '空', models: [] },
  ]
  assert.equal(leadingProvider(catalog)?.id, 'deepseek-official')
  assert.deepEqual(levelOneSections(catalog, [], false).map(view => view.id), ['deepseek-official'])
  assert.deepEqual(levelOneSections(catalog, [], true).map(view => view.id), [])
  assert.deepEqual(
    levelOneSections(catalog, ['provider-a', 'deepseek-official', 'missing'], true).map(view => view.id),
    ['provider-a', 'deepseek-official'],
  )
  assert.deepEqual(levelOneSections(catalog, ['provider-a']).map(view => view.id), ['provider-a'])
  const officialEmpty: ModelProviderGroup[] = [
    { id: 'deepseek-account', name: '账户', models: [beta] },
    { id: 'deepseek-official', name: '官方', models: [] },
    { id: 'provider-a', name: '甲供应商', models: [alpha] },
  ]
  assert.equal(leadingProvider(officialEmpty)?.id, 'deepseek-account')
  assert.deepEqual(levelOneSections(officialEmpty, ['provider-a']).map(view => view.id), ['provider-a'])
  const ordinary: ModelProviderGroup[] = [
    { id: 'empty', name: '空', models: [] },
    { id: 'provider-b', name: '乙供应商', models: [beta] },
    { id: 'provider-a', name: '甲供应商', models: [alpha] },
  ]
  assert.equal(leadingProvider(ordinary), undefined)
  assert.deepEqual(levelOneSections(ordinary, [], false).map(view => view.id), ['provider-b', 'provider-a'])
})

test('the more-models search covers every provider, not only favourites', () => {
  assert.deepEqual(searchAllGroups(groups, '').map(view => view.id), ['provider-b', 'provider-a', 'provider-c'])
  assert.deepEqual(searchAllGroups(groups, '乙供应商').map(view => view.id), ['provider-b'])
  assert.deepEqual(searchAllGroups(groups, 'gamma').map(view => view.models.map(model => model.id)), [['gamma']])
  assert.deepEqual(searchAllGroups([], ''), [])
})

test('the detent transfer fixes every stop and stays monotone', () => {
  const span = 267
  const steps = 4
  assert.equal(dampedTravel(0, span, steps), 0)
  assert.equal(dampedTravel(span, span, steps), span)
  assert.equal(dampedTravel(30, 0, steps), 30)
  assert.equal(dampedTravel(30, span, 1), 30)

  let previous = -1
  for (let step = 0; step <= 400; step += 1) {
    const raw = (span * step) / 400
    const travel = dampedTravel(raw, span, steps)
    assert.ok(travel >= previous - 1e-9, 'travel must not go backwards')
    assert.ok(travel >= raw - span / (steps - 1) / Math.PI + 1e-9 || raw === 0 || raw === span)
    previous = travel
  }

  const segment = span / (steps - 1)
  // A quarter of the way out of a stop lags well behind the pointer.
  assert.ok(dampedTravel(segment * 0.25, span, steps) < segment * 0.25 - 1)
  // The midpoint catches up exactly, so a release there is the next rung's edge.
  assert.ok(Math.abs(dampedTravel(segment * 0.5, span, steps) - segment * 0.5) < 1e-9)
  // Every stop is a fixed point.
  for (let index = 0; index < steps; index += 1) {
    assert.ok(Math.abs(dampedTravel(segment * index, span, steps) - segment * index) < 1e-9)
  }

  assert.equal(nearestIndex(0, span, steps), 0)
  assert.equal(nearestIndex(span, span, steps), steps - 1)
  assert.equal(nearestIndex(segment * 0.5 - 0.1, span, steps), 0)
  assert.equal(nearestIndex(segment * 0.5 + 0.1, span, steps), 1)
  // Before the track is measured there is no travel; the first rung is the safe answer.
  assert.equal(nearestIndex(10, 0, 3), 0)
  assert.equal(nearestIndex(999, span, 1), 0)
})
