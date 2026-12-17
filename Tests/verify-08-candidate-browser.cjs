const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

async function test(browser, url, viewport) {
  const name = `${viewport.width}×${viewport.height}`
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, offline: true })
  try {
    await context.addInitScript(() => {
      localStorage.setItem('gribobas.language', 'ru')
      const expected = new Set(['игра где ты типа грибок', 'и прыгаешь как супермарио', 'лесная аркада', 'один прыжок решает всё'])
      const spy = new Set()
      Object.defineProperty(globalThis, '__candidatePainted', { value: spy })
      for (const method of ['fillText', 'strokeText']) {
        const original = CanvasRenderingContext2D.prototype[method]
        CanvasRenderingContext2D.prototype[method] = function (value, ...rest) {
          if (expected.has(String(value))) spy.add(String(value))
          return original.call(this, value, ...rest)
        }
      }
    })
    const page = await context.newPage()
    const network = [], errors = []
    page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()) })
    page.on('pageerror', err => errors.push(err.message))
    await page.goto(url)
    assert.equal(await page.locator('#build-version').textContent(), 'v1.0.1')
    assert.match(await page.locator('#game').getAttribute('aria-label'), /^ГРИБОБАС: Гриб прыгает сам[.]/)
    assert.equal(await page.evaluate(() => letters.length), 'ГРИБОБАС'.length)
    await page.waitForFunction(() => __candidatePainted.has('игра где ты типа грибок') &&
      __candidatePainted.has('и прыгаешь как супермарио') &&
      typeof zones !== 'undefined' && zones.some(zone => zone.act === start))
    assert.deepEqual(await page.evaluate(() => Array.from(__candidatePainted)),
      ['игра где ты типа грибок', 'и прыгаешь как супермарио'])
    const target = await page.evaluate(() => {
      const hit = zones.find(zone => zone.act === start)
      return [hit.x, hit.y]
    })
    await page.touchscreen.tap(...target)
    await page.waitForFunction(() => mode === 'play' && game && game.activeRun > 0)
    assert.deepEqual(network, [])
    assert.deepEqual(errors, [])
    console.log(`${name}: candidate title drawn, touchscreen starts a real offline run; no page/network errors`)
  } finally { await context.close() }
}

async function main() {
  assert(process.argv[2], 'Usage: node verify-08-candidate-browser.cjs extracted/index.html')
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  try {
    for (const [width, height] of [[375, 667], [390, 844], [844, 390]]) {
      await test(browser, pathToFileURL(process.argv[2]).href, { width, height })
    }
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
