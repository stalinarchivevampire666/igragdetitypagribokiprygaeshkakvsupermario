// Run from the repository root with Node.js. Rendering is disabled.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const files = ['art.js','forest.js','game.js']
const script = files.map(file => fs.readFileSync(__dirname + '/../Game/' + file, 'utf8')).join('\n')
const runnableScript = script.replace('resize();requestAnimationFrame(frame)','')
const summerHatSkin=6,waveHatSkin=7
function makeContext(saved){
 const values = new Map()
 if(saved!==undefined)values.set('tipa-gribok-1',typeof saved==='string'?saved:JSON.stringify(saved))
 const localStorage = {getItem(key){return values.get(key) ?? null},setItem(key,value){values.set(key,value)}}
 const windowListeners = {}
 const context = {
  assert, console, localStorage, windowListeners,
  document:{querySelector(){return {getContext(){},addEventListener(){}}}, createElement(){return {}},addEventListener(){}},
  window:{addEventListener(name,listener){windowListeners[name]=listener}}
 }
 return {context,values,windowListeners}
}
const {context} = makeContext({best:0,coins:0,skin:1,owned:[0,1],sound:false,hits:0,kills:0,bosses:0,chain:0,claimed:[]})
vm.runInNewContext(runnableScript + `
assert.equal(state.level,1)
assert.equal(state.xp,0)
assert.deepEqual(Array.from(state.owned),[0,1])
function tick(n){for(let i=0;i<n;i++)advance(1/60)}
start()
const crossFrames=Math.ceil(game.sec*60)
tick(crossFrames)
assert.equal(game.phase,'fly')
assert.ok(game.dist<=0)
tick(1)
assert.ok(game.dist<0)
assert.notEqual(game.dist,0)
game.t=.5;game.dist=game.velocity*.115
assert.equal(game.hp,3)
slam()
tick(21)
assert.equal(game.score,25)
assert.equal(game.coins,1)
assert.equal(game.chain,1)
for(let i=1;i<12;i++){
  game.dist=game.velocity*.115
  slam()
  tick(21)
  assert.equal(game.hits,i+1)
  if(i===8)assert.equal(game.boss,3)
}
assert.equal(state.bosses,1)
assert.equal(game.hp,3)
assert.equal(game.chain,12)
assert.equal(game.score,2625)
assert.equal(game.coins,14)
assert.equal(state.kills,10)
assert.equal(game.xp,36)
assert.equal(state.xp,36)
assert.equal(state.level,1)
assert.equal(state.xpVersion,2)
assert.equal(JSON.parse(localStorage.getItem('tipa-gribok-1')).xp,36)
tick(12)
slam()
tick(10)
assert.equal(game.hp,2)
assert.equal(game.chain,0)
assert.equal(state.xp,36)
for(let i=0;i<720 && mode==='play';i++)tick(1)
assert.equal(mode,'over')
start()
assert.equal(game.hp,3)
assert.equal(game.score,0)
assert.equal(state.best,2625)
pause()
assert.equal(mode,'pause')
home()
assert.equal(mode,'menu')
assert.equal(gainXP(5000),true)
assert.equal(state.level,5)
assert.equal(state.xp,1500)
assert.equal(gainXP(1),false)
assert.equal(state.xp,1500)
console.log('OK: tutorial, hits, boss, combo, XP levels, miss, game over, restart, pause and best score')
`, context)

const corrupted = makeContext({
 best:'not-a-number',coins:null,skin:99,owned:null,sound:'false',
 hits:{},kills:null,bosses:'3',chain:-1,claimed:null,xp:'80',upgrades:null,boosters:null
})
vm.runInNewContext(runnableScript + `
assert.equal(state.skin,0)
assert.deepEqual(Array.from(state.owned),[0])
assert.deepEqual(Array.from(state.claimed),[])
assert.equal(state.sound,true)
assert.equal(state.xp,0)
assert.deepEqual(JSON.parse(JSON.stringify(state.upgrades)),{precision:0,purse:0})
assert.deepEqual(JSON.parse(JSON.stringify(state.boosters)),{shield:0,magnet:0,focus:0})
for(const key of ['best','coins','hits','kills','bosses','chain'])assert.equal(state[key],0)
assert.doesNotThrow(()=>state.owned.includes(0))
assert.equal(JSON.parse(localStorage.getItem(saveKey)).skin,0)
`, corrupted.context)

