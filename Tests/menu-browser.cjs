'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')

async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
 try{
  const p=await browser.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true,offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL(process.argv[2]).href)
  await p.waitForFunction(()=>mode==='menu'&&W>0)
  await p.evaluate(()=>{state.sound=false;state.coins=250;state.hits=16;state.best=1000;start();pause()})
  for(const [width,height] of [[320,568],[375,667],[390,844],[844,390]]){
   await p.setViewportSize({width,height})
   await p.waitForFunction(([w,h])=>W===w&&H===h&&!needsResize,[width,height])
   const failures=await p.evaluate(()=>{
    const problems=[]
    function check(screen){
     mode=screen;render()
     for(const z of zones){
      if(z.x<L||z.x>R||z.y<T||z.y>B||target(z.x,z.y)!==z)problems.push([mode,z.x,z.y])
     }
    }
    const before=JSON.stringify([state,game,localStorage.getItem(saveKey)])
    for(const tab of ['hats','upgrades','boosters']){
     shopTab=tab
     const catalog=tab==='hats'?caps:tab==='upgrades'?upgradeCatalog:boosterCatalog
     for(let i=0;i<catalog.length;i++){
      viewSkin=shopIndex=i;check('shop')
      if(zones.length!==7)problems.push([tab,i])
     }
    }
    for(const name of ['skills','help','pause','over','tasks','settings','collection','quest'])check(name)
    if(before!==JSON.stringify([state,game,localStorage.getItem(saveKey)]))problems.push('preview changed progress')
    return problems
   })
   assert.deepEqual(failures,[])
  }
  async function tap(index){
   const pos=await p.evaluate(i=>{render();return [zones[i].x,zones[i].y]},index)
   await p.touchscreen.tap(...pos)
  }
  await p.evaluate(()=>{mode='shop';shopTab='hats';viewSkin=11})
  await tap(5)
  assert.deepEqual(await p.evaluate(()=>[state.skin,state.coins]),[0,250])
  await tap(2);await tap(4);await tap(5)
  assert.deepEqual(await p.evaluate(()=>[state.boosters.magnet,state.coins]),[1,236])
  await tap(1);await tap(5)
  assert.deepEqual(await p.evaluate(()=>[state.upgrades.precision,state.coins]),[1,146])
  await p.evaluate(()=>mode='tasks')
  await tap(0)
  assert.deepEqual(await p.evaluate(()=>[state.claimed,state.coins]),[['hits'],152])
  await p.evaluate(()=>mode='help')
  await tap(0)
  assert.equal(await p.evaluate(()=>mode),'play')
  assert.deepEqual(errors,[])
  console.log('OK: offline illustrated menus, non-mutating previews, purchases, rewards and start')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
