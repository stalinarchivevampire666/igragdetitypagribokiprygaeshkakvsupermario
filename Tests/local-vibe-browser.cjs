'use strict'
const assert=require('node:assert/strict')
const path=require('node:path')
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
  assert.equal(await badge.innerText(),'v0.4.2')
  assert.equal(await badge.isVisible(),true)
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>mode==='play')
  await page.waitForFunction(()=>testLabels.has('Рекорд: 0'))
  const result=await page.evaluate(()=>{
   let normal=state.best
   game.dist=0;impact()
   let old=game.dist;advance(.10)
   const moved=game.dist<old, newBest=state.best
   state.runMode='classic';start();game.dist=0;impact()
   const wasTutorialDone=state.tutorialDone
   state.runMode='normal';start()
   return {moved,normal,newBest,classicBest:state.classicBest,wasTutorialDone,begin:2.1/enemyVelocity(0,0),end:2.1/enemyVelocity(50,180),save:JSON.parse(localStorage.getItem('tipa-gribok-1')).classicBest}
  })
  assert.equal(result.moved,true)
  assert.ok(result.newBest>result.normal)
  assert.ok(result.classicBest>0 && result.save===result.classicBest)
  assert.equal(result.wasTutorialDone,true)
  assert.ok(result.end>=.100&&result.end<=.150)
  assert.equal(await badge.isVisible(),false)
  await page.reload()
  await page.waitForFunction(()=>state.classicBest>0&&state.tutorialDone)
  assert.equal(await badge.isVisible(),true)
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  console.log('ZIP Chromium mobile offline OK',JSON.stringify(result))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