const migrated = makeContext({
 best:125,coins:42,skin:2,owned:[0,2],sound:false,hits:15,bosses:1,chain:8,xp:80,
 claimed:[0,1,2,2,'chain','unknown',-1]
})
vm.runInNewContext(runnableScript + `
assert.equal(state.best,0)
assert.equal(state.coins,42)
assert.equal(state.skin,2)
assert.equal(state.hits,15)
assert.equal(state.kills,15)
assert.equal(state.bosses,1)
assert.equal(state.chain,8)
assert.equal(state.xp,150)
assert.equal(state.level,2)
assert.equal(state.xpVersion,2)
assert.equal(state.sound,false)
assert.deepEqual(JSON.parse(JSON.stringify(state.upgrades)),{precision:0,purse:0})
assert.deepEqual(Array.from(state.claimed),['hits','chain','bosses'])
assert.deepEqual(JSON.parse(localStorage.getItem(saveKey)).claimed,['hits','chain','bosses'])
`, migrated.context)

const unreadable = makeContext('{invalid json')
vm.runInNewContext(runnableScript + `
assert.equal(state.skin,0)
assert.deepEqual(Array.from(state.owned),[0])
assert.deepEqual(JSON.parse(localStorage.getItem(saveKey)).owned,[0])
`, unreadable.context)

const maxLevelSave = makeContext({xp:560,level:5})
vm.runInNewContext(runnableScript + `
assert.equal(state.xp,1500)
assert.equal(state.level,5)
`, maxLevelSave.context)

const keyboard = makeContext()
vm.runInNewContext(runnableScript + `
function press(code,repeat=false){
 let prevented=false
 windowListeners.keydown({code,repeat,preventDefault(){prevented=true}})
 return prevented
}
for(const submenu of ['shop','tasks','help']){
 mode=submenu
 assert.equal(press('Space'),false)
 assert.equal(mode,submenu)
 assert.equal(press('Enter'),false)
 assert.equal(mode,submenu)
}
mode='menu';assert.equal(press('Space'),true);assert.equal(mode,'play')
mode='over';assert.equal(press('Enter'),true);assert.equal(mode,'play')
mode='pause';assert.equal(press('Space'),true);assert.equal(mode,'play')
mode='play';assert.equal(press('Enter',true),false);assert.equal(mode,'play')
`, keyboard.context)
console.log('OK: corrupted-save recovery, task-claim migration and keyboard mode gating')

const duplicateClaim = makeContext({hits:15,coins:5})
vm.runInNewContext(runnableScript + `
assert.equal(claimTask('hits'),true)
assert.equal(claimTask('hits'),false)
assert.equal(claimTask('chain'),false)
assert.equal(claimTask('unknown'),false)
assert.equal(state.coins,11)
assert.equal(state.xp,10)
assert.deepEqual(Array.from(state.claimed),['hits'])
assert.deepEqual(JSON.parse(localStorage.getItem(saveKey)).claimed,['hits'])
`, duplicateClaim.context)
console.log('OK: rapid duplicate task-claim protection')

