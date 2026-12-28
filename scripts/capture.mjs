import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'

await mkdir('verification', { recursive: true })
const browser = await chromium.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const waitForProduct = async () => {
  await page.locator('.product-experience[data-renderer-state="ready"]').waitFor({ timeout: 15000 })
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => new Promise(requestAnimationFrame))
}
for (const [name, query] of [
  ['raw', '?stage=0'], ['light', '?stage=1'], ['medium', '?stage=2'], ['dark', '?stage=3'], ['transition', '?scene=transition&stage=3'], ['showcase', '?scene=showcase&stage=1'],
]) {
  await page.goto(`http://127.0.0.1:4173/${query}`, { waitUntil: 'networkidle' })
  await waitForProduct()
  await page.waitForTimeout(850)
  await page.screenshot({ path: `verification/${name}.png`, fullPage: true })
}
await page.setViewportSize({ width: 390, height: 844 })
await page.goto('http://127.0.0.1:4173/?stage=2', { waitUntil: 'networkidle' })
await waitForProduct()
await page.waitForTimeout(850)
await page.screenshot({ path: 'verification/mobile.png', fullPage: true })

await page.goto('http://127.0.0.1:4173/?renderer=fallback&stage=2', { waitUntil: 'networkidle' })
await waitForProduct()
await page.waitForTimeout(850)
await page.screenshot({ path: 'verification/fallback.png', fullPage: true })
await browser.close()
