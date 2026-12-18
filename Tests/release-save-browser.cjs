'use strict'
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { readFileSync } = require('node:fs')
const { chromium } = require('playwright')

const origin = 'http://gribobas.test'
const key = 'tipa-gribok-1'
const pinned = {
  '0.7.0': 'f8aaa509e6c76c1f5592df718096501bc4eeb0d2a915159b494b5535edae66b9',
  '1.0.0': '21912591ed5e791cc3ccfc232592a24dbd24dfae73211c8c05dbaad14c7165e0',
}

// A synthetic, completed profile in the compatible save schema. The old release
// reads and normalizes it itself; its resulting storage is the baseline.
const prior = {
  best: 420, classicBest: 180, recordVersion: '0.7.0', runMode: 'normal',
  musicVolume: 31, sfxVolume: 58, visualEffects: false, tapHint: 'first',
  skill: 'collector', coins: 99, skin: 1, owned: [0, 1], sound: false,
  hits: 19, kills: 18, bosses: 3, chain: 12, claimed: ['hits'],
  xp: 420, xpVersion: 2, level: 3, tutorialDone: true, questStage: 'done',
  finds: ['pager-x10'], upgrades: { precision: 1, purse: 0 },
  boosters: { shield: 0, magnet: 0, focus: 0 },
}
const preserved = [
  'runMode', 'skill', 'coins', 'skin', 'owned', 'sound', 'hits', 'kills',
  'bosses', 'chain', 'claimed', 'xp', 'xpVersion', 'level', 'tutorialDone',
  'questStage', 'finds', 'upgrades', 'musicVolume', 'sfxVolume', 'visualEffects', 'tapHint',
]
const defaults = { tapHint: 'first', musicVolume: 100, sfxVolume: 100, visualEffects: true }

function asset(filename, version) {
  const data = readFileSync(filename)
  assert.equal(createHash('sha256').update(data).digest('hex'), pinned[version], 'Incorrect public HTML for ' + version)
  return data
}

async function setup(browser, pages) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const unexpected = []
  await context.route('**/*', route => {
    const url = route.request().url()
    if (url === origin + '/seed') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Synthetic fixture only</title>' })
    if (url.startsWith(origin + '/') && pages.has(url.slice(origin.length + 1))) {
      return route.fulfill({ contentType: 'text/html', body: pages.get(url.slice(origin.length + 1)) })
    }
    unexpected.push(url)
    return route.abort()
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    let seq = 0, now = 1000
    const frames = new Map()
    window.requestAnimationFrame = callback => { frames.set(++seq, callback); return seq }
    window.cancelAnimationFrame = id => frames.delete(id)
    window.qaStepFrame = () => {
      now += 1000 / 120
      for (const [id, fn] of [...frames]) if (frames.delete(id)) fn(now)
    }
    Math.random = () => .5
  })
  return { context, page, unexpected, errors }
}

async function open(page, filename) {
  await page.goto(origin + '/' + filename)
  await page.evaluate(() => qaStepFrame())
}
const save = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key)

async function tapZone(page, action) {
  const point = await page.evaluate(action => {
    const button = zones.find(({ act }) => action === 'start'
      ? act === start
      : act.toString().includes(action))
    return button && { x: button.x, y: button.y }
  }, action)
  assert.ok(point, 'Expected rendered touch zone: ' + action)
  await page.touchscreen.tap(point.x, point.y)
  await page.evaluate(() => qaStepFrame())
}

async function playHit(page, classic) {
  await tapZone(page, 'start')
  const near = await page.evaluate(classic => {
    if (mode !== 'play' || game.classic !== classic) return false
    for (let i = 0; i < 240; i++) {
      if (game.phase === 'fly' && game.dist - game.velocity * .115 <= .05) {
        return Math.abs(game.dist - game.velocity * .115) < .4
      }
      qaStepFrame()
    }
    return false
  }, classic)
  assert.equal(near, true, 'Wait for a reachable ordinary enemy before tapping')
  await page.touchscreen.tap(195, 400)
  const score = await page.evaluate(() => {
    for (let i = 0; i < 18; i++) qaStepFrame()
    return game.score
  })
  assert.ok(score > 0, 'Actual touch must increase the score')
  return score
}

