'use strict'
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

// A deterministic timing regression, not a physical display or performance benchmark.
async function measure(browser, url, hz) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, offline: true,
  })
  try {
    const page = await context.newPage()
    const errors = []
    const requests = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()) })
    await page.addInitScript(() => {
      let id = 0
      const pending = new Map()
      window.requestAnimationFrame = callback => { pending.set(++id, callback); return id }
      window.cancelAnimationFrame = id => pending.delete(id)
      window.testFrameClock = {
        pending: () => pending.size,
        step(timestamp) {
          const callbacks = [...pending]
          for (const [id, callback] of callbacks) if (pending.delete(id)) callback(timestamp)
        },
      }
      Math.random = () => .5
    })
    await page.goto(url)
    const startButton = await page.evaluate(() => {
      if (testFrameClock.pending() !== 1) throw Error('Expected exactly one initial frame')
      testFrameClock.step(1000)
      const zone = zones.find(({ act }) => act === start)
      return zone && { x: zone.x, y: zone.y }
    })
    assert.ok(startButton, 'The offline menu must render a playable start zone')
    await page.touchscreen.tap(startButton.x, startButton.y)
    const result = await page.evaluate(hz => {
      const read = () => ({ mode, seconds: game.activeRun, run: game.run, heroAge: game.heroAge,
        enemyX: game.dist, velocity: game.velocity, hp: game.hp, phase: game.phase })
      if (mode !== 'play') throw Error('Touch did not start the game')
      let previous = read()
      for (let i = 1; i <= hz; i++) {
        if (testFrameClock.pending() !== 1) throw Error('Expected one loop callback, not zero or duplicated')
        testFrameClock.step(1000 + (1000 * i / hz))
        const next = read()
        if (Math.abs(next.seconds - previous.seconds - 1 / hz) > 1e-8) throw Error('Clock stalled or ran faster than dt')
        previous = next
      }
      window.dispatchEvent(new Event('pagehide'))
      const paused = read(), pendingWhileHidden = testFrameClock.pending()
      testFrameClock.step(62000)
      const hidden = read()
      window.dispatchEvent(new Event('pageshow'))
      testFrameClock.step(63000)
      const visible = read()
      return { playing: previous, paused, hidden, visible, pendingWhileHidden }
    }, hz)
    assert.deepEqual(errors, [])
    assert.deepEqual(requests, [])
    assert.equal(result.pendingWhileHidden, 0)
    assert.equal(result.paused.mode, 'pause')
    assert.deepEqual(result.paused, { ...result.playing, mode: 'pause' })
    assert.deepEqual(result.hidden, result.paused)
    assert.deepEqual(result.visible, result.paused)
    return result.playing
  } finally { await context.close() }
}

;(async () => {
  assert.ok(process.argv[2], 'Usage: node Tests/refresh-cadence-browser.cjs path/to/index.html')
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'] })
  try {
    const url = pathToFileURL(path.resolve(process.argv[2])).href
    let baseline
    for (const hz of [60, 120, 144]) {
      const result = await measure(browser, url, hz)
      assert.equal(result.mode, 'play')
      for (const key of ['seconds', 'run', 'heroAge'])
        assert.ok(Math.abs(result[key] - 1) < 1e-8, key + ' should advance by one real second at ' + hz + ' Hz')
      if (baseline) {
        for (const key of ['enemyX', 'velocity'])
          assert.ok(Math.abs(result[key] - baseline[key]) < 1e-8, key + ' differs at ' + hz + ' Hz')
        assert.equal(result.hp, baseline.hp)
        assert.equal(result.phase, baseline.phase)
      }
      baseline ??= result
      console.log('PASS synthetic ' + hz + ' Hz: one second, same hero and enemy state; no hidden/resume jump')
    }
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