const economy = makeContext({
 coins:500,upgrades:{precision:0,purse:0},boosters:{shield:0,magnet:0,focus:0}
})
vm.runInNewContext(runnableScript + `
assert.ok(Math.abs(perfectRadius()-.36)<1e-9)
assert.equal(buyUpgrade('precision'),true)
assert.equal(buyUpgrade('purse'),true)
assert.equal(state.coins,290)
assert.equal(state.upgrades.precision,1)
assert.equal(state.upgrades.purse,1)
assert.ok(Math.abs(perfectRadius()-.385)<1e-9)
assert.equal(buyBooster('shield'),true)
assert.equal(buyBooster('magnet'),true)
assert.equal(buyBooster('focus'),true)
assert.equal(state.coins,111)
assert.equal(buyBooster('unknown'),false)
start()
assert.equal(game.hp,3)
assert.equal(game.shield,true)
assert.equal(game.magnetKills,10)
assert.equal(game.focus,true)
assert.deepEqual(JSON.parse(localStorage.getItem(saveKey)).boosters,{shield:0,magnet:0,focus:0})
assert.ok(Math.abs(perfectRadius()-.465)<1e-9)
game.dist=0;impact()
assert.equal(state.coins,113)
assert.equal(game.magnetKills,9)
for(let i=0;i<4;i++){game.dist=1;impact()}
assert.equal(state.hits,5)
assert.equal(state.coins,117)
assert.equal(game.magnetKills,5)
const coinsBeforeBoss=state.coins,killsBeforeBoss=state.kills
game.boss=3;game.dist=0;impact()
assert.equal(state.coins,coinsBeforeBoss)
assert.equal(state.kills,killsBeforeBoss)
assert.equal(game.magnetKills,5)
game.dist=0;impact()
assert.equal(state.coins,coinsBeforeBoss)
assert.equal(state.kills,killsBeforeBoss)
game.dist=0;impact()
assert.equal(state.coins,coinsBeforeBoss+10)
assert.equal(state.kills,killsBeforeBoss+1)
assert.equal(game.magnetKills,4)
game.dist=2;game.hp=3;game.shield=true;impact()
assert.equal(game.hp,3)
assert.equal(game.shield,false)
game.dist=1.1;impact()
assert.equal(game.hp,2)
`, economy.context)
console.log('OK: slow XP migration, shop purchases, limited boosters and kill rewards')

const hatShop=makeContext({coins:300})
vm.runInNewContext(runnableScript+`
assert.equal(buyHat(summerHatSkin),false)
assert.equal(buyHat(waveHatSkin),false)
assert.equal(buyHat(3),true)
assert.equal(buyHat(3),false)
assert.equal(state.coins,210)
assert.ok(state.owned.includes(3))
`,hatShop.context)

const questMigration=makeContext({bosses:1,skin:summerHatSkin,owned:[0,summerHatSkin],finds:null})
vm.runInNewContext(runnableScript+`
assert.equal(state.questStage,'antenna')
assert.deepEqual(Array.from(state.owned),[0])
assert.deepEqual(Array.from(state.finds),[])
assert.equal(state.skin,0)
`,questMigration.context)

const summerMigration=makeContext({bosses:3,skin:6,owned:[0,6],finds:['unknown']})
vm.runInNewContext(runnableScript+`
assert.ok(state.owned.includes(summerHatSkin))
assert.equal(state.skin,summerHatSkin)
assert.deepEqual(Array.from(state.finds),['summer-2006'])
`,summerMigration.context)

const questFlow=makeContext({sound:false})
vm.runInNewContext(runnableScript+`
start()
game.boss=1;game.dist=0;impact()
assert.equal(state.questStage,'antenna')
assert.equal(game.questInvite,true)
assert.equal(game.questTracking,false)
assert.equal(JSON.parse(localStorage.getItem(saveKey)).questStage,'antenna')
home();start()
assert.equal(game.questTracking,true)
game.dist=0;impact();game.dist=0;impact()
assert.equal(game.questStreak,2)
pause();mode='play'
game.dist=0;impact()
assert.equal(state.questStage,'boss')
assert.equal(game.signalTime,.7)
assert.equal(JSON.parse(localStorage.getItem(saveKey)).questStage,'boss')
game.boss=1;game.dist=0;impact()
assert.equal(state.questStage,'repair')
assert.equal(game.questBossFound,true)
const coinsBeforeRepair=state.coins
assert.equal(repairQuest(),false);mode='quest'
assert.equal(repairQuest(),true)
assert.equal(state.questStage,'done')
assert.equal(state.coins,coinsBeforeRepair)
assert.ok(state.owned.includes(waveHatSkin))
assert.deepEqual(Array.from(state.finds),['quiet-yard','caught-wave'])
assert.equal(mode,'replay')
assert.equal(repairQuest(),false)
assert.equal(state.coins,coinsBeforeRepair)
updateReplay(1)
assert.equal(mode,'collection')
const foundBefore=Array.from(state.finds)
assert.equal(showFind('quiet-yard'),true)
finishReplay()
assert.deepEqual(Array.from(state.finds),foundBefore)
assert.equal(state.coins,coinsBeforeRepair)
`,questFlow.context)
console.log('OK: quest unlock, exact-hit series, pause, boss, repair and replay')

