'use strict'
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
 const input=pathToFileURL(path.resolve(process.argv[2])).href
 const version=process.env.GRIBOBAS_VERSION||'0.5.0'
 const output=process.argv[3]&&path.resolve(process.argv[3])
 if(output)fs.mkdirSync(output,{recursive:true})
 try {
  for(const [width,height] of [[390,844],[360,800],[844,390]]){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,offline:true})
   const page=await ctx.newPage(),errors=[],network=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
   await page.goto(input)
   // Menu state exists before the first RAF lays out the canvas after navigation.
   const waitForReadyMenu=()=>page.waitForFunction(()=>typeof render==='function'&&mode==='menu'
     &&[W,H,U].every(n=>Number.isFinite(n)&&n>0)&&(typeof needsResize==='undefined'||!needsResize))
   await waitForReadyMenu()
   await page.evaluate(()=>document.fonts.ready)
   assert.equal(await page.locator('#build-version').innerText(),'v'+version)
   const photo=async name=>{if(output&&width===390)await page.screenshot({path:path.join(output,'v'+version+'-'+name+'.png')})}
   await page.keyboard.press('Space')
   if (['0.6.0','0.7.0','1.0.0','1.0.1','1.0.2'].includes(process.env.GRIBOBAS_VERSION)) {
    const gate=version==='0.6.0'?36:72
    const pace = await page.evaluate(gate=>{
     start()
     const initial=2100/game.velocity
     game.run=gate;game.kills=50;wave()
     const atGate=2100/game.velocity
     game.dist=0;impact();const old=game.dist;advance(.1)
     const moving=game.dist<old
     game.run=3600;game.kills=100;wave()
     return {initial,atGate,moving,late:2100/game.velocity}
    },gate)
    assert.deepEqual({initial:pace.initial,moving:pace.moving},{initial:800,moving:true})
    assert.ok(pace.atGate>=112&&pace.atGate<=127)
    assert.ok(pace.late>=100&&pace.late<=103)
    console.log(version+' actual packaged pacing',width+'x'+height,JSON.stringify(pace))
    await page.evaluate(()=>{localStorage.removeItem(saveKey);home()})
    await page.reload()
    await waitForReadyMenu()
    await page.keyboard.press('Space')
   }
   const stateSequence=await page.evaluate(()=>{
    const hit=(boss=0,dist=0)=>{game.boss=boss;game.dist=dist;impact()}
    const seq=[state.questStage]
    hit(1);seq.push(state.questStage)
    for(let i=0;i<3;i++)hit()
    seq.push(state.questStage)
    start()
    hit();hit();hit(0,.75);seq.push(state.questStage)
    hit();hit();pause();mode='play';hit();seq.push(state.questStage)
    hit(1);seq.push(state.questStage)
    for(let i=0;i<10;i++)hit()
    hit(1)
    mode='quest';render()
    return seq
   })
   assert.deepEqual(stateSequence,['locked','antenna','antenna','antenna','boss','repair'])
   await photo('quest')
   const repairButton=await page.evaluate(()=>{const z=zones.find(z=>z.act===repairQuest);return z&&{x:z.x,y:z.y}})
   assert.ok(repairButton && repairButton.x>0 && repairButton.x<width && repairButton.y>0 && repairButton.y<height)
   await page.mouse.click(repairButton.x,repairButton.y)
   assert.equal(await page.evaluate(()=>state.questStage),'done')
   await page.evaluate(()=>{showFind('quiet-yard');render()})
   await photo('quiet-yard')
   assert.deepEqual(await page.evaluate(()=>{const coins=state.coins;const called=repairQuest();return {called, delta:state.coins-coins}}),{called:false,delta:0})
   await page.keyboard.press('Enter')
   assert.equal(await page.evaluate(()=>mode),'collection')
   await photo('collection')
   await page.evaluate(()=>{showFind('pager-x10');render()})
   assert.equal(await page.evaluate(()=>replayId),'pager-x10')
   await photo('pager')
   const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('tipa-gribok-1')))
   await page.reload()
   await page.waitForFunction(()=>state.questStage==='done')
   const reloaded=await page.evaluate(()=>JSON.parse(localStorage.getItem('tipa-gribok-1')))
   for(const k of ['coins','best','classicBest','xp','finds','owned'])assert.deepEqual(reloaded[k],save[k])
   assert.ok(['quiet-yard','pager-x10','summer-2006','caught-wave'].every(x=>reloaded.finds.includes(x)))
   assert.deepEqual(network,[])
   assert.deepEqual(errors,[])
   await ctx.close()
   console.log(version+' packaged ZIP offline',width+'x'+height,stateSequence.join(' → '),reloaded.finds.join(', '))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
