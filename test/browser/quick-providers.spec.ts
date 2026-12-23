/**
 * Browser contract for the composer model seat.
 *
 * The fixture mounts the REAL SlotCore registry with a native-shaped default
 * occupant and its label/options declarations, then runs the plugin's real
 * apply(). Assertions therefore cover election, disposal, the single-seat
 * invariant, and the actual card/slider interactions inside a bottom composer
 * toolbar that mirrors the host.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from '@playwright/test'

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))))
const harness = readFileSync(join(root, 'test-dist/harness.js'), 'utf8')

const REASONING = {
  efforts: [
    { id: 'low', name: '低' },
    { id: 'medium', name: '中' },
    { id: 'high', name: '高' },
    { id: 'max', name: '最大' },
  ],
  defaultEffort: 'medium',
}

function groups(): unknown[] {
  return [
    {
      id: 'deepseek-account',
      name: 'DeepSeek 账户',
      models: [{ id: 'account-flash', name: 'Flash' }],
    },
    {
      id: 'deepseek-official',
      name: 'DeepSeek',
      models: [
        { id: 'deepseek-chat', name: 'DeepSeek Chat', description: '通用对话模型', reasoning: REASONING },
        { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner', reasoning: REASONING },
      ],
    },
    {
      id: 'provider-a',
      name: '示例供应商',
      models: [
        { id: 'alpha', name: 'Alpha 模型', description: '用于第二屏的示例' },
        { id: 'beta', name: 'Beta 模型' },
      ],
    },
  ]
}

const PUBLIC_CATALOG = 'https://openrouter.ai/api/v1/models'

const CURRENT = { provider: 'deepseek-official', model: 'deepseek-reasoner', reasoningEffort: 'medium' }

interface MountOptions {
  [key: string]: unknown
}

async function setup(page: Page, options: MountOptions = {}): Promise<void> {
  // A routable origin (no server) is needed: localStorage on about:blank is an
  // opaque origin, and the plugin's preference bridge deliberately degrades
  // when storage throws.
  const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body></body></html>'
  await page.route('http://fixture.test/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: html }))
  await page.route(PUBLIC_CATALOG, route => route.fulfill({ json: { data: [] } }))
  await page.goto('http://fixture.test/')
  await page.addScriptTag({ content: harness })
  await page.waitForFunction(() => '__QP_TEST__' in window)
  await page.evaluate((value) => {
    (window as unknown as { __QP_TEST__: { mount: (options: unknown) => void } }).__QP_TEST__.mount(value)
  }, options)
}

async function diagnostics(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(() => (window as unknown as {
    __QP_TEST__: { diagnostics: () => Record<string, unknown> }
  }).__QP_TEST__.diagnostics())
}

async function selectCalls(page: Page): Promise<unknown[]> {
  return page.evaluate(() => (window as unknown as {
    __QP_TEST__: { getSelectCalls: () => unknown[] }
  }).__QP_TEST__.getSelectCalls())
}

async function saveCalls(page: Page): Promise<unknown[]> {
  return page.evaluate(() => (window as unknown as {
    __QP_TEST__: { getSaveCalls: () => unknown[] }
  }).__QP_TEST__.getSaveCalls())
}

test('both menus show sourced sentences, including for models added to a live catalog', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  const routeUrl: string[] = []
  await page.route(PUBLIC_CATALOG, async route => {
    routeUrl.push(route.request().url())
    await route.fulfill({ json: { data: [
      { id: 'public/deepseek-chat', description: 'This must not override the supplier.' },
      { id: 'vendor/short-3', description: 'This model belongs to a new series. It is designed for advanced reasoning, coding,...' },
      { id: 'vendor/deepseek-reasoner', description: 'It has a mixture-of-experts architecture. It is designed for difficult reasoning and planning. This sentence should not show.' },
      { id: 'vendor/new-6.2', canonical_slug: 'vendor/new-6.2-20260101', description: '擅长从截图读出信息，适合分析图文混排的资料。还有下一句，不应显示。' },
      { id: 'one/ambiguous-2', description: 'Good at coding.' },
      { id: 'two/ambiguous-2', description: 'Good at coding.' },
    ] } })
  })
  await page.locator('.dsh-qp-model-btn').click()
  await page.locator('.dsh-qp-more').click()
  const panels = ['.dsh-qp-model-pop', '.dsh-qp-side-pop']
  for (const panel of panels) {
    const rows = page.locator(panel + ' .dsh-qp-row')
    await expect(rows.filter({ hasText: 'DeepSeek Chat' }).locator('.dsh-qp-row-desc')).toHaveText('通用对话模型')
    await expect(rows.filter({ hasText: 'DeepSeek Reasoner' }).locator('.dsh-qp-row-desc')).toHaveText('It is designed for difficult reasoning and planning.')
  }
  await page.evaluate(() => (window as unknown as { __QP_TEST__: { setDirectory: (patch: unknown) => void } }).__QP_TEST__.setDirectory({
    groups: [{ id: 'deepseek-official', name: '测试供应商', models: [
      { id: 'custom-port', name: 'New 6.2', description: '  ' },
      { id: 'private-id', name: '我的自定义别名' },
      { id: 'short-3', name: '截断过的公开简介' },
      { id: 'ambiguous-2', name: 'Ambiguous 2' },
      { id: 'vendor/new-6.2-20260101', name: '有公开标准 ID 的别名' },
    ] }],
  }))
  for (const panel of panels) {
    const rows = page.locator(panel + ' .dsh-qp-row')
    await expect(rows).toHaveCount(5)
    await expect(rows.nth(0).locator('.dsh-qp-row-desc')).toHaveText('擅长从截图读出信息，适合分析图文混排的资料。')
    await expect(rows.nth(1).locator('.dsh-qp-row-desc')).toHaveCount(0)
    await expect(rows.nth(2).locator('.dsh-qp-row-desc')).toHaveText('It is designed for advanced reasoning and coding.')
    await expect(rows.nth(3).locator('.dsh-qp-row-desc')).toHaveCount(0)
    await expect(rows.nth(4).locator('.dsh-qp-row-desc')).toHaveText('擅长从截图读出信息，适合分析图文混排的资料。')
  }
  expect(routeUrl).toEqual([PUBLIC_CATALOG])
})

test('a failed public listing does not block choosing a model or show a fake introduction', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await page.route(PUBLIC_CATALOG, route => route.abort('failed'))
  await page.locator('.dsh-qp-model-btn').click()
  const card = page.locator('.dsh-qp-model-pop')
  const missing = card.locator('.dsh-qp-row', { hasText: 'DeepSeek Reasoner' })
  await expect(missing.locator('.dsh-qp-row-desc')).toHaveCount(0)
  await card.locator('.dsh-qp-row', { hasText: 'DeepSeek Chat' }).click()
  await expect.poll(async () => (await selectCalls(page)).length).toBe(1)
})

test('shows and toggles the official multi-agent Team mode when its projection exists', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT, team: true })
  await page.locator('.dsh-qp-model-btn').click()
  const team = page.locator('.dsh-qp-team-row')
  await expect(team).toHaveAttribute('aria-checked', 'false')
  await expect(team).toContainText('多智能体协作')
  await team.click()
  await expect(team).toHaveAttribute('aria-checked', 'true')
  await expect(team).toContainText('开启')
})

test('resolves optional Team Remote under Cordis namespace access checks and wins the slot', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT, team: true, strictCordis: true })
  await expect(page.locator('.dsh-qp-root')).toHaveCount(1)
  await page.locator('.dsh-qp-model-btn').click()
  await page.locator('.dsh-qp-team-row').click()
  await expect(page.locator('.dsh-qp-team-row')).toHaveAttribute('aria-checked', 'true')
})

test('does not show a multi-agent row when the official Team service is absent', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-model-btn').click()
  await expect(page.locator('.dsh-qp-team-row')).toHaveCount(0)
})

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
})

test('the plugin wins the real single slot and leaves conversation.input.left unregistered', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT, favorites: [] })
  const state = await diagnostics(page)
  expect(state['entryCount']).toBe(2)
  expect(state['winnerCount']).toBe(1)
  expect(state['winnerPriority']).toBe(-100)
  expect(state['winnerIsPlugin']).toBe(true)
  expect(state['leftDeclared']).toBe(false)
  expect(state['leftEntryCount']).toBe(0)
  expect(state['labelDeclared']).toBe(true)
  expect(state['optionsDeclared']).toBe(true)
  await expect(page.locator('.dsh-qp-box')).toHaveCount(1)
  await expect(page.locator('[data-native-seat]')).toHaveCount(0)
  await expect(page.locator('.dsh-qp-model-btn')).toBeVisible()
})

test('disposal restores the native occupant and leaves no portal, listener, or style', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-model-btn').click()
  await expect(page.locator('.dsh-qp-model-pop')).toBeVisible()

  const state = await page.evaluate(() => (window as unknown as {
    __QP_TEST__: { disposePlugin: () => Record<string, unknown> }
  }).__QP_TEST__.disposePlugin())
  expect(state['winnerIsPlugin']).toBe(false)
  // The native entry registers without an explicit priority, which defaults to 0.
  expect(state['winnerPriority'] ?? 0).toBe(0)
  expect(state['winnerCount']).toBe(1)
  expect(state['styleCount']).toBe(0)
  expect(state['popCount']).toBe(0)
  expect(state['seatCount']).toBe(0)
  expect(state['leftEntryCount']).toBe(0)
  await expect(page.locator('[data-native-seat]')).toHaveCount(1)

  // Re-enabling repeatedly must not leave a second style or a stale portal.
  for (let cycle = 0; cycle < 3; cycle += 1) {
    await setup(page, { groups: groups(), current: CURRENT })
    await page.locator('.dsh-qp-model-btn').click()
    await expect(page.locator('.dsh-qp-model-pop')).toBeVisible()
    const closed = await page.evaluate(() => (window as unknown as {
      __QP_TEST__: { disposePlugin: () => Record<string, unknown> }
    }).__QP_TEST__.disposePlugin())
    expect(closed['styleCount']).toBe(0)
    expect(closed['popCount']).toBe(0)
  }
  await setup(page, { groups: groups(), current: CURRENT })
  const final = await diagnostics(page)
  expect(final['styleCount']).toBe(1)
  expect(final['popCount']).toBe(0)
  expect(final['seatCount']).toBe(1)
  expect(final['winnerPriority']).toBe(-100)
})

test('the first open has selectable models even with no favourites, official provider first', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT, favorites: [] })
  await page.locator('.dsh-qp-model-btn').click()
  const card = page.locator('.dsh-qp-model-pop')
  await expect(card).toBeVisible()
  await expect(card.locator('.dsh-qp-group-name').first()).toHaveText('DeepSeek')
  await expect(card.locator('.dsh-qp-row', { hasText: 'DeepSeek Chat' })).toBeVisible()
  await expect(card.locator('.dsh-qp-row', { hasText: 'DeepSeek Reasoner' })).toBeVisible()
  await expect(card.locator('.dsh-qp-group-name', { hasText: 'DeepSeek 账户' })).toHaveCount(0)
  await expect(card).not.toContainText('快捷供应商')
  await expect(card.locator('.dsh-qp-more')).toContainText('更多模型')

  const rect = await card.boundingBox()
  expect(rect).not.toBeNull()
  expect(rect?.width).toBeGreaterThanOrEqual(248)
  expect(rect?.width).toBeLessThanOrEqual(360)

  const seat = await page.locator('.dsh-qp-box').boundingBox()
  expect(seat).not.toBeNull()
  expect(Math.abs((rect!.x + rect!.width) - (seat!.x + seat!.width))).toBeLessThanOrEqual(1)
  expect(Math.abs(seat!.y - (rect!.y + rect!.height) - 6)).toBeLessThanOrEqual(1)
  expect(rect!.y + rect!.height).toBeLessThan(seat!.y)
})

test('the account provider leads when official has no models; favourites follow it', async ({ page }) => {
  const withoutOfficial = (groups() as Array<Record<string, unknown>>).filter(group => group['id'] !== 'deepseek-official')
  await setup(page, { groups: withoutOfficial, current: { provider: 'deepseek-account', model: 'account-flash' }, favorites: ['provider-a'] })
  await page.locator('.dsh-qp-model-btn').click()
  const names = page.locator('.dsh-qp-model-pop .dsh-qp-group-name')
  await expect(names).toHaveCount(2)
  await expect(names.nth(0)).toHaveText('DeepSeek 账户')
  await expect(names.nth(1)).toHaveText('示例供应商')
})

test('hover opens after the intent delay, click opens immediately, outside and Escape close', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  const trigger = page.locator('.dsh-qp-model-btn')
  const card = page.locator('.dsh-qp-model-pop')

  const box = await trigger.boundingBox()
  expect(box).not.toBeNull()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await page.waitForTimeout(60)
  await expect(card).toHaveCount(0)
  await page.waitForTimeout(220)
  await expect(card).toBeVisible()

  await page.mouse.move(12, 12)
  await page.waitForTimeout(320)
  await expect(card).toHaveCount(0)

  await trigger.click()
  await expect(card).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card).toHaveCount(0)

  await trigger.click()
  await expect(card).toBeVisible()
  await page.mouse.click(24, 24)
  await expect(card).toHaveCount(0)
})

test('sourced introductions use compact two-line rows and unknown models stay one-line', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT, favorites: [] })
  await page.locator('.dsh-qp-model-btn').click()
  const described = page.locator('.dsh-qp-row', { hasText: '通用对话模型' })
  const fallback = page.locator('.dsh-qp-row', { hasText: 'DeepSeek Reasoner' })
  expect((await described.boundingBox())?.height).toBe(34)
  expect((await fallback.boundingBox())?.height).toBe(27)
  const fonts = await page.evaluate(() => {
    const group = document.querySelector('.dsh-qp-group-name')
    const name = document.querySelector('.dsh-qp-row-name')
    const desc = document.querySelector('.dsh-qp-row-desc')
    return {
      group: group === null ? '' : getComputedStyle(group).fontSize,
      name: name === null ? '' : getComputedStyle(name).fontSize,
      desc: desc === null ? '' : getComputedStyle(desc).fontSize,
    }
  })
  expect(fonts).toEqual({ group: '11px', name: '13px', desc: '11px' })
})

test('choosing a model submits once and closes; the same selection sends no request', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-model-btn').click()
  await page.locator('.dsh-qp-row', { hasText: 'DeepSeek Chat' }).click()
  await expect.poll(async () => (await selectCalls(page)).length).toBe(1)
  expect((await selectCalls(page))[0]).toEqual({
    provider: 'deepseek-official', model: 'deepseek-chat', reasoningEffort: 'medium',
  })
  await expect(page.locator('.dsh-qp-model-pop')).toHaveCount(0)

  await page.locator('.dsh-qp-model-btn').click()
  await page.locator('.dsh-qp-row', { hasText: 'DeepSeek Reasoner' }).click()
  await expect(page.locator('.dsh-qp-model-pop')).toHaveCount(0)
  expect((await selectCalls(page)).length).toBe(1)
})

test('more models opens the side card, searches all providers, and survives crossing the gap', async ({ page }) => {
  // Leave space for the widest side card to exercise the right-side seam.
  await page.setViewportSize({ width: 1600, height: 800 })
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-model-btn').click()
  await page.locator('.dsh-qp-more', { hasText: '更多模型' }).click()
  const side = page.locator('.dsh-qp-side-pop')
  await expect(side).toBeVisible()
  await expect(side.locator('.dsh-qp-search')).toBeVisible()
  await expect(side.locator('.dsh-qp-group-name', { hasText: '示例供应商' })).toBeVisible()
  await expect(side.locator('.dsh-qp-more')).toContainText('管理快捷供应商')

  const modelCard = await page.locator('.dsh-qp-model-pop').boundingBox()
  const sideBox = await side.boundingBox()
  expect(modelCard).not.toBeNull()
  expect(sideBox).not.toBeNull()
  expect(Math.abs(sideBox!.x - (modelCard!.x + modelCard!.width) - 6)).toBeLessThanOrEqual(2)

  // Cross the 6px seam from the "more models" row; the close delay must not win.
  const moreBox = await page.locator('.dsh-qp-model-pop .dsh-qp-more').boundingBox()
  expect(moreBox).not.toBeNull()
  const seamY = moreBox!.y + moreBox!.height / 2
  await page.mouse.move(moreBox!.x + moreBox!.width / 2, seamY)
  await page.mouse.move(modelCard!.x + modelCard!.width + 3, seamY)
  await page.waitForTimeout(160)
  await expect(side).toBeVisible()
  await page.mouse.move(sideBox!.x + 40, seamY)
  await page.waitForTimeout(160)
  await expect(side).toBeVisible()

  await side.locator('.dsh-qp-search').fill('Alpha')
  await expect(side.locator('.dsh-qp-row', { hasText: 'Alpha 模型' })).toBeVisible()
  await expect(side.locator('.dsh-qp-row', { hasText: 'Beta 模型' })).toHaveCount(0)
  await side.locator('.dsh-qp-search').fill('')
  await side.locator('.dsh-qp-more').click()
  await expect(side.locator('.dsh-qp-manage-title')).toHaveText('管理快捷供应商')
})

test('a hover-opened card survives the first click and closes on the second', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  const trigger = page.locator('.dsh-qp-model-btn')
  const card = page.locator('.dsh-qp-model-pop')
  const box = await trigger.boundingBox()
  expect(box).not.toBeNull()
  const point = { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 }
  await page.mouse.move(point.x, point.y)
  await page.waitForTimeout(220)
  await expect(card).toBeVisible()
  // The press takes ownership instead of toggling the card shut.
  await page.mouse.click(point.x, point.y)
  await expect(card).toBeVisible()
  await page.mouse.click(point.x, point.y)
  await expect(card).toHaveCount(0)
})

test('more models only opens on click and stays open across pointer movement', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-model-btn').click()
  const card = page.locator('.dsh-qp-model-pop')
  const side = page.locator('.dsh-qp-side-pop')
  const more = card.locator('.dsh-qp-more', { hasText: '更多模型' })
  await more.hover()
  await page.waitForTimeout(320)
  await expect(side).toHaveCount(0)
  await more.click()
  await expect(side).toBeVisible()
  await card.locator('.dsh-qp-row').first().hover()
  await expect(side).toBeVisible()
  await page.mouse.move(12, 12)
  await page.waitForTimeout(320)
  await expect(side).toBeVisible()
  await more.click()
  await expect(side).toHaveCount(0)
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(side).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(side).toHaveCount(0)
  await expect(card).toHaveCount(0)
})

test('a rejected selection is a selection error, not a catalog load failure, and stays retryable', async ({ page }) => {
  await setup(page, {
    groups: groups(),
    current: CURRENT,
    selectResult: { ok: false, error: { code: 'session/writer-held', message: 'busy' } },
  })
  await page.locator('.dsh-qp-model-btn').click()
  const card = page.locator('.dsh-qp-model-pop')
  await card.locator('.dsh-qp-row', { hasText: 'DeepSeek Chat' }).click()
  const error = card.locator('.dsh-qp-error')
  await expect(error).toContainText('会话正在写入')
  await expect(error).not.toContainText('加载失败')
  await expect(card.locator('.dsh-qp-state-error')).toHaveCount(0)
  await expect(card).toBeVisible()
  // The same rejected route can be chosen again; a row for the current route
  // would correctly send no request.
  await card.locator('.dsh-qp-row', { hasText: 'DeepSeek Chat' }).click()
  await expect.poll(async () => (await selectCalls(page)).length).toBe(2)
})

test('managing favourites saves the provider ids and a failed provider can be removed', async ({ page }) => {
  await setup(page, {
    groups: groups(),
    current: CURRENT,
    favorites: ['provider-a', 'dead-provider'],
    failures: [{ id: 'dead-provider', name: '失效供应商', message: '连接超时' }],
  })
  await page.locator('.dsh-qp-model-btn').click()
  await page.locator('.dsh-qp-more', { hasText: '更多模型' }).click()
  await page.locator('.dsh-qp-side-pop .dsh-qp-more').click()
  const manage = page.locator('.dsh-qp-side-pop')
  await expect(manage.locator('.dsh-qp-manage-title')).toHaveText('管理快捷供应商')
  const dead = manage.locator('.dsh-qp-manage-row', { hasText: '失效供应商' })
  await expect(dead).toHaveAttribute('data-checked', 'true')
  await dead.click()
  await expect(dead).not.toHaveAttribute('data-checked', 'true')
  const saves = await saveCalls(page)
  expect(saves.length).toBe(1)
  expect((saves[0] as { favorites: string[] }).favorites).toEqual(['provider-a'])
})

test('the effort button exists only for reasoning models and opens the compact card', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await expect(page.locator('.dsh-qp-effort-btn')).toBeVisible()
  await page.locator('.dsh-qp-effort-btn').click()
  const card = page.locator('.dsh-qp-effort-pop')
  await expect(card).toBeVisible()
  await expect(card.locator('.dsh-qp-effort-label')).toHaveText('推理等级')
  await expect(card.locator('.dsh-qp-effort-value')).toHaveText('中')

  const label = await card.locator('.dsh-qp-effort-label').boundingBox()
  const value = await card.locator('.dsh-qp-effort-value').boundingBox()
  expect(label).not.toBeNull()
  expect(value).not.toBeNull()
  expect(value!.x).toBeGreaterThan(label!.x)
  expect(value!.x - (label!.x + label!.width)).toBeLessThan(14)

  const cardBox = await card.boundingBox()
  expect(cardBox!.width).toBeGreaterThanOrEqual(264)
  expect(cardBox!.width).toBeLessThanOrEqual(320)
  const seat = await page.locator('.dsh-qp-box').boundingBox()
  expect(Math.abs((cardBox!.x + cardBox!.width) - (seat!.x + seat!.width))).toBeLessThanOrEqual(1)
  expect(Math.abs(seat!.y - (cardBox!.y + cardBox!.height) - 6)).toBeLessThanOrEqual(1)
  await expect(card.locator('.dsh-qp-effort-ends')).toContainText('更快')
  await expect(card.locator('.dsh-qp-effort-ends')).toContainText('更强')

  const track = await card.locator('.dsh-qp-effort-track').boundingBox()
  expect(track!.height).toBe(30)
  const knob = await card.locator('.dsh-qp-effort-knob').boundingBox()
  expect(knob!.width).toBe(16)
  expect(knob!.height).toBe(30)
  const knobStyle = await card.locator('.dsh-qp-effort-knob').evaluate((element) => ({
    background: getComputedStyle(element).backgroundColor,
    radius: getComputedStyle(element).borderRadius,
  }))
  expect(knobStyle.background).toBe('rgb(255, 255, 255)')
  expect(knobStyle.radius).toBe('5px')

  // The two cards are mutually exclusive.
  await page.locator('.dsh-qp-model-btn').click()
  await expect(page.locator('.dsh-qp-model-pop')).toBeVisible()
  await expect(page.locator('.dsh-qp-effort-pop')).toHaveCount(0)
})

test('effort opens only on click and ignores hover switching or pointer leave', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  const trigger = page.locator('.dsh-qp-effort-btn')
  const card = page.locator('.dsh-qp-effort-pop')
  await trigger.hover()
  await page.waitForTimeout(320)
  await expect(card).toHaveCount(0)
  await page.locator('.dsh-qp-model-btn').click()
  await trigger.hover()
  await page.waitForTimeout(320)
  await expect(card).toHaveCount(0)
  await expect(page.locator('.dsh-qp-model-pop')).toBeVisible()
  await trigger.click()
  await expect(card).toBeVisible()
  await page.locator('.dsh-qp-model-btn').hover()
  await page.waitForTimeout(320)
  await expect(card).toBeVisible()
  await expect(page.locator('.dsh-qp-model-pop')).toHaveCount(0)
  await page.mouse.move(12, 12)
  await page.waitForTimeout(320)
  await expect(card).toBeVisible()
  await trigger.click()
  await expect(card).toHaveCount(0)
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(card).toBeVisible()
  await page.mouse.click(12, 12)
  await expect(card).toHaveCount(0)
})

test('a single-rung model shows the fixed level and never requests', async ({ page }) => {
  await setup(page, {
    groups: [{
      id: 'deepseek-official',
      name: 'DeepSeek',
      models: [{
        id: 'solo',
        name: 'Solo',
        reasoning: { efforts: [{ id: 'high', name: '高' }], defaultEffort: 'high' },
      }],
    }],
    current: { provider: 'deepseek-official', model: 'solo', reasoningEffort: 'high' },
  })
  await expect(page.locator('.dsh-qp-effort-btn')).toHaveText('高')
  await page.locator('.dsh-qp-effort-btn').click()
  const card = page.locator('.dsh-qp-effort-pop')
  await expect(card).toBeVisible()
  await expect(card.locator('.dsh-qp-effort-label')).toHaveText('推理等级')
  await expect(card.locator('.dsh-qp-effort-value')).toHaveText('高')
  await expect(card.locator('.dsh-qp-effort-track')).toHaveCount(0)
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowRight')
  expect((await selectCalls(page)).length).toBe(0)
})

test('a busy directory disables every model row and sends no request', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT, status: 'selecting' })
  await page.locator('.dsh-qp-model-btn').click()
  await expect(page.locator('.dsh-qp-model-pop')).toBeVisible()
  const row = page.locator('.dsh-qp-row', { hasText: 'DeepSeek Chat' })
  await expect(row).toBeDisabled()
  await row.click({ force: true })
  expect((await selectCalls(page)).length).toBe(0)
  await expect(page.locator('.dsh-qp-model-pop')).toBeVisible()
})

test('a drag that leaves the card never closes it mid-gesture', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-effort-btn').click()
  const track = page.locator('.dsh-qp-effort-track')
  const box = await track.boundingBox()
  await page.mouse.move(box!.x + box!.width * 0.4, box!.y + 15)
  await page.mouse.down()
  await page.mouse.move(120, 180, { steps: 6 })
  await page.waitForTimeout(320)
  await expect(page.locator('.dsh-qp-effort-pop')).toBeVisible()
  await page.mouse.up()
  await expect(page.locator('.dsh-qp-effort-pop')).toBeVisible()
})

test('a model without reasoning metadata shows no effort button', async ({ page }) => {
  await setup(page, {
    groups: [{ id: 'deepseek-official', name: 'DeepSeek', models: [{ id: 'plain', name: 'Plain' }] }],
    current: { provider: 'deepseek-official', model: 'plain' },
  })
  await expect(page.locator('.dsh-qp-model-btn')).toBeVisible()
  await expect(page.locator('.dsh-qp-effort-btn')).toHaveCount(0)
})

test('dragging the slider tracks continuously, commits once on release, and paints the apex', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-effort-btn').click()
  const track = page.locator('.dsh-qp-effort-track')
  const box = await track.boundingBox()
  expect(box).not.toBeNull()

  await page.mouse.move(box!.x + box!.width * 0.5, box!.y + 15)
  await page.mouse.down()
  await page.mouse.move(box!.x + box!.width * 0.8, box!.y + 15, { steps: 4 })
  const mid = await page.locator('.dsh-qp-effort-value').textContent()
  expect(mid).toBe('高')
  await page.mouse.move(box!.x + box!.width - 8, box!.y + 15, { steps: 8 })
  await expect(page.locator('.dsh-qp-effort-value')).toHaveText('最大')
  await expect(page.locator('.dsh-qp-effort')).toHaveAttribute('data-apex', 'true')
  expect(await page.locator('.dsh-qp-effort-matrix').evaluate(element => getComputedStyle(element).display)).toBe('block')
  expect(await page.locator('.dsh-qp-effort-fill').evaluate(element => getComputedStyle(element).opacity)).toBe('0')

  await page.mouse.up()
  await expect.poll(async () => (await selectCalls(page)).length).toBe(1)
  expect((await selectCalls(page))[0]).toEqual({
    provider: 'deepseek-official', model: 'deepseek-reasoner', reasoningEffort: 'max',
  })
  await expect(page.locator('.dsh-qp-effort-value')).toHaveText('最大')
})

test('Escape during a drag cancels without submitting, and the card stays open', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-effort-btn').click()
  const track = page.locator('.dsh-qp-effort-track')
  const box = await track.boundingBox()
  await page.mouse.move(box!.x + box!.width * 0.2, box!.y + 15)
  await page.mouse.down()
  await page.mouse.move(box!.x + box!.width * 0.8, box!.y + 15, { steps: 3 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  const calls = await selectCalls(page)
  expect(calls.length).toBe(0)
  await expect(page.locator('.dsh-qp-effort-pop')).toBeVisible()
  await expect(page.locator('.dsh-qp-effort-value')).toHaveText('中')

  await page.keyboard.press('Escape')
  await expect(page.locator('.dsh-qp-effort-pop')).toHaveCount(0)
})

test('keyboard Home/End commit a rung and reduced motion stops the matrix animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-effort-btn').click()
  const track = page.locator('.dsh-qp-effort-track')
  await track.focus()
  await page.keyboard.press('End')
  await expect.poll(async () => (await selectCalls(page)).length).toBe(1)
  expect((await selectCalls(page))[0]).toEqual({
    provider: 'deepseek-official', model: 'deepseek-reasoner', reasoningEffort: 'max',
  })
  await expect(page.locator('.dsh-qp-effort')).toHaveAttribute('data-apex', 'true')
  expect(await page.locator('.dsh-qp-effort-matrix').evaluate(element => getComputedStyle(element).animationName)).toBe('none')
})

test('a failed effort request rolls the knob back; a changed route clears the stale failure', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT, selectResult: 'defer' })
  await page.locator('.dsh-qp-effort-btn').click()
  const track = page.locator('.dsh-qp-effort-track')
  const box = await track.boundingBox()
  await page.mouse.move(box!.x + box!.width - 8, box!.y + 15)
  await page.mouse.down()
  await page.mouse.up()
  await expect(page.locator('.dsh-qp-effort-value')).toHaveText('最大')
  await page.evaluate(() => {
    (window as unknown as {
      __QP_TEST__: { resolveSelect: (outcome: unknown) => void }
    }).__QP_TEST__.resolveSelect({ ok: false, error: { code: 'session/writer-held', message: 'busy' } })
  })
  await expect(page.locator('.dsh-qp-effort-pop .dsh-qp-error')).toBeVisible()
  await expect(page.locator('.dsh-qp-effort-value')).toHaveText('中')
})

test('locked and revoked access never open a card', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT, locked: true })
  await page.locator('.dsh-qp-model-btn').click({ force: true })
  await expect(page.locator('.dsh-qp-model-pop')).toHaveCount(0)
  await page.locator('.dsh-qp-effort-btn').click({ force: true })
  await expect(page.locator('.dsh-qp-effort-pop')).toHaveCount(0)

  await setup(page, { groups: groups(), current: CURRENT, access: false })
  await page.locator('.dsh-qp-model-btn').click({ force: true })
  await expect(page.locator('.dsh-qp-model-pop')).toHaveCount(0)
})

test('switching sessions rebinds the seat to the new directory projection', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await expect(page.locator('.dsh-qp-model-text')).toHaveText('DeepSeek Reasoner')
  await page.locator('.dsh-qp-model-btn').click()
  await page.evaluate(() => {
    (window as unknown as {
      __QP_TEST__: { switchSession: (id: string, patch: Record<string, unknown>) => void }
    }).__QP_TEST__.switchSession('session-other', {
      current: { provider: 'provider-a', model: 'alpha' },
    })
  })
  await expect(page.locator('.dsh-qp-model-text')).toHaveText('Alpha 模型')
  await expect(page.locator('.dsh-qp-model-pop')).toBeVisible()
  await page.locator('.dsh-qp-row', { hasText: 'DeepSeek Chat' }).click()
  await expect.poll(async () => (await selectCalls(page)).length).toBe(1)
  expect((await selectCalls(page))[0]).toEqual({
    provider: 'deepseek-official', model: 'deepseek-chat', reasoningEffort: 'medium',
  })
})

test('the side card flips to the left when the right edge cannot hold it', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 720 })
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-model-btn').click()
  await page.locator('.dsh-qp-more', { hasText: '更多模型' }).click()
  const side = page.locator('.dsh-qp-side-pop')
  await expect(side).toBeVisible()
  const modelCard = await page.locator('.dsh-qp-model-pop').boundingBox()
  const sideBox = await side.boundingBox()
  expect(sideBox!.x + sideBox!.width).toBeLessThanOrEqual(modelCard!.x)
  expect(Math.abs(modelCard!.x - (sideBox!.x + sideBox!.width) - 6)).toBeLessThanOrEqual(2)
})

test('narrow screens drill into the same card and keep a usable search', async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 760 })
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-model-btn').click()
  const card = page.locator('.dsh-qp-model-pop')
  await expect(card).toBeVisible()
  await card.locator('.dsh-qp-more', { hasText: '更多模型' }).click()
  await expect(page.locator('.dsh-qp-side-pop')).toHaveCount(0)
  await expect(card.locator('.dsh-qp-search')).toBeVisible()
  await card.locator('.dsh-qp-search').fill('Alpha')
  await expect(card.locator('.dsh-qp-row', { hasText: 'Alpha 模型' })).toBeVisible()
  await card.locator('.dsh-qp-back').click()
  await expect(card.locator('.dsh-qp-group-name').first()).toHaveText('DeepSeek')
})


test('opening and reopening starts at the saved rung with no sweep or empty pixel field', async ({ page }) => {
  for (const effort of ['medium', 'max']) {
    await setup(page, { groups: groups(), current: { ...CURRENT, reasoningEffort: effort } })
    for (let opening = 0; opening < 2; opening += 1) {
      await page.evaluate(() => {
        const samples: Array<{ expected: number; actual: number; transition: string; lit: number | null }> = []
        ;(window as unknown as { openingSamples: typeof samples }).openingSamples = samples
        let ticks = 0
        const sample = () => {
          const track = document.querySelector<HTMLElement>('.dsh-qp-effort-track')
          const card = document.querySelector<HTMLElement>('.dsh-qp-effort-pop')
          if (track !== null && card !== null && getComputedStyle(card).visibility === 'visible') {
            const knob = track.querySelector<HTMLElement>('.dsh-qp-effort-knob')!
            const current = Number(track.getAttribute('aria-valuenow'))
            const maximum = Number(track.getAttribute('aria-valuemax'))
            const canvas = track.querySelector<HTMLCanvasElement>('canvas')!
            let lit: number | null = null
            if (current === maximum && canvas.width > 0 && canvas.height > 0) {
              const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
              lit = 0
              for (let i = 3; i < data.length; i += 4) if (data[i]! > 0) lit += 1
            }
            samples.push({ expected: current / maximum * (track.clientWidth - knob.offsetWidth),
              actual: parseFloat(getComputedStyle(knob).translate) || 0,
              transition: getComputedStyle(knob).transitionDuration, lit })
          }
          if (++ticks < 30) requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
      await page.locator('.dsh-qp-effort-btn').click()
      await expect(page.locator('.dsh-qp-effort-pop')).toBeVisible()
      await expect.poll(() => page.evaluate(() => (window as unknown as { openingSamples: unknown[] }).openingSamples.length)).toBeGreaterThan(3)
      const samples = await page.evaluate(() => (window as unknown as {
        openingSamples: Array<{ expected: number; actual: number; transition: string; lit: number | null }>
      }).openingSamples)
      for (const sample of samples) {
        expect(Math.abs(sample.actual - sample.expected)).toBeLessThanOrEqual(1)
        expect(sample.transition).toBe('0s')
        if (effort === 'max') expect(sample.lit).toBeGreaterThan(1000)
      }
      expect(await selectCalls(page)).toEqual([])
      await page.keyboard.press('Escape')
    }
  }
})

test('pixel field animates, pauses for reduced motion and stops drawing on close', async ({ page }) => {
  await setup(page, { groups: groups(), current: { ...CURRENT, reasoningEffort: 'max' } })
  await page.locator('.dsh-qp-effort-btn').click()
  const matrix = page.locator('canvas.dsh-qp-effort-matrix')
  await expect(matrix).toHaveAttribute('data-motion', 'running')
  const frame = () => matrix.evaluate(element => (element as HTMLCanvasElement).toDataURL())
  await page.waitForTimeout(650)
  const first = await frame()
  await page.waitForTimeout(150)
  expect(await frame()).not.toBe(first)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(matrix).toHaveAttribute('data-motion', 'still')
  const still = await frame()
  await page.waitForTimeout(150)
  expect(await frame()).toBe(still)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(matrix).toHaveAttribute('data-motion', 'running')
  await matrix.evaluate(element => {
    const canvas = element as HTMLCanvasElement & { paints?: number }
    const ctx = canvas.getContext('2d')!
    const original = ctx.clearRect.bind(ctx)
    canvas.paints = 0
    ctx.clearRect = (...args: Parameters<CanvasRenderingContext2D['clearRect']>) => {
      canvas.paints! += 1
      original(...args)
    }
    ;(window as unknown as { retainedMatrix: typeof canvas }).retainedMatrix = canvas
  })
  await page.waitForTimeout(100)
  await page.keyboard.press('Escape')
  await expect(matrix).toHaveCount(0)
  const paintCount = () => page.evaluate(() => (window as unknown as {
    retainedMatrix: HTMLCanvasElement & { paints: number }
  }).retainedMatrix.paints)
  const stopped = await paintCount()
  expect(stopped).toBeGreaterThan(0)
  await page.waitForTimeout(150)
  expect(await paintCount()).toBe(stopped)
})

test('level-name transition follows direction without duplicating accessible text', async ({ page }) => {
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-effort-btn').click()
  const value = page.locator('.dsh-qp-effort-value')
  const setEffort = (effort: string) => page.evaluate(next => {
    (window as unknown as { __QP_TEST__: { setDirectory: (patch: unknown) => void } })
      .__QP_TEST__.setDirectory({ current: { provider: 'deepseek-official', model: 'deepseek-reasoner', reasoningEffort: next } })
  }, effort)
  await setEffort('high')
  await expect(value).toHaveText('高')
  await expect(value).toHaveAttribute('data-direction', 'up')
  await expect(value).toHaveAttribute('data-previous', '中')
  await expect(value).not.toHaveAttribute('data-swapping', 'true')
  await setEffort('low')
  await expect(value).toHaveText('低')
  await expect(value).toHaveAttribute('data-direction', 'down')
  await expect(value).toHaveAttribute('data-previous', '高')
  await expect(value).not.toHaveAttribute('data-swapping', 'true')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await setEffort('max')
  expect(await value.locator('.dsh-qp-effort-name').evaluate(el => getComputedStyle(el).animationName)).toBe('none')
})

for (const dark of [false, true]) {
  test('opaque card paint and readable apex text in ' + (dark ? 'dark' : 'light') + ' mode', async ({ page }) => {
    await setup(page, { groups: groups(), current: { ...CURRENT, reasoningEffort: 'max' }, dark })
    // Reproduce the live host: its menu/border tokens may contain alpha and an inset outline.
    await page.evaluate(() => {
      const style = document.documentElement.style
      style.setProperty('--dsw-specific-menu', 'rgba(120, 120, 130, 0.12)')
      style.setProperty('--dsw-alias-border-l2', 'rgba(180, 180, 190, 0.1)')
      style.setProperty('--dsw-elevation-prominent', 'inset 0 0 0 2px rgba(255,255,255,0.2)')
    })
    const assertOpaque = async (selector: string): Promise<void> => {
      const paint = await page.locator(selector).evaluate(element => {
        const css = getComputedStyle(element)
        const alpha = (colour: string): number => Number(colour.match(/[0-9.]+/g)?.[3] ?? 1)
        return {
          backgroundAlpha: alpha(css.backgroundColor), borderAlpha: alpha(css.borderTopColor),
          opacity: css.opacity, backdrop: css.backdropFilter, shadow: css.boxShadow,
        }
      })
      expect(paint.backgroundAlpha).toBe(1)
      expect(paint.borderAlpha).toBe(1)
      expect(paint.opacity).toBe('1')
      expect(paint.backdrop).toBe('none')
      expect(paint.shadow).not.toContain('inset')
    }
    await page.locator('.dsh-qp-model-btn').click()
    await assertOpaque('.dsh-qp-model-pop')
    await page.locator('.dsh-qp-model-pop .dsh-qp-more').click()
    await expect(page.locator('.dsh-qp-side-pop')).toBeVisible()
    await assertOpaque('.dsh-qp-side-pop')
    await page.locator('.dsh-qp-effort-btn').click()
    await expect(page.locator('.dsh-qp-effort-pop')).toBeVisible()
    await assertOpaque('.dsh-qp-effort-pop')
    const contrast = await page.evaluate(() => {
      const channels = (value: string): number[] => (value.match(/[0-9.]+/g) ?? []).map(Number)
      const luminance = (value: string): number => {
        const rgb = channels(value).slice(0, 3).map(v => {
          const n = v / 255
          return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
      }
      const ratio = (fg: string, bg: string): number => {
        const a = luminance(fg), b = luminance(bg)
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      }
      const value = getComputedStyle(document.querySelector('.dsh-qp-effort-value')!)
      const label = getComputedStyle(document.querySelector('.dsh-qp-effort-text')!)
      const card = getComputedStyle(document.querySelector('.dsh-qp-effort-pop')!)
      const button = document.querySelector('.dsh-qp-effort-btn')!
      const base = getComputedStyle(document.querySelector('.fixture-card')!).backgroundColor
      const active = getComputedStyle(button).backgroundColor
      return {
        value: ratio(value.color, card.backgroundColor),
        trigger: ratio(label.color, channels(active)[3] === 0 ? base : active),
        weight: label.fontWeight,
      }
    })
    // Dark mode uses a deeper violet per the visual request; keep text above AA.
    expect(contrast.value).toBeGreaterThanOrEqual(dark ? 5.5 : 7)
    expect(contrast.trigger).toBeGreaterThanOrEqual(dark ? 4.5 : 6)
    expect(contrast.weight).toBe('600')
  })
}

test('more models has a tall scrolling viewport and stays within a short window', async ({ page }) => {
  const catalog = groups() as Array<{ id: string; models: unknown[] }>
  catalog.find(group => group.id === 'provider-a')!.models = Array.from({ length: 40 }, (_, index) => ({
    id: 'long-' + index, name: 'Long catalog model ' + index,
  }))
  await setup(page, { groups: catalog, current: CURRENT })
  await page.locator('.dsh-qp-model-btn').click()
  await page.locator('.dsh-qp-model-pop .dsh-qp-more').click()
  const side = page.locator('.dsh-qp-side-pop')
  await expect(side).toBeVisible()
  await expect.poll(async () => (await side.boundingBox())!.height).toBe(520)
  const viewport = await side.locator('.dsh-qp-scroll').evaluate(element => ({
    height: element.clientHeight, scrollHeight: element.scrollHeight,
  }))
  expect(viewport.height).toBeGreaterThan(400)
  expect(viewport.scrollHeight).toBeGreaterThan(viewport.height)
  await side.locator('.dsh-qp-search').fill('no matching models')
  expect((await side.boundingBox())!.height).toBe(520)
  await page.setViewportSize({ width: 1280, height: 400 })
  await expect.poll(async () => {
    const box = await side.boundingBox()
    return box !== null && box.y >= 8 && box.y + box.height <= 392
  }).toBe(true)
})

test('narrow more-models pane grows upward without leaving the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 480 })
  await setup(page, { groups: groups(), current: CURRENT })
  await page.locator('.dsh-qp-model-btn').click()
  await page.locator('.dsh-qp-model-pop .dsh-qp-more').click()
  const card = page.locator('.dsh-qp-model-pop')
  const box = await card.boundingBox()
  expect(box).not.toBeNull()
  expect(box!.height).toBeGreaterThan(250)
  expect(box!.y).toBeGreaterThanOrEqual(8)
  expect(box!.y + box!.height).toBeLessThanOrEqual(472)
  await expect(card.locator('.dsh-qp-search')).toBeVisible()
  await expect(card.locator('.dsh-qp-more')).toBeVisible()
})

test.describe('touch taps', () => {
  test.use({ hasTouch: true })

  test('the first tap opens and the second closes without requiring hover', async ({ page }) => {
    await setup(page, { groups: groups(), current: CURRENT })
    const trigger = page.locator('.dsh-qp-model-btn')
    const card = page.locator('.dsh-qp-model-pop')
    await trigger.tap()
    await expect(card).toBeVisible()
    await trigger.tap()
    await expect(card).toHaveCount(0)
  })
})