const failedQuestSeries=makeContext({questStage:'antenna'})
vm.runInNewContext(runnableScript+`
start()
game.dist=0;impact();game.dist=0;impact()
game.dist=.6;impact()
assert.equal(state.questStage,'antenna')
assert.equal(game.questStreak,0)
game.dist=0;impact();game.dist=0;impact();game.dist=2;impact()
assert.equal(state.questStage,'antenna')
assert.equal(game.questStreak,0)
`,failedQuestSeries.context)

const myceliumQuest=makeContext({questStage:'antenna',bosses:1,skill:'mycelium'})
vm.runInNewContext(runnableScript+`
start()
game.dist=0;impact();game.dist=0;impact()
assert.equal(game.chain,2)
game.dist=2;impact()
assert.equal(game.questStreak,0)
assert.equal(state.questStage,'antenna')
assert.equal(game.chain,2)
`,myceliumQuest.context)

const collectorQuest=makeContext({questStage:'antenna',bosses:1,skill:'collector'})
vm.runInNewContext(runnableScript+`
start()
for(let i=0;i<3;i++){game.dist=0;impact()}
assert.equal(state.questStage,'boss')
assert.equal(state.coins,4)
`,collectorQuest.context)

const discoveries=makeContext({questStage:'done',bosses:2})
vm.runInNewContext(runnableScript+`
start()
game.chain=9;game.dist=0;impact()
assert.equal(game.pagerFound,true)
assert.ok(state.finds.includes('pager-x10'))
game.chain=9;game.dist=0;impact()
assert.equal(game.pagerFound,true)
assert.equal(state.finds.filter(id=>id==='pager-x10').length,1)
start();game.chain=9;game.dist=0;impact();assert.equal(game.pagerFound,false)
game.boss=1;game.dist=0;impact()
assert.equal(state.bosses,3)
assert.equal(game.summerHatFound,true)
assert.ok(state.owned.includes(summerHatSkin))
assert.equal(state.finds.filter(id=>id==='summer-2006').length,1)
game.boss=1;game.dist=0;impact()
assert.equal(state.bosses,4)
assert.equal(game.summerHatFound,false)
assert.equal(state.finds.filter(id=>id==='summer-2006').length,1)
`,discoveries.context)
console.log('OK: one-time pager and third-boss rewards')

const gameRoot = __dirname + '/../Game/'
const index = fs.readFileSync(gameRoot + 'index.html', 'utf8')
const manifest = JSON.parse(fs.readFileSync(gameRoot + 'manifest.webmanifest', 'utf8'))
const serviceWorker = fs.readFileSync(gameRoot + 'service-worker.js', 'utf8')
assert.ok(fs.existsSync(__dirname + '/../Screenshots/gameplay-v0.3.png'))
for (const shot of ['quest','collection','quiet-yard','pager']) assert.ok(fs.existsSync(__dirname + '/../Screenshots/v0.5-'+shot+'.png'))
assert.equal(manifest.display, 'standalone')
assert.equal(manifest.scope, './')
assert.ok(manifest.icons.some(icon => icon.src === './icon.png'))
assert.match(index, /rel="manifest" href="\.\/manifest\.webmanifest"/)
assert.match(index, /serviceWorker\.register\("\.\/service-worker\.js"\)/)
const precache = serviceWorker.match(/const CORE_ASSETS = (\[[\s\S]*?\]);/)
assert.ok(precache, 'service worker must declare its offline precache')
for (const asset of JSON.parse(precache[1])) {
  const file = asset === './' ? 'index.html' : asset.slice(2)
  assert.ok(fs.existsSync(gameRoot + file), `offline asset missing: ${asset}`)
}
console.log('OK: installable web app metadata and offline assets')

