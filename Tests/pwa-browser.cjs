'use strict'
const assert = require('node:assert/strict')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  const types = { '.js': 'text/javascript', '.html': 'text/html', '.ttf': 'font/ttf',
    '.webmanifest': 'application/manifest+json', '.png': 'image/png' }
  let unavailable = false
  const server = http.createServer((req, res) => {
    const filename = req.url === '/game/' ? 'index.html' : req.url.slice(6)
    const type = types[path.extname(filename)]
    if (unavailable) return res.writeHead(503).end()
    if (!req.url.startsWith('/game/') || !type || filename !== path.basename(filename))
      return res.writeHead(404).end()
    fs.readFile(path.join(__dirname, '../Game', filename), (error, data) => {
      if (error) return res.writeHead(404).end()
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(data)
    })
  })
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    const context = await browser.newContext()
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    await page.goto('http://127.0.0.1:' + server.address().port + '/game/')
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    unavailable = true
    for (const offline of [false, true]) {
      await context.setOffline(offline)
      const response = await page.reload()
      assert.ok(response.fromServiceWorker() && response.ok())
      await page.waitForFunction(() => typeof zones !== 'undefined' && zones.some(z => z.act === start))
      assert.equal(await page.evaluate(async () => (await document.fonts.load('700 16px Game')).length), 1)
      await page.keyboard.press('Space')
      await page.waitForFunction(() => mode === 'play' && game.activeRun > 0)
    }
    assert.deepEqual(errors, [])
    console.log('PASS PWA starts with cached font on HTTP 503 and offline')
  } finally {
    await browser.close()
    server.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
