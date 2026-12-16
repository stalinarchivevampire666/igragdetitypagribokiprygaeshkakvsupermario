'use strict'
const assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
 const url=pathToFileURL(path.resolve(process.argv[2])).href
 try {
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
  const page=await context.newPage(),errors=[],requests=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',request=>{if(/^https?:/.test(request.url()))requests.push(request.url())})
  await page.addInitScript(()=>{
   window.settingsLabels=new Set()
   const fill=CanvasRenderingContext2D.prototype.fillText
   CanvasRenderingContext2D.prototype.fillText=function(value,...args){
    window.settingsLabels.add(String(value));return fill.call(this,value,...args)
   }
  })
  await page.goto(url);await page.waitForFunction(()=>typeof render==='function'&&[W,H,U].every(n=>Number.isFinite(n)&&n>0)&&!needsResize)
  async function tapZone(index){
   const z=await page.evaluate(i=>{render();const z=typeof i==='number'?zones[i]:zones.find(z=>z.act===openSettings);return z?{x:z.x,y:z.y}:null},index)
   assert.ok(z);await page.touchscreen.tap(z.x,z.y)
  }
  const read=()=>page.evaluate(()=>({mode,hint:state.tapHint,music:state.musicVolume,sfx:state.sfxVolume,master:state.sound,fx:state.visualEffects}))
  await tapZone('settings')
  assert.deepEqual(await read(),{mode:'settings',hint:'first',music:100,sfx:100,master:true,fx:true})
  await tapZone(0);assert.equal((await read()).hint,'off')
  await tapZone(0);assert.equal((await read()).hint,'always')
  await tapZone(0);assert.equal((await read()).hint,'first')
  await tapZone(1);await tapZone(1);await tapZone(3);await tapZone(5)
  assert.deepEqual(await read(),{mode:'settings',hint:'first',music:80,sfx:90,master:true,fx:false})
  await tapZone(6);assert.equal((await read()).master,false)
  assert.deepEqual(await page.evaluate(()=>[channelVolume('music'),channelVolume('sfx')]),[0,0])
  await tapZone(6)
  assert.deepEqual(await page.evaluate(()=>[channelVolume('music'),channelVolume('sfx')]),[.8,.9])
  for(const [width,height] of [[320,800],[844,390]]){
   await page.setViewportSize({width,height})
   await page.waitForFunction(([w,h])=>W===w&&H===h,[width,height])
   const result=await page.evaluate(()=>{settingsLabels.clear();render()
    const count=zones.length,inside=zones.every(z=>z.x>=L&&z.x<=R&&z.y>=T&&z.y<=B&&target(z.x,z.y)===z)
    const overlap=zones.some((a,i)=>zones.slice(i+1).some(b=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2))
    return {count,inside,overlap,labels:['Подсказка внизу','Музыка','Звуковые эффекты','Визуальные эффекты','Визуал: выкл.','НАЗАД'].every(v=>settingsLabels.has(v))}
   })
   assert.deepEqual(result,{count:9,inside:true,overlap:false,labels:true})
  }
  await tapZone(7);assert.equal((await read()).mode,'menu')
  await page.keyboard.press('Space')
  assert.equal(await page.evaluate(()=>showTapHint(game)),true)
  await page.touchscreen.tap(300,190)
  assert.equal(await page.evaluate(()=>showTapHint(game)),false)
  assert.equal(await page.evaluate(()=>{
   state.tapHint='off';game.enemy={decoy:true,name:'Ложный проводник',tier:1,color:'#ff4455',body:'#ff4455',accent:'#f44',hp:1}
   settingsLabels.clear();drawDangerBanner(game);state.tapHint='first'
   return settingsLabels.has('НЕ БЕЙ')
  }),true)
  await page.keyboard.press('KeyP')
  assert.equal((await read()).mode,'pause')
  await page.evaluate(()=>{window.pausedSettingsRun=game})
  await tapZone('settings')
  await tapZone(8)
  assert.equal((await read()).mode,'pause')
  assert.equal(await page.evaluate(()=>game===pausedSettingsRun),true)
  await page.reload();await page.waitForFunction(()=>typeof state!=='undefined'&&state.tapHint)
  assert.deepEqual(await read(),{mode:'menu',hint:'first',music:80,sfx:90,master:true,fx:false})
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  console.log('ZIP settings touch controls, portrait/landscape, save, mute and danger banner OK')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
