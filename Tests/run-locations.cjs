'use strict'
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs/promises')
const crypto=require('node:crypto')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},offline:true})
  const errors=[];page.on('pageerror',e=>errors.push(String(e)))
  await page.goto(pathToFileURL((process.env.GRIBOBAS_HTML?path.resolve(process.env.GRIBOBAS_HTML):path.resolve(__dirname,'../Game/index.html'))).href)
  await page.waitForFunction(()=>mode==='menu'&&[W,H,U].every(n=>Number.isFinite(n)&&n>0)&&!needsResize)
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>mode==='play')
  const dir=process.argv[2];if(dir)await fs.mkdir(dir,{recursive:true})
  const keys=await page.evaluate(()=>[0,59.999,60,119.999,120,179.999,180,9999,NaN].map(locationForTime))
  assert.deepEqual(keys,[0,0,1,1,2,2,3,3,0])
  const hashes=new Set()
  for(const [seconds,id] of [[0,0],[60,1],[120,2],[180,3]]){
   await page.evaluate(seconds=>{game.activeRun=seconds;render()},seconds)
   assert.equal(await page.evaluate(()=>scenery),id)
   const png=await page.screenshot(dir?{path:path.join(dir,`location-${id}.png`)}:{})
   hashes.add(crypto.createHash('sha256').update(png).digest('hex'))
  }
  assert.equal(hashes.size,4)
  assert.deepEqual(await page.evaluate(()=>{
   let draws=0
   const old=drawRunLocation
   drawRunLocation=(...args)=>{draws++;return old(...args)}
   render();render();const steady=draws
   resize();render();const resized=draws
   start();render()
   return [steady,resized,draws,scenery,game.score]
  }),[0,1,2,0,0])
  assert.deepEqual(errors,[])
  console.log('OK: exact active-time milestones, four rendered scenes, cache reuse, resize invalidation, new-run reset')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
