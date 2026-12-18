'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1})
  await p.goto(pathToFileURL(process.argv[2]).href)
  await p.evaluate(async()=>{
   resize();needsResize=false;render();await document.fonts.ready
   const fill=screenCtx.fillText
   window.rects=[]
   screenCtx.fillText=function(text,x,y,width=Infinity){
    const m=this.measureText(text),matrix=this.getTransform()
    const pt=matrix.transformPoint({x,y})
    const half=Math.min(width,m.width)*.5*Math.abs(matrix.a)
    rects.push({text:String(text),l:pt.x-half,r:pt.x+half,t:pt.y-m.actualBoundingBoxAscent*matrix.d,b:pt.y+m.actualBoundingBoxDescent*matrix.d})
    return fill.apply(this,arguments)
   }
  })
  for(const [width,height] of [[320,568],[375,667],[390,844],[768,1024],[568,320],[844,390],[1024,768]]){
   await p.setViewportSize({width,height})
   const bad=await p.evaluate(()=>{
    resize();state.sound=false;state.best=12345678;state.level=10;state.xp=5000;state.coins=98765
    start()
    const found=new Set()
    function inspect(name){
     mode=name;rects.length=0;render()
     for(const [i,a] of rects.entries())for(const b of rects.slice(i+1)){
      if(a.text===b.text)continue // intentional layered lettering
      if(a.r>b.l&&b.r>a.l&&a.b>b.t&&b.b>a.t)found.add(name+' '+a.text+' / '+b.text)
     }
    }
    Object.assign(game,{shield:true,focus:true,magnetKills:7,dew:true,beaconUntil:20,clockUntil:25,compassUntil:35,forkCues:5,forkUntil:30,score:12850,chain:44,encounter:18,run:13,activeRun:13,dist:0,enemyTier:3,skill:'collector'})
    impact();game.signalTime=.7
    game.text='В яблочко!  +250  Уровень 10! · РЕКОРД! · Новый квест!'
    for(let i=0;i<54;i++){
     game.run=13+i/60;game.pop=Math.max(0,.63-i/60);now=game.run;inspect('play')
    }
    game.enemy={...decoyRules,tier:0,decoy:true};inspect('play')
    state.hits=22;state.bosses=3;state.chain=18;state.questStage='repair'
    for(const mode of ['menu','pause','settings','skills','over','tasks','quest','collection','help'])inspect(mode)
    for(const tab of ['hats','upgrades','boosters']){
     shopTab=tab
     const catalog=tab==='hats'?caps:tab==='upgrades'?upgradeCatalog:boosterCatalog
     for(let i=0;i<catalog.length;i++){viewSkin=shopIndex=i;inspect('shop')}
    }
    return [...found]
   })
   if(bad.length)errors.push([width,height,bad])
  }
  assert.deepEqual(errors,[])
  console.log('OK: text bounds in seven viewports, menus, hit animation and full effects')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
