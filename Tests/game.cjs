// Run from the repository root with Node.js. Rendering is disabled.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const files = ['art.js','forest.js','game.js']
const script = files.map(file => fs.readFileSync(__dirname + '/../Game/' + file, 'utf8')).join('\n')
const runnableScript = script.replace('resize();requestAnimationFrame(frame)','')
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
assert.equal(state.best,125)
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
assert.equal(state.coins,25)
assert.equal(buyBooster('unknown'),false)
start()
assert.equal(game.hp,3)
assert.equal(game.shield,true)
assert.equal(game.magnetKills,10)
assert.equal(game.focus,true)
assert.deepEqual(JSON.parse(localStorage.getItem(saveKey)).boosters,{shield:0,magnet:0,focus:0})
assert.ok(Math.abs(perfectRadius()-.465)<1e-9)
game.dist=0;impact()
assert.equal(state.coins,27)
assert.equal(game.magnetKills,9)
for(let i=0;i<4;i++){game.dist=1;impact()}
assert.equal(state.hits,5)
assert.equal(state.coins,31)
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

const gameRoot = __dirname + '/../Game/'
const index = fs.readFileSync(gameRoot + 'index.html', 'utf8')
const manifest = JSON.parse(fs.readFileSync(gameRoot + 'manifest.webmanifest', 'utf8'))
const serviceWorker = fs.readFileSync(gameRoot + 'service-worker.js', 'utf8')
assert.ok(fs.existsSync(__dirname + '/../Screenshots/gameplay-v0.3.png'))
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
 assert.deepEqual(await caches.keys(),['gribobas-beta-0.4.1'])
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
 ()=>console.log('OK: 0.2-to-0.4 cache upgrade, offline launch and saved progress preservation'),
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

const lostSignal=makeContext({sound:false,coins:42,best:100,classicBest:25,xp:80,owned:[0,1],xpVersion:2})
vm.runInNewContext(runnableScript+`
const strike=(dist=0)=>{game.dist=dist;impact()}
assert.equal(state.quest.stage,'locked')
start();for(let i=0;i<3;i++)strike();assert.equal(state.quest.stage,'locked')
game.boss=1;strike();assert.equal(state.quest.stage,'antenna')
for(let i=0;i<3;i++)strike();assert.equal(state.quest.stage,'antenna')
start();strike();strike();strike(2);assert.equal(game.questStreak,0)
strike();strike();strike(.7);assert.equal(game.questStreak,0)
strike();pause();assert.equal(game.questStreak,1);mode='play'
strike();game.boss=1;strike();assert.equal(state.quest.stage,'boss')
assert.equal(JSON.parse(localStorage.getItem(saveKey)).quest.stage,'boss')
assert.equal(repairLostSignal(),false)
`,lostSignal.context)
const resumeSignal=makeContext(lostSignal.values.get('tipa-gribok-1'))
vm.runInNewContext(runnableScript+`
assert.equal(state.quest.stage,'boss')
state.runMode='classic';start();game.boss=1;game.dist=0;impact()
assert.equal(state.quest.stage,'repair');assert.equal(repairLostSignal(),false)
pause();assert.equal(repairLostSignal(),false);mode='over'
const beforeRepairCoins=state.coins, beforeRepairXp=state.xp, beforeRepairBest=state.best
assert.equal(repairLostSignal(),true);assert.equal(repairLostSignal(),false)
assert.equal(state.coins,beforeRepairCoins);assert.equal(state.xp,beforeRepairXp);assert.equal(state.best,beforeRepairBest)
assert.equal(JSON.parse(localStorage.getItem(saveKey)).quest.stage,'complete')
`,resumeSignal.context)
const legacySignal=makeContext({sound:false,bosses:3,best:88,classicBest:25,coins:42,xp:80,owned:[0,1],xpVersion:2,quest:{stage:'broken'}})
vm.runInNewContext(runnableScript+`
assert.equal(state.quest.stage,'antenna');assert.equal(state.best,88)
assert.equal(state.classicBest,25);assert.equal(state.coins,42);assert.equal(state.xp,80)
assert.deepEqual(Array.from(state.owned),[0,1])
`,legacySignal.context)
console.log('OK: persisted Lost Signal quest, next-run gate, streak reset, reload, legacy migration and idempotent repair')
