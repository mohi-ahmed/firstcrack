import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const baseUrl = process.env.FIRST_CRACK_TEST_URL || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({
  executablePath: process.env.FIRST_CRACK_BROWSER,
  channel: process.env.FIRST_CRACK_BROWSER ? undefined : 'msedge',
})
const errors = []

try {
  const page = await browser.newPage({ viewport: { width: 1365, height: 850 } })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400 && response.url().includes('/assets/')) {
      errors.push(`${response.status()} ${response.url()}`)
    }
  })
  const capture = async (name) => {
    if (!process.env.FIRST_CRACK_CAPTURE_EDITORIAL) return
    await mkdir('output/playwright', { recursive: true })
    await page.screenshot({ path: `output/playwright/${name}.png`, animations: 'disabled', fullPage: true })
  }

  await page.goto(new URL('?stage=1&renderer=fallback', baseUrl).href)
  await page.getByRole('link', { name: 'Beans', exact: true }).click()
  await page.getByRole('heading', { name: /find your roast/i }).waitFor()
  assert.equal(await page.getByRole('link', { name: 'Beans', exact: true }).getAttribute('aria-current'), 'page')
  assert.equal(await page.getByRole('button', { name: /Light/ }).getAttribute('aria-pressed'), 'true')
  await page.waitForFunction(() => {
    const jar = document.querySelector('.beans-jar.is-visible')
    return jar instanceof HTMLImageElement && jar.naturalWidth > 0 && jar.src.endsWith('first-crack-light-jar.webp')
  })
  await capture('beans')
  await page.getByRole('button', { name: /Dark/ }).click()
  assert.equal(await page.getByRole('button', { name: /Dark/ }).getAttribute('aria-pressed'), 'true')
  await page.waitForFunction(() => {
    const jar = document.querySelector('.beans-jar.is-visible')
    return jar instanceof HTMLImageElement && jar.naturalWidth > 0 && jar.src.endsWith('first-crack-dark-jar.webp')
  })
  assert.equal(await page.locator('.beans-light-3.is-visible').count(), 1)
  await capture('beans-dark')
  await page.getByRole('link', { name: 'Explore Dark roast' }).click()
  assert.equal(await page.getByRole('slider', { name: 'Roast level' }).getAttribute('aria-valuetext'), 'DARK')
  await page.goBack()
  await page.getByRole('heading', { name: /find your roast/i }).waitFor()
  await page.goForward()
  assert.equal(await page.getByRole('slider', { name: 'Roast level' }).getAttribute('aria-valuetext'), 'DARK')
  await page.goBack()

  await page.getByRole('link', { name: 'Brew Guide', exact: true }).click()
  await page.getByRole('tabpanel', { name: 'Pour-over' }).getByText('1:16').waitFor()
  await capture('brew-guide')
  const panelHeight = await page.locator('.brew-recipes').evaluate((element) => element.offsetHeight)
  await page.getByRole('tab', { name: 'Pour-over' }).press('ArrowRight')
  await page.getByRole('tabpanel', { name: 'French Press' }).getByText('1:15').waitFor()
  await page.getByRole('img', { name: 'Glass French press filled with coffee' }).waitFor()
  assert.equal(await page.getByRole('tabpanel').count(), 1)
  await capture('brew-french-press')
  await page.getByRole('tab', { name: 'French Press' }).press('End')
  await page.getByRole('tabpanel', { name: 'AeroPress' }).getByText('1:14').waitFor()
  await page.getByRole('tab', { name: 'AeroPress' }).press('Home')
  await page.getByRole('tabpanel', { name: 'Pour-over' }).getByText('1:16').waitFor()
  assert.equal(await page.locator('.brew-recipes').evaluate((element) => element.offsetHeight), panelHeight)
  await page.getByRole('link', { name: 'Back to the roast dial' }).click()
  assert.equal(await page.getByRole('slider', { name: 'Roast level' }).getAttribute('aria-valuetext'), 'LIGHT')

  await page.getByRole('link', { name: 'Story', exact: true }).click()
  await page.getByRole('heading', { name: /why first crack/i }).waitFor()
  await capture('story')
  await page.getByRole('link', { name: 'Back to the roast dial' }).click()
  assert.equal(await page.getByRole('slider', { name: 'Roast level' }).getAttribute('aria-valuetext'), 'LIGHT')
  await page.goBack()
  await page.reload()
  await page.getByRole('heading', { name: /why first crack/i }).waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await page.locator('.story-art').evaluate((element) => getComputedStyle(element).animationName), 'none')
  await capture('story-mobile')
  await page.getByRole('button', { name: 'Open navigation menu' }).click()
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Beans' }).click()
  await page.getByRole('heading', { name: /find your roast/i }).waitFor()
  assert.equal(await page.getByRole('navigation', { name: 'Mobile navigation' }).isVisible(), false)
  assert.equal(await page.locator('.bean-highlight').evaluate((element) => getComputedStyle(element).transitionDuration), '0s')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  await capture('beans-mobile')
  await page.getByRole('button', { name: 'Open navigation menu' }).click()
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Beans' }).click()
  assert.equal(await page.getByRole('button', { name: 'Open navigation menu' }).evaluate((element) => document.activeElement === element), true)
  await page.getByRole('button', { name: 'Open navigation menu' }).click()
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Brew Guide' }).click()
  const mobileRecipeHeight = await page.locator('.brew-recipes').evaluate((element) => element.offsetHeight)
  await page.getByRole('tab', { name: 'AeroPress' }).click()
  await page.getByRole('tabpanel', { name: 'AeroPress' }).getByText('1:14').waitFor()
  assert.equal(await page.locator('.brew-recipes').evaluate((element) => element.offsetHeight), mobileRecipeHeight)
  assert.equal(await page.locator('.brew-art .editorial-photo.is-visible').evaluate((element) => getComputedStyle(element).transitionDuration), '0s')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  await capture('brew-mobile')

  await page.getByRole('link', { name: 'Back to the roast dial' }).click()
  const dial = page.getByRole('slider', { name: 'Roast level' })
  assert.equal(await dial.getAttribute('aria-valuetext'), 'LIGHT')
  await dial.press('End')
  await page.getByRole('button', { name: 'FIND YOUR ROAST' }).waitFor()
  await page.getByRole('button', { name: 'Open navigation menu' }).click()
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Story' }).click()
  await page.getByRole('heading', { name: /why first crack/i }).waitFor()
  await page.goBack()
  await page.locator('main.scene-showcase').waitFor()
  await page.getByRole('button', { name: 'FIND YOUR ROAST' }).click()
  assert.equal(await dial.getAttribute('aria-valuetext'), 'RAW')
  assert.deepEqual(errors, [])
  console.log('PASS roast selection, Back/Forward, showcase restore/reset, recipe tabs, Story URL, mobile focus, reduced motion and WebP assets')
} finally {
  await browser.close()
}
