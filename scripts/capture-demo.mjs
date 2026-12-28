import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'

await mkdir('verification/demo', { recursive: true })
const browser = await chromium.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
  args: ['--no-sandbox'],
})

const openDemo = async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  await page.goto('http://127.0.0.1:4173/?dev', { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.product-experience[data-renderer-state="ready"]').waitFor({ timeout: 15000 })
  await page.evaluate(() => new Promise(requestAnimationFrame))
  await page.waitForTimeout(550)
  return page
}

const page = await openDemo()
await page.locator('.dev-panel').evaluate((panel) => { panel.style.display = 'none' })
await page.screenshot({ path: 'verification/demo/0s.png' })
await page.evaluate(() => document.querySelector('.dev-panel button')?.click())

const startedAt = Date.now()
for (const time of [2.4, 3, 4.5, 6.5, 8.3, 9.5]) {
  const remaining = time * 1000 - (Date.now() - startedAt)
  if (remaining > 0) await page.waitForTimeout(remaining)
  await page.screenshot({ path: `verification/demo/${String(time).replace('.', '_')}s.png` })
}

await page.close()

await browser.close()
