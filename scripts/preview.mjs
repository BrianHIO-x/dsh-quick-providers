/**
 * Render the composer seat fixtures and save review screenshots.
 *
 * The page is the same test-only harness the Playwright suite uses (real
 * SlotCore election, bottom composer toolbar), not the live DSH GUI. Each shot
 * crops the bottom composer and its open cards from a 1280x800 viewport at 2x,
 * preserving their actual relative positions and scale.
 */
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const harness = readFileSync(join(root, 'test-dist/harness.js'), 'utf8')
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
const release = join(root, 'release')
mkdirSync(release, { recursive: true })

const reasoning = {
  efforts: [
    { id: 'low', name: '低' },
    { id: 'medium', name: '中' },
    { id: 'high', name: '高' },
    { id: 'max', name: '最高' },
  ],
  defaultEffort: 'medium',
}

const groups = [
  {
    id: 'deepseek-official',
    name: 'DeepSeek',
    models: [
      { id: 'deepseek-chat', name: 'DeepSeek V3.2', description: '通用对话与写作', reasoning },
      { id: 'deepseek-reasoner', name: 'DeepSeek R1', description: '深度推理', reasoning },
      { id: 'deepseek-coder', name: 'DeepSeek Coder' },
    ],
  },
  {
    id: 'deepseek-account',
    name: 'DeepSeek 账户',
    models: [{ id: 'account-flash', name: 'Flash' }],
  },
  {
    id: 'provider-a',
    name: '示例供应商',
    models: [
      { id: 'alpha', name: 'Alpha 模型', description: '收藏的供应商模型' },
      { id: 'beta', name: 'Beta 模型' },
    ],
  },
]

const current = { provider: 'deepseek-official', model: 'deepseek-reasoner', reasoningEffort: 'high' }

const pageHtml = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body></body></html>'

async function openPage(browser, dark) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
    colorScheme: dark ? 'dark' : 'light',
  })
  await page.route('http://fixture.test/**', route => route.fulfill({
    status: 200, contentType: 'text/html', body: pageHtml,
  }))
  await page.goto('http://fixture.test/')
  await page.addScriptTag({ content: harness })
  await page.waitForFunction(() => '__QP_TEST__' in window)
  await page.evaluate((options) => { window.__QP_TEST__.mount(options) }, {
    groups, current, favorites: ['provider-a'], dark,
  })
  // Keep translucent host tokens in the preview to catch accidental inheritance.
  await page.evaluate(() => {
    const style = document.documentElement.style
    style.setProperty('--dsw-specific-menu', 'rgba(120, 120, 130, 0.12)')
    style.setProperty('--dsw-alias-border-l2', 'rgba(180, 180, 190, 0.1)')
    style.setProperty('--dsw-elevation-prominent', 'inset 0 0 0 2px rgba(255,255,255,0.2)')
    return document.fonts.ready
  })
  await page.waitForTimeout(120)
  return page
}

async function shot(page, name) {
  // Keyboard focus rings are real UI, but they hide the control's resting face
  // in a review still.
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })
  const path = join(release, name)
  const clip = await page.evaluate(() => {
    const boxes = Array.from(document.querySelectorAll('.fixture-card, .dsh-qp-pop'))
      .map(element => element.getBoundingClientRect())
      .filter(box => box.width > 0 && box.height > 0)
    const x = Math.max(0, Math.floor(Math.min(...boxes.map(box => box.left)) - 18))
    const y = Math.max(0, Math.floor(Math.min(...boxes.map(box => box.top)) - 18))
    const right = Math.min(innerWidth, Math.ceil(Math.max(...boxes.map(box => box.right)) + 18))
    const bottom = Math.min(innerHeight, Math.ceil(Math.max(...boxes.map(box => box.bottom)) + 18))
    return { x, y, width: right - x, height: bottom - y }
  })
  await page.screenshot({ path, clip })
  console.log('saved ' + path)
}

const browser = await chromium.launch({ headless: true })
try {
  {
    const page = await openPage(browser, false)
    await page.locator('.dsh-qp-model-btn').click()
    await page.locator('.dsh-qp-model-pop').waitFor({ state: 'visible' })
    await page.waitForTimeout(260)
    await shot(page, 'preview-' + version + '-model.png')
    await page.close()
  }
  {
    const page = await openPage(browser, true)
    await page.locator('.dsh-qp-model-btn').click()
    await page.locator('.dsh-qp-model-pop').waitFor({ state: 'visible' })
    await page.waitForTimeout(260)
    await shot(page, 'preview-' + version + '-model-dark.png')
    await page.close()
  }
  {
    const page = await openPage(browser, false)
    await page.locator('.dsh-qp-model-btn').click()
    await page.locator('.dsh-qp-more', { hasText: '更多模型' }).click()
    await page.locator('.dsh-qp-side-pop').waitFor({ state: 'visible' })
    await page.waitForTimeout(260)
    await shot(page, 'preview-' + version + '-more.png')
    await page.close()
  }
  {
    const page = await openPage(browser, true)
    await page.locator('.dsh-qp-model-btn').click()
    await page.locator('.dsh-qp-more', { hasText: '更多模型' }).click()
    await page.locator('.dsh-qp-side-pop').waitFor({ state: 'visible' })
    await page.waitForTimeout(260)
    await shot(page, 'preview-' + version + '-more-dark.png')
    await page.close()
  }
  {
    const page = await openPage(browser, true)
    await page.locator('.dsh-qp-effort-btn').click()
    await page.locator('.dsh-qp-effort-track').waitFor({ state: 'visible' })
    await page.locator('.dsh-qp-effort-track').focus()
    await page.keyboard.press('End')
    // The host echoes the committed level back; the fixture's directory is the
    // host, so project it before the still (the trigger names the same level).
    await page.evaluate(() => {
      window.__QP_TEST__.setDirectory({
        current: { provider: 'deepseek-official', model: 'deepseek-reasoner', reasoningEffort: 'max' },
      })
    })
    await page.waitForTimeout(320)
    await shot(page, 'preview-' + version + '-effort.png')
    await page.close()
  }
  {
    const page = await openPage(browser, false)
    await page.locator('.dsh-qp-effort-btn').click()
    await page.locator('.dsh-qp-effort-track').waitFor({ state: 'visible' })
    await page.locator('.dsh-qp-effort-track').focus()
    await page.keyboard.press('End')
    await page.evaluate(() => {
      window.__QP_TEST__.setDirectory({
        current: { provider: 'deepseek-official', model: 'deepseek-reasoner', reasoningEffort: 'max' },
      })
    })
    await page.waitForTimeout(320)
    await shot(page, 'preview-' + version + '-effort-light.png')
    await page.close()
  }
} finally {
  await browser.close()
}
