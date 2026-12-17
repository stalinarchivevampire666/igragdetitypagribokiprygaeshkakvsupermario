'use strict'
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true})
  const page=await context.newPage(), errors=[], requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  await page.addInitScript(()=>{
   const labels=new Set()
   window.testLabels=labels
   const original=CanvasRenderingContext2D.prototype.fillText
   CanvasRenderingContext2D.prototype.fillText=function(s,...args){labels.add(String(s));return original.call(this,s,...args)}
  })
  const url=pathToFileURL(path.resolve(process.argv[2])).href
  await page.goto(url)
  const badge=page.locator('#build-version')
  const version=fs.readFileSync(path.resolve(__dirname,'../Game/game.js'),'utf8').match(/^const RELEASE_VERSION='([^']+)'$/m)[1]
  assert.equal(await badge.innerText(),'v'+version)
  assert.equal(await badge.isVisible(),true)
  assert.equal(await page.locator('script[src]').count(),0)
  await page.waitForFunction(()=>window.GribI18n?.getLanguage()==='en'&&testLabels.has('PLAY'))
  const languageButton=await page.evaluate(()=>{
   const hit=zones.find(z=>String(z.act).includes("mode='languages'"))
   return [hit.x,hit.y]
  })
  await page.touchscreen.tap(...languageButton)
  await page.waitForFunction(()=>mode==='languages'&&testLabels.has('Русский'))
  const russianRow=await page.evaluate(()=>{
   const rows=zones.filter(z=>String(z.act).includes('setLanguage(code)'))
   return [rows[1].x,rows[1].y]
  })
  await page.touchscreen.tap(...russianRow)
  await page.waitForFunction(()=>mode==='menu'&&window.GribI18n?.getLanguage()==='ru'&&testLabels.has('ИГРАТЬ'))
  await page.reload()
  await page.waitForFunction(()=>mode==='menu'&&document.documentElement.lang==='ru'&&testLabels.has('ИГРАТЬ'))
  const playButton=await page.evaluate(()=>{
   const hit=zones.find(z=>z.act===start)
   return [hit.x,hit.y]
  })
  await page.touchscreen.tap(...playButton)
  await page.waitForFunction(()=>mode==='play')
  await page.waitForFunction(()=>testLabels.has('Рекорд: 0'))
  const result=await page.evaluate(()=>{
   start();game.hp=99;game.heroAge=.5
   for(let i=0;i<360;i++)advance(1/120)
   const passive=Math.abs(flight(game))<1e-10&&game.hp<99&&game.score===0
   start();game.heroAge=.5;game.dist=game.velocity*.115;slam()
   advance(.114);const pending=game.phase==='drop'&&game.score===0
   advance(.001);const manual=game.manualImpact&&game.score>0
   state.best=0;start()
   let normal=state.best
   game.dist=0;impact()
   let old=game.dist;advance(.10)
   const moved=game.dist<old, newBest=state.best
   state.runMode='classic';start();game.dist=0;impact()
   const wasTutorialDone=state.tutorialDone
   state.runMode='normal';start()
   return {passive,pending,manual,moved,normal,newBest,classicBest:state.classicBest,wasTutorialDone,begin:2.1/enemyVelocity(0,0),end:2.1/enemyVelocity(50,180),save:JSON.parse(localStorage.getItem('tipa-gribok-1')).classicBest}
  })
  assert.equal(result.passive,true)
  assert.equal(result.pending,true)
  assert.equal(result.manual,true)
  assert.equal(result.moved,true)
  assert.ok(result.newBest>result.normal)
  assert.ok(result.classicBest>0 && result.save===result.classicBest)
  assert.equal(result.wasTutorialDone,true)
  assert.ok(result.end>=.100&&result.end<=.150)
  await badge.waitFor({state:'hidden'})
  await page.reload()
  await page.waitForFunction(()=>state.classicBest>0&&state.tutorialDone)
  assert.equal(await badge.isVisible(),true)
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  console.log('ZIP Chromium mobile offline OK',JSON.stringify(result))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
