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
   localStorage.setItem('gribobas.language','ru')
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
  await tapZone(0);assert.equal((await read()).hint,'first')
  assert.equal(await page.evaluate(()=>state.strikeIndicator),true)
  await tapZone(1);assert.equal(await page.evaluate(()=>state.strikeIndicator),false)
  await tapZone(2);await tapZone(2);await tapZone(4);await tapZone(6)
  assert.deepEqual(await read(),{mode:'settings',hint:'first',music:80,sfx:90,master:true,fx:false})
  await tapZone(7);assert.equal((await read()).master,false)
  assert.deepEqual(await page.evaluate(()=>[channelVolume('music'),channelVolume('sfx')]),[0,0])
  await tapZone(7)
  assert.deepEqual(await page.evaluate(()=>[channelVolume('music'),channelVolume('sfx')]),[.8,.9])
  for(const [width,height] of [[320,800],[844,390]]){
   await page.setViewportSize({width,height})
   await page.waitForFunction(([w,h])=>W===w&&H===h,[width,height])
   const result=await page.evaluate(()=>{settingsLabels.clear();render()
    const count=zones.length,inside=zones.every(z=>z.x>=L&&z.x<=R&&z.y>=T&&z.y<=B&&target(z.x,z.y)===z)
    const overlap=zones.some((a,i)=>zones.slice(i+1).some(b=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2))
    return {count,inside,overlap,labels:['Подсказка внизу','Индикатор','Выкл.','Музыка','Звуковые эффекты','Тряска и звук','Тряска: выкл.','НАЗАД'].every(v=>settingsLabels.has(v))}
   })
   assert.deepEqual(result,{count:10,inside:true,overlap:false,labels:true})
  }
  await tapZone(8);assert.equal((await read()).mode,'menu')
  await page.keyboard.press('Space')
  assert.equal(await page.evaluate(()=>showTapHint(game)),true)
  await page.touchscreen.tap(300,190)
  assert.equal(await page.evaluate(()=>showTapHint(game)),true)
  assert.deepEqual(await page.evaluate(()=>{
   const hints=[]
   for(let n=1;n<=6;n++){
    if(n>1)game.enemyHP=0
    wave();game.dist=game.velocity*.115+.85
    settingsLabels.clear();render()
    hints.push(settingsLabels.has('ЖМИ!'))
   }
   return hints
  }),[true,true,true,true,true,false])
  assert.equal(await page.evaluate(()=>{
   state.tapHint='off';game.enemy={decoy:true,name:'Ложный проводник',tier:1,color:'#ff4455',body:'#ff4455',accent:'#f44',hp:1}
   settingsLabels.clear();drawDangerBanner(game);state.tapHint='first'
   return settingsLabels.has('НЕ БЕЙ')
  }),true)
  assert.deepEqual(await page.evaluate(()=>{
   state.boosters.beacon=1;start()
   const stored=[state.boosters.beacon,game.beaconUntil]
   game.skill='trail';game.beaconUntil=20;game.dist=game.velocity*.115
   const original=oval,marks=[]
   oval=(...args)=>{if(['#abff37','#ffeb91','#fff9a8'].includes(args[6])||args[4]==='#fff9a8')marks.push(args[6]);original(...args)}
   render();const hidden=marks.length
   state.strikeIndicator=true;render();const visible=marks.length
   state.strikeIndicator=false;oval=original
   return [stored,hidden,visible]
  }),[[1,0],0,3])
  await page.keyboard.press('KeyP')
  assert.equal((await read()).mode,'pause')
  await page.evaluate(()=>{window.pausedSettingsRun=game})
  await tapZone('settings')
  await tapZone(9)
  assert.equal((await read()).mode,'pause')
  assert.equal(await page.evaluate(()=>game===pausedSettingsRun),true)
  await page.reload();await page.waitForFunction(()=>typeof state!=='undefined'&&state.tapHint)
  assert.deepEqual(await read(),{mode:'menu',hint:'first',music:80,sfx:90,master:true,fx:false})
  assert.equal(await page.evaluate(()=>state.strikeIndicator),false)
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  console.log('ZIP settings touch controls, portrait/landscape, save, mute and danger banner OK')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
