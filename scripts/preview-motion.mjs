/** Capture a short, test-fixture-only pixel-field preview as PNG frames. */
import { chromium } from '@playwright/test'
import { readFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const frames = mkdtempSync(join(tmpdir(), 'dsh-qp-motion-'))
const harness = readFileSync(join(root, 'test-dist/harness.js'), 'utf8')
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, colorScheme: 'dark' })
  await page.route('http://fixture.test/**', route => route.fulfill({ status: 200, contentType: 'text/html',
    body: '<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>' }))
  await page.goto('http://fixture.test/')
  await page.addScriptTag({ content: harness })
  await page.evaluate(() => window.__QP_TEST__.mount({ dark: true,
    groups: [{ id: 'example', name: '示例供应商', models: [{ id: 'reasoner', name: '推理模型', reasoning: {
      efforts: [{ id: 'low', name: '低' }, { id: 'medium', name: '中' }, { id: 'high', name: '高' }, { id: 'max', name: '最高' }],
      defaultEffort: 'medium',
    } }] }], current: { provider: 'example', model: 'reasoner', reasoningEffort: 'max' },
  }))
  await page.locator('.dsh-qp-effort-btn').click()
  await page.mouse.move(12, 12)
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur())
  // Capture immediately: opening must already show the selected rung.
  const clip = await page.evaluate(() => {
    const card = document.querySelector('.dsh-qp-effort-pop').getBoundingClientRect()
    const box = document.querySelector('.dsh-qp-box').getBoundingClientRect()
    return { x: Math.floor(card.left - 20), y: Math.floor(card.top - 20),
      width: Math.ceil(card.width + 40), height: Math.ceil(box.bottom - card.top + 40) }
  })
  for (let i = 0; i < 30; i += 1) {
    await page.screenshot({ path: join(frames, String(i).padStart(3, '0') + '.png'), clip })
    await page.waitForTimeout(80)
  }
  console.log(frames)
} finally { await browser.close() }