async function testOfflineUpgrade(){
 const handlers={},origin='https://game.test',cacheData=new Map()
 const urlOf=request=>new URL(typeof request==='string'?request:request.url,origin).href
 function createCache(){
  const entries=new Map()
  return {
   async addAll(assets){for(const asset of assets)entries.set(urlOf(asset),{body:asset})},
   async put(request,response){entries.set(urlOf(request),response)},
   async match(request){return entries.get(urlOf(request))||null}
  }
 }
 const caches={
  async open(name){if(!cacheData.has(name))cacheData.set(name,createCache());return cacheData.get(name)},
  async keys(){return [...cacheData.keys()]},
  async delete(name){return cacheData.delete(name)},
  async match(request){
   for(const cache of cacheData.values()){
    const response=await cache.match(request)
    if(response)return response
   }
   return null
  }
 }
 cacheData.set('gribobas-beta-0.2.0',createCache())
 const savedProgress=JSON.stringify({coins:42,xp:80,hits:15,owned:[0,2]})
 const storage=new Map([['tipa-gribok-1',savedProgress]])
 let skipped=false,claimed=false
 const workerContext={
  self:{
   location:{origin},
   addEventListener(name,handler){handlers[name]=handler},
   async skipWaiting(){skipped=true},
   clients:{async claim(){claimed=true}}
  },
  caches,fetch:async()=>{throw new Error('offline')},URL,Response,console
 }
 vm.runInNewContext(serviceWorker,workerContext)
 async function dispatch(name,event){
  let pending
  event.waitUntil=promise=>{pending=promise}
  handlers[name](event)
  await pending
 }
 await dispatch('install',{})
 assert.equal(skipped,true)
 await dispatch('activate',{})
 assert.equal(claimed,true)
 assert.deepEqual(await caches.keys(),['gribobas-beta-0.6.0'])
 assert.equal(storage.get('tipa-gribok-1'),savedProgress)
 let offlineResponse
 handlers.fetch({
  request:{method:'GET',url:origin+'/',mode:'navigate'},
  respondWith(promise){offlineResponse=promise}
 })
 assert.equal((await offlineResponse).body,'./')
 assert.equal(storage.get('tipa-gribok-1'),savedProgress)
}

testOfflineUpgrade().then(
 ()=>console.log('OK: 0.2-to-0.5 cache upgrade, offline launch and saved progress preservation'),
 error=>{console.error(error);process.exitCode=1}
)

const feature04=makeContext({sound:false})
vm.runInNewContext(runnableScript+`
start();assert.equal(state.tutorialDone,false)
const a=game.dist;advance(.1);assert.ok(game.dist<a)
game.dist=game.velocity*.115;slam();const d=game.dist;advance(.05);assert.ok(game.dist<d);advance(.065001)
const hitPosition=game.dist;advance(.06);assert.ok(game.dist<hitPosition);assert.equal(game.phase,'hit')
for(const k of [0,10,100]){const ms=2100/enemyVelocity(k,180);assert.ok(ms>=100&&ms<=150)}
const initialRate=(enemyVelocity(.0001,0)-enemyVelocity(0,0))/.0001
assert.ok(initialRate>1.41&&initialRate<1.43)
assert.equal(game.score,25);assert.equal(state.best,25);assert.equal(state.tutorialDone,true)
assert.ok(enemyVelocity(1,0)>enemyVelocity(0,0));assert.ok(enemyVelocity(0,180)>enemyVelocity(0,60))
state.bosses=1;state.skill='collector';start();for(let i=0;i<3;i++){game.dist=0;impact()}assert.equal(game.coins,4)
state.skill='mycelium';start();game.dist=0;impact();game.dist=2;impact();assert.equal(game.chain,1);game.dist=2;impact();assert.equal(game.chain,0)
state.boosters.shield=2;state.runMode='classic';start();assert.equal(game.shield,false);assert.equal(state.boosters.shield,2);assert.equal(game.skill,'none');let normal=state.best;game.dist=0;impact();assert.equal(state.classicBest,25);assert.equal(state.best,normal)
`,feature04.context)
console.log('OK: beta 0.4 movement, live record, tutorial, skills and classic mode')

const priorRelease = makeContext({recordVersion:'0.5.1',best:420,classicBest:180,coins:99,skin:1,owned:[0,1],sound:false,hits:15,kills:15,bosses:3,xp:420,xpVersion:2,questStage:'done',finds:['pager-x10']})
vm.runInNewContext(runnableScript+`
assert.equal(state.best,0);assert.equal(state.classicBest,0);assert.equal(state.recordVersion,'0.6.0')
assert.equal(state.coins,99);assert.equal(state.xp,420);assert.equal(state.skin,1);assert.ok(state.owned.includes(1));assert.equal(state.questStage,'done');assert.ok(state.finds.includes('pager-x10'));assert.equal(state.tutorialDone,true)
start();game.dist=0;impact();assert.ok(state.best>0)
state.runMode='classic';start();game.dist=0;impact();assert.ok(state.classicBest>0)
`,priorRelease.context)
const restored = makeContext(priorRelease.values.get('tipa-gribok-1'))
vm.runInNewContext(runnableScript+`
assert.ok(state.best>0);assert.ok(state.classicBest>0);assert.equal(state.recordVersion,'0.6.0')
`,restored.context)
console.log('OK: both records reset on version change but survive reloads of the same version')

