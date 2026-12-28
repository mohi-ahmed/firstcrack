import { chromium } from 'playwright-core'

const baseUrl = process.env.FIRST_CRACK_TEST_URL || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({
  executablePath: process.env.FIRST_CRACK_BROWSER || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const runtimeErrors = []
const monitor = (target) => {
  target.on('pageerror', (error) => runtimeErrors.push(`pageerror: ${error.message}`))
  target.on('console', (message) => {
    if (message.type() === 'error') {
      const location = message.location().url
      if (location.endsWith('/favicon.ico')) return
      runtimeErrors.push(`console: ${message.text()}${location ? ` (${location})` : ''}`)
    }
  })
}
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
monitor(page)
await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
const productExperience = page.locator('.product-experience')
await productExperience.locator('canvas').waitFor({ timeout: 15000 })
await page.waitForFunction(() => document.querySelector('.product-experience')?.getAttribute('data-renderer-state') === 'ready')
if ((await productExperience.getAttribute('data-product-renderer')) !== 'webgl') throw new Error('WebGL product renderer did not become ready')
if (await productExperience.locator('canvas').count() !== 1) throw new Error('Expected one product Canvas')
const dial = page.getByRole('slider', { name: 'Roast level' })
await dial.focus()
await page.keyboard.press('ArrowRight')
if ((await dial.getAttribute('aria-valuetext')) !== 'LIGHT') throw new Error('Forward keyboard control failed')
await page.keyboard.press('ArrowLeft')
if ((await dial.getAttribute('aria-valuetext')) !== 'RAW') throw new Error('Reverse keyboard control failed')
await page.keyboard.press('End')
await page.waitForTimeout(200)
await page.keyboard.press('ArrowLeft')
await page.waitForTimeout(2200)
if (await page.locator('main').evaluate((el) => el.classList.contains('scene-showcase'))) throw new Error('Pending showcase cancellation failed')
await dial.focus()
await page.keyboard.press('End')
await page.waitForTimeout(950)
if (!(await page.locator('main').evaluate((el) => el.classList.contains('scene-transition')))) throw new Error('Dark to warm transition failed')
await page.waitForTimeout(1250)
if (!(await page.locator('main').evaluate((el) => el.classList.contains('scene-showcase')))) throw new Error('Warm transition to showcase failed')
await page.getByRole('button', { name: 'FIND YOUR ROAST' }).click()
if (!(await page.locator('main').evaluate((el) => el.classList.contains('stage-0') && el.classList.contains('scene-roaster')))) throw new Error('CTA return failed')
await dial.focus()
await page.keyboard.press('End')
await page.waitForTimeout(2150)
if (!(await page.locator('main').evaluate((el) => el.classList.contains('scene-showcase')))) throw new Error('Showcase replay failed')
await page.getByRole('button', { name: 'FIND YOUR ROAST' }).click()

const pointForProgress = async (target, value) => {
  const box = await target.boundingBox()
  if (!box) throw new Error('Dial bounds unavailable')
  const angle = (125 + value * 290) * Math.PI / 180
  return { x: box.x + box.width / 2 + Math.cos(angle) * box.width * .4, y: box.y + box.height / 2 + Math.sin(angle) * box.height * .4 }
}
let pointerPoint = await pointForProgress(dial, 2 / 3)
await page.mouse.click(pointerPoint.x, pointerPoint.y)
if ((await dial.getAttribute('aria-valuetext')) !== 'MEDIUM') throw new Error('Forward pointer control failed')
pointerPoint = await pointForProgress(dial, 1 / 3)
await page.mouse.click(pointerPoint.x, pointerPoint.y)
if ((await dial.getAttribute('aria-valuetext')) !== 'LIGHT') throw new Error('Reverse pointer control failed')
const renderedProgress = Number(await productExperience.getAttribute('data-roast-progress'))
if (Math.abs(renderedProgress - 1 / 3) > 0.02) throw new Error(`Product progress did not follow dial: ${renderedProgress}`)

await page.setViewportSize({ width: 390, height: 844 })
await page.reload({ waitUntil: 'domcontentloaded' })
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
if (overflow > 1) throw new Error(`Mobile horizontal overflow: ${overflow}px`)
const menuToggle = page.locator('.mobile-menu-toggle')
if ((await menuToggle.getAttribute('aria-label')) !== 'Open navigation menu') throw new Error('Mobile menu toggle has an unexpected accessible name')
await menuToggle.click()
if (!(await menuToggle.getAttribute('aria-expanded') === 'true')) throw new Error('Mobile menu did not open')
if (!(await page.getByRole('navigation', { name: 'Mobile navigation' }).isVisible())) throw new Error('Mobile navigation is not visible')
await page.keyboard.press('Escape')
if (!(await menuToggle.getAttribute('aria-expanded') === 'false')) throw new Error('Mobile menu did not close with Escape')
await page.close()

const touch = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
monitor(touch)
await touch.goto(baseUrl, { waitUntil: 'domcontentloaded' })
const touchDial = touch.getByRole('slider', { name: 'Roast level' })
const touchPoint = await pointForProgress(touchDial, 2 / 3)
await touch.touchscreen.tap(touchPoint.x, touchPoint.y)
if ((await touchDial.getAttribute('aria-valuetext')) !== 'MEDIUM') throw new Error('Touch dial control failed')
await touch.close()

const reduced = await browser.newPage({ reducedMotion: 'reduce' })
monitor(reduced)
await reduced.goto(new URL('?stage=2', baseUrl).href, { waitUntil: 'domcontentloaded' })
const duration = await reduced.locator('.steam i').first().evaluate((el) => getComputedStyle(el).animationDuration)
if (!['1e-05s', '0.00001s'].includes(duration)) throw new Error(`Reduced motion override missing: ${duration}`)
const reducedDial = reduced.getByRole('slider', { name: 'Roast level' })
await reducedDial.focus()
await reduced.keyboard.press('End')
await reduced.waitForTimeout(150)
if (!(await reduced.locator('main').evaluate((el) => el.classList.contains('scene-showcase')))) throw new Error('Reduced-motion showcase retained the full timeline delay')
await reduced.close()

const fallback = await browser.newPage({ viewport: { width: 1280, height: 800 } })
monitor(fallback)
await fallback.goto(new URL('?renderer=fallback&stage=2', baseUrl).href, { waitUntil: 'domcontentloaded' })
const fallbackExperience = fallback.locator('.product-experience')
if ((await fallbackExperience.getAttribute('data-product-renderer')) !== 'fallback') throw new Error('Forced product fallback was not selected')
if (await fallbackExperience.locator('canvas').count()) throw new Error('Forced fallback mounted a Canvas')
if (!(await fallback.locator('.product-fallback .product-jar').isVisible())) throw new Error('Fallback product image is not available')
await fallback.waitForFunction(() => {
  const jar = document.querySelector('.product-fallback .product-jar')
  return jar instanceof HTMLImageElement && jar.complete && jar.naturalWidth > 0
})
const fallbackDial = fallback.getByRole('slider', { name: 'Roast level' })
await fallbackDial.focus()
await fallback.keyboard.press('ArrowLeft')
if ((await fallbackDial.getAttribute('aria-valuetext')) !== 'LIGHT') throw new Error('Fallback mode broke dial interaction')
await fallback.close()

if (runtimeErrors.length) throw new Error(`Runtime errors detected:\n${runtimeErrors.join('\n')}`)
await browser.close()
console.log('PASS webgl-ready fallback keyboard-forward keyboard-reverse pointer-forward pointer-reverse touch-dial pending-cancel dark-showcase showcase-replay cta-return mobile-menu mobile-overflow reduced-motion runtime-errors')