;(async () => {
  assert.ok([4, 5].includes(process.argv.length), 'Usage: node Tests/release-save-browser.cjs old.html candidate.html [0.7.0|1.0.0]')
  const oldVersion = process.argv[4] || '0.7.0'
  assert.ok(Object.hasOwn(pinned, oldVersion), 'Unsupported baseline release')
  const baseline = { ...prior, recordVersion: oldVersion }
  const pages = new Map([['old.html', asset(process.argv[2], oldVersion)], ['new.html', readFileSync(process.argv[3])]])
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  try {
    const { context, page, unexpected, errors } = await setup(browser, pages)
    try {
      await page.goto(origin + '/seed')
      await page.evaluate(({ key, prior }) => {
        localStorage.setItem(key, JSON.stringify(prior))
        localStorage.setItem('qa-other-app-key', 'leave intact')
      }, { key, prior: baseline })
      await open(page, 'old.html')
      const old = await save(page)
      for (const name of ['best', 'classicBest', 'coins', 'xp', 'skin', 'sound', 'tutorialDone', 'recordVersion'])
        assert.deepEqual(old[name], baseline[name], 'Actual baseline: ' + name)
      assert.ok(old.owned.includes(1) && old.finds.includes('pager-x10'))
      for (const name of Object.keys(defaults)) assert.equal(old[name], prior[name])
      await open(page, 'new.html')
      assert.equal(await page.locator('#build-version').textContent(), 'v1.0.1')
      const upgraded = await save(page)
      assert.equal(upgraded.recordVersion, '1.0.1')
      assert.equal(upgraded.best, 0)
      assert.equal(upgraded.classicBest, 0)
      for (const name of preserved) assert.deepEqual(upgraded[name], old[name], 'Must preserve: ' + name)
      for (const [name, value] of Object.entries(old.boosters)) assert.equal(upgraded.boosters[name], value)
      assert.equal(await page.evaluate(() => localStorage.getItem('qa-other-app-key')), 'leave intact')
      const normalBest = await playHit(page, false)
      const normal = await save(page)
      assert.equal(normal.best, normalBest)
      assert.equal(normal.classicBest, 0)
      await open(page, 'new.html')
      assert.equal((await save(page)).best, normalBest, 'Same-version launch retains the newly earned record')
      await tapZone(page, "mode='skills'")
      assert.equal(await page.evaluate(() => mode), 'skills', 'Open the mode and skills panel')
      await tapZone(page, 'state.runMode=state.runMode')
      assert.equal((await save(page)).runMode, 'classic')
      await open(page, 'new.html')
      const classicBest = await playHit(page, true)
      const classic = await save(page)
      assert.equal(classic.best, normalBest, 'A classic hit must not touch the normal record')
      assert.equal(classic.classicBest, classicBest)
      await open(page, 'new.html')
      assert.deepEqual(await save(page), classic, 'Both new records and progress survive reopening 1.0')
      assert.deepEqual(errors, [], 'Browser errors')
      assert.deepEqual(unexpected, [], 'Unexpected requests outside explicitly served local entry points')
    } finally { await context.close() }

    const fresh = await setup(browser, pages)
    try {
      await open(fresh.page, 'new.html')
      const first = await save(fresh.page)
      for (const [name, value] of Object.entries(defaults)) assert.equal(first[name], value)
      assert.equal(first.tutorialDone, false, 'A new player must still receive onboarding')
      await playHit(fresh.page, false)
      assert.equal((await save(fresh.page)).tutorialDone, true, 'First play completes onboarding')
      await open(fresh.page, 'new.html')
      assert.equal((await save(fresh.page)).tutorialDone, true, 'Onboarding must not repeat after reload')
      assert.deepEqual(fresh.errors, [])
      assert.deepEqual(fresh.unexpected, [])
    } finally { await fresh.context.close() }
    console.log(`PASS ${oldVersion} → 1.0.1 HTML: same-origin progress, onboarding, one-time and separately earned records`)
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