const startupBalance=makeContext({sound:false,coins:13})
vm.runInNewContext(runnableScript+`
const windowMs=(kills,seconds)=>2100/enemyVelocity(kills,seconds)
assert.equal(windowMs(0,0),800)
assert.ok(windowMs(1,1)>=665&&windowMs(1,1)<=675)
assert.ok(windowMs(3,3)>=590&&windowMs(3,3)<=600)
assert.ok(windowMs(20,12)>=300&&windowMs(20,12)<=320)
assert.ok(windowMs(20,24)>=175&&windowMs(20,24)<=190)
const formerVelocity=(kills,t)=>{const a=Math.min(1,t/60),cap=.48+1.62*a*a*(3-2*a);return 2.625+14*(Math.min(t,180)/180)**1.75+2*(1-Math.exp(-Math.max(0,t-180)/60))+cap*(1-Math.exp(-kills*1.42/cap))}
for(const elapsed of [0,1,3,6,12,24,36,60,180,3600]){
 for(const kills of [0,1,3,10,20,50,100]){
  const ms=windowMs(kills,elapsed)
  assert.ok(Math.abs(ms-2100/formerVelocity(kills,elapsed*5))<.0001)
  assert.ok(ms>=100)
  if(elapsed===36)assert.ok(ms>=112&&ms<=127)
 }
}
for(const age of [0,15,30,60])for(let k=0;k<9;k++)assert.ok(enemyVelocity(k+1,age)>enemyVelocity(k,age))
assert.equal(buyBooster('magnet'),false)
state.coins=14
assert.equal(buyBooster('magnet'),true);assert.equal(state.coins,0)
start()
for(let i=0;i<9;i++){game.dist=0;impact()}
game.boss=1;game.dist=0;impact()
assert.equal(game.magnetKills,0)
assert.equal(state.coins,28) // 14 underlying coins, 14 extra: perfect play breaks even.
assert.equal(state.level,1)
`,startupBalance.context)
const ordinaryMagnet=makeContext({sound:false,coins:14})
vm.runInNewContext(runnableScript+`
assert.equal(buyBooster('magnet'),true);start()
for(let i=0;i<9;i++){game.dist=1;impact()}
game.boss=1;game.dist=1;impact()
assert.equal(game.magnetKills,0)
assert.equal(state.coins,16) // 8 underlying coins, 8 extra: ordinary play does not profit.
`,ordinaryMagnet.context)
console.log('OK: 0.6 five-times difficulty clock, 36s window, floor and magnet payback')

{
 const {context}=makeContext()
 vm.runInNewContext(runnableScript + `
 for(const run of [0,36,120]){
  start();game.run=run;game.hp=99;wave()
  const speed=game.velocity
  for(let i=0;i<60;i++)advance(1/120)
  assert.ok(Math.abs(flight(game)-1)<1e-10)
  const hp=game.hp
  for(let i=0;i<360;i++)advance(1/120)
  assert.ok(Math.abs(flight(game))<1e-10)
  assert.ok(game.hp<hp && game.score===0)
  assert.ok(game.velocity>=speed)
  assert.ok(Math.abs(game.heroAge-3.5)<1e-10)
 }
 start();game.heroAge=.5;game.dist=game.velocity*.115;slam()
 assert.equal(game.from,1)
 advance(.114)
 assert.equal(game.phase,'drop');assert.equal(game.score,0)
 advance(.001)
 assert.equal(game.phase,'hit');assert.equal(game.score,25)
 assert.equal(game.heroAge,0);assert.equal(game.manualImpact,true)
 start();advance(.05,.4)
 assert.equal(game.heroAge,.4);assert.equal(game.run,.05)
 `,context)
 console.log('OK: independent 0.5s ascent, 3s passive descent, auto miss and 115ms manual strike')
}
