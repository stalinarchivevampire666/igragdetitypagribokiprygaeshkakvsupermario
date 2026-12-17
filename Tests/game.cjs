// Run from the repository root with Node.js. Rendering is disabled.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const files = ['art.js','forest.js','game.js']
const script = files.map(file => fs.readFileSync(__dirname + '/../Game/' + file, 'utf8')).join('\n')
const runnableScript = script.replace(/\nscheduleFrame\(\)\s*$/,'')
const summerHatSkin=6,waveHatSkin=7
function makeContext(saved){
 const values = new Map()
 if(saved!==undefined)values.set('tipa-gribok-1',typeof saved==='string'?saved:JSON.stringify(saved))
 const localStorage = {getItem(key){return values.get(key) ?? null},setItem(key,value){values.set(key,value)}}
 const windowListeners = {}, documentListeners = {}, pointerListeners = {}
 const context = {
  assert, console, localStorage, windowListeners, documentListeners, pointerListeners,
  document:{hidden:false,getElementById(){return null},querySelector(){return {getContext(){},addEventListener(name,fn){pointerListeners[name]=fn}}}, createElement(){return {}},addEventListener(name,fn){documentListeners[name]=fn}},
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
assert.equal(game.misses,0)
assert.ok(game.dist<=0)
tick(1)
assert.ok(game.dist<0)
assert.notEqual(game.dist,0)
game.t=.5;game.dist=game.velocity*.115
assert.equal(game.hp,3)
assert.equal(game.misses,0)
slam()
tick(21)
assert.equal(game.score,25)
assert.equal(game.coins,1)
assert.equal(game.chain,1)
for(let i=1;i<12;i++){
  // Keep this historical reward fixture deterministic; roster acceptance follows separately.
  if(i<9){game.enemy={...enemyTiers[0].variants[0],hp:1,tier:0};game.enemyHP=1;game.boss=0}
  if(i===9)game.boss=3
  if(i===11)game.safeSinceDecoy=0 // Exercise a normal miss after the boss, not a decoy.
  game.dist=game.velocity*.115
  slam()
  tick(21)
  assert.equal(game.hits,i+1)
}
  assert.equal(game.misses,0)
assert.equal(state.bosses,1)
assert.equal(game.hp,3)
assert.equal(game.chain,12)
assert.equal(game.score,800)
assert.equal(game.coins,14)
assert.equal(state.kills,10)
assert.equal(game.xp,36)
assert.equal(state.xp,36)
assert.equal(state.level,1)
assert.equal(state.xpVersion,2)
assert.equal(JSON.parse(localStorage.getItem('tipa-gribok-1')).xp,36)
assert.equal(accuracyPercent({hits:3,misses:1}),'75%')
assert.equal(accuracyPercent({hits:0,misses:0}),'—')
tick(12)
slam()
tick(10)
assert.equal(game.hp,2)
assert.equal(game.misses,1)
assert.equal(game.chain,0)
assert.equal(state.xp,36)
for(let i=0;i<720 && mode==='play';i++)tick(1)
assert.equal(mode,'over')
start()
assert.equal(game.hp,3)
assert.equal(game.score,0)
assert.equal(game.misses,0)
assert.equal(state.best,800)
pause()
assert.equal(mode,'pause')
home()
assert.equal(mode,'menu')
assert.equal(gainXP(5000),true)
assert.equal(state.level,10)
assert.equal(state.xp,5036)
assert.equal(gainXP(1),false)
assert.equal(state.xp,5037)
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
assert.deepEqual(JSON.parse(JSON.stringify(state.boosters)),{shield:0,magnet:0,focus:0,dew:0,beacon:0,clock:0,fork:0,compass:0})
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
assert.deepEqual(JSON.parse(localStorage.getItem(saveKey)).boosters,{shield:0,magnet:0,focus:0,dew:0,beacon:0,clock:0,fork:0,compass:0})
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
const i18nSource = fs.readFileSync(gameRoot + 'i18n.js', 'utf8')
const manifest = JSON.parse(fs.readFileSync(gameRoot + 'manifest.webmanifest', 'utf8'))
const serviceWorker = fs.readFileSync(gameRoot + 'service-worker.js', 'utf8')
function loadI18n(savedLanguage){
 const stored=new Map(savedLanguage===undefined?[]:[['gribobas.language',savedLanguage]])
 const document={documentElement:{},querySelector(){return null}}
 const window={}
 vm.runInNewContext(i18nSource,{
  localStorage:{getItem(key){return stored.get(key)||null},setItem(key,value){stored.set(key,value)}},
  document,window
 })
 return {i18n:window.GribI18n,document}
}
const defaultI18n=loadI18n()
assert.equal(defaultI18n.i18n.getLanguage(),'ru')
assert.equal(defaultI18n.document.documentElement.lang,'ru')
assert.equal(defaultI18n.i18n.t('play'),'ИГРАТЬ')
assert.equal(loadI18n('en').i18n.getLanguage(),'en')
assert.equal(loadI18n('fr').i18n.getLanguage(),'fr')
console.log('OK: Russian default language and saved language preference')
assert.ok(fs.existsSync(__dirname + '/../Screenshots/gameplay-v0.3.png'))
for (const shot of ['quest','collection','quiet-yard','pager']) assert.ok(fs.existsSync(__dirname + '/../Screenshots/v0.5-'+shot+'.png'))
assert.equal(manifest.display, 'standalone')
assert.equal(manifest.scope, './')
assert.ok(manifest.icons.some(icon => icon.src === './icon.png'))
assert.match(index, /rel="manifest" href="\.\/manifest\.webmanifest"/)
assert.match(index, /serviceWorker\.register\("\.\/service-worker\.js"\)/)
assert.match(index, /URLSearchParams\(location\.search\)\.has\("vk_app_id"\)/)
assert.match(index, /vkBridge\.send\("VKWebAppInit"\)/)
const vkBootstrap = index.match(/<script>\s*([\s\S]*?)<\/script>/)[1]
let vkScript = null, vkInitCalls = 0
const vkDocument = {createElement(){return {}},head:{append(script){vkScript=script}}}
vm.runInNewContext(vkBootstrap, {
  URLSearchParams, location:{search:'?vk_app_id=123'},
  window:{vkBridge:{send(method){assert.equal(method,'VKWebAppInit');vkInitCalls++;return Promise.resolve()}}},
  document:vkDocument, console
})
assert.equal(vkScript.src, 'https://unpkg.com/@vkontakte/vk-bridge/dist/browser.min.js')
vkScript.onload()
assert.equal(vkInitCalls, 1)
vkScript = null
vm.runInNewContext(vkBootstrap, {
  URLSearchParams, location:{search:''}, window:{}, document:vkDocument, console
})
assert.equal(vkScript, null, 'regular web launch must not load VK Bridge')
const precache = serviceWorker.match(/const CORE_ASSETS = (\[[\s\S]*?\]);/)
assert.ok(precache, 'service worker must declare its offline precache')
assert.ok(JSON.parse(precache[1]).includes('./bold.ttf'))
assert.equal(manifest.name, index.match(/<title>([^<]+)/)[1])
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
 cacheData.set('gribobas-0.7.0-release',createCache())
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
 assert.deepEqual(await caches.keys(),['gribobas-1.0.1-gold'])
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
 ()=>console.log('OK: 0.2 and 0.7 to 1.0 cache upgrade, offline launch and saved progress preservation'),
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

const expandedShop=makeContext({coins:500,sound:false,owned:[0,2],skin:2})
vm.runInNewContext(runnableScript+`
assert.equal(summerHatSkin,6);assert.equal(waveHatSkin,7);assert.equal(caps.length,12)
assert.equal(buyHat(6),false);assert.equal(buyHat(7),false)
for(let i=8;i<14;i++)assert.equal(buyHat(i),false)
assert.equal(buyBooster('dew'),true);assert.equal(buyBooster('beacon'),true)
state.skin=2;state.runMode='classic';save();start()
assert.equal(activeEffects(game).length,0);assert.equal(state.boosters.dew,1);assert.equal(state.boosters.beacon,1)
state.runMode='normal';start()
assert.equal(state.boosters.dew,0);assert.equal(state.boosters.beacon,0)
assert.equal(JSON.stringify(activeEffects(game)),JSON.stringify([['dew','1'],['beacon','20с']]))
game.run=19.2;assert.equal(activeEffects(game).find(x=>x[0]==='beacon')[1],'1с')
game.run=20;assert.equal(activeEffects(game).some(x=>x[0]==='beacon'),false)
game.dist=0;impact();assert.equal(game.dew,true)
game.hp=2;game.dist=.7;impact();assert.equal(game.dew,true);assert.equal(game.hp,2)
game.dist=0;impact();assert.equal(game.dew,false);assert.equal(game.hp,3)
assert.equal(activeEffects(game).length,0)
`,expandedShop.context)
const shopReload=makeContext(expandedShop.values.get('tipa-gribok-1'))
vm.runInNewContext(runnableScript+`
assert.equal(state.skin,2);assert.equal(JSON.stringify(state.owned),'[0,2]')
assert.ok(!state.owned.includes(6)&&!state.owned.includes(7))
assert.equal(state.boosters.dew,0);assert.equal(state.boosters.beacon,0)
`,shopReload.context)
console.log('OK: shop designs, collectible gates, new effects, classic and persistence')

const toolsShop=makeContext({coins:19,sound:false,owned:[0,2,12],skin:12,hits:17,recordVersion:'1.0.0'})
vm.runInNewContext(runnableScript+`
assert.equal(state.skin,0);assert.equal(JSON.stringify(state.owned),'[0,2]')
assert.equal(buyBooster('clock'),true);assert.equal(state.coins,14)
assert.equal(buyBooster('fork'),true);assert.equal(state.coins,6)
assert.equal(buyBooster('compass'),false);state.coins=7
assert.equal(buyBooster('compass'),true);assert.equal(state.coins,0)
state.runMode='classic';start()
assert.equal(activeEffects(game).length,0)
for(const id of ['clock','fork','compass'])assert.equal(state.boosters[id],1)
state.runMode='normal';start()
for(const id of ['clock','fork','compass'])assert.equal(state.boosters[id],0)
assert.equal(clockInfo(game),72);assert.equal(compassInfo(game).seconds,30)
game.score=99999;assert.equal(compassInfo(game).seconds,30)
game.activeRun=29;assert.equal(compassInfo(game).seconds,1)
game.activeRun=30;assert.equal(compassInfo(game).seconds,30)
game.activeRun=90;assert.equal(compassInfo(game),null)
game.activeRun=0
game.score=0
const edge=game.velocity*.245;game.dist=edge
assert.equal(playForkCue(game,edge+1),false);assert.equal(game.forkCues,5)
state.sound=true;audio={state:'running'};const played=[];note=(...args)=>played.push(args)
game.enemy={decoy:true};assert.equal(playForkCue(game,edge+1),false)
game.enemy={decoy:false};assert.equal(playForkCue(game,edge+1),true)
assert.equal(playForkCue(game,edge+1),false);assert.equal(game.forkCues,4);assert.equal(played[0][0],740)
game.run=25;assert.equal(clockInfo(game),null)
game.run=30;game.forkSent=false;assert.equal(playForkCue(game,edge+1),false)
game.run=35;assert.equal(compassInfo(game),null)
assert.equal(activeEffects(game).length,0)
assert.equal(state.coins,0);assert.equal(state.xp,0);assert.equal(state.hits,17)
`,toolsShop.context)
console.log('OK: new shop timing tools, cue mute/decoys, expiry and preserved old cosmetics')

const settingsProfile=makeContext({sound:false,best:55,coins:40,musicVolume:-9,sfxVolume:172,tapHint:'bad',visualEffects:'bad',recordVersion:'1.0.0'})
vm.runInNewContext(runnableScript+`
assert.equal(state.tapHint,'first');assert.equal(state.musicVolume,0);assert.equal(state.sfxVolume,100);assert.equal(state.visualEffects,true);assert.equal(state.best,55);assert.equal(state.coins,40)
assert.equal(channelVolume('sfx'),0);assert.equal(channelVolume('music'),0);state.sound=true
assert.equal(channelVolume('sfx'),1);assert.equal(channelVolume('music'),0)
changeAudioLevel('sfxVolume',-30);changeAudioLevel('musicVolume',40)
assert.equal(channelVolume('sfx'),.7);assert.equal(channelVolume('music'),.4)
for(const modeName of ['classic','normal']){
 state.runMode=modeName;start()
 for(let n=1;n<=7;n++){
  assert.equal(game.encounter,n);assert.equal(showTapHint(game),n<=5)
  slam();wave();assert.equal(game.encounter,n);assert.equal(showTapHint(game),n<=5)
  game.enemyHP=0;wave()
 }
}
start();assert.equal(showTapHint(game),true);cycleTapHint();assert.equal(showTapHint(game),false)
cycleTapHint();slam();assert.equal(showTapHint(game),true)
state.visualEffects=false;game.dist=0;impact();assert.equal(game.sparks.length,24);assert.ok(game.score>0)
pause();openSettings();assert.equal(mode,'settings');closeSettings();assert.equal(mode,'pause')
save()
`,settingsProfile.context)
const settingsReload=makeContext(settingsProfile.values.get('tipa-gribok-1'))
vm.runInNewContext(runnableScript+`
assert.equal(state.musicVolume,40);assert.equal(state.sfxVolume,70)
assert.equal(state.visualEffects,false);assert.equal(state.tapHint,'first')
`,settingsReload.context)
console.log('OK: hint modes, settings persistence, independent sound and reduced FX')

const patchUpgrade=makeContext({recordVersion:'1.0.0',best:95,classicBest:41,coins:12,sound:false})
vm.runInNewContext(runnableScript+`
assert.equal(RELEASE_VERSION,'1.0.1')
assert.equal(SCORE_VERSION,'1.0.0')
assert.equal(state.best,95);assert.equal(state.classicBest,41);assert.equal(state.coins,12)
`,patchUpgrade.context)
console.log('OK: 1.0.1 patch version preserves existing records and progress')

const priorRelease = makeContext({recordVersion:'0.6.0',best:420,classicBest:180,coins:99,skin:1,owned:[0,1],sound:false,hits:15,kills:15,bosses:3,xp:420,xpVersion:2,questStage:'done',finds:['pager-x10']})
vm.runInNewContext(runnableScript+`
assert.equal(state.best,0);assert.equal(state.classicBest,0);assert.equal(state.recordVersion,'1.0.0')
assert.equal(state.coins,99);assert.equal(state.xp,420);assert.equal(state.skin,1);assert.ok(state.owned.includes(1));assert.equal(state.questStage,'done');assert.ok(state.finds.includes('pager-x10'));assert.equal(state.tutorialDone,true)
start();game.dist=0;impact();assert.ok(state.best>0)
state.runMode='classic';start();game.dist=0;impact();assert.ok(state.classicBest>0)
`,priorRelease.context)
const restored = makeContext(priorRelease.values.get('tipa-gribok-1'))
vm.runInNewContext(runnableScript+`
assert.ok(state.best>0);assert.ok(state.classicBest>0);assert.equal(state.recordVersion,'1.0.0')
`,restored.context)
console.log('OK: both records reset on version change but survive reloads of the same version')

const startupBalance=makeContext({sound:false,coins:13})
vm.runInNewContext(runnableScript+`
const windowMs=(kills,seconds)=>2100/enemyVelocity(kills,seconds)
assert.equal(windowMs(0,0),800)
assert.ok(windowMs(1,2)>=665&&windowMs(1,2)<=675)
assert.ok(windowMs(3,6)>=590&&windowMs(3,6)<=600)
assert.ok(windowMs(20,24)>=300&&windowMs(20,24)<=320)
assert.ok(windowMs(20,48)>=175&&windowMs(20,48)<=190)
const formerVelocity=(kills,t)=>{const a=Math.min(1,t/60),cap=.48+1.62*a*a*(3-2*a);return 2.625+14*(Math.min(t,180)/180)**1.75+2*(1-Math.exp(-Math.max(0,t-180)/60))+cap*(1-Math.exp(-kills*1.42/cap))}
for(const elapsed of [0,1,3,6,12,24,36,60,72,180,3600]){
 for(const kills of [0,1,3,10,20,50,100]){
  const ms=windowMs(kills,elapsed)
  assert.ok(Math.abs(ms-2100/formerVelocity(kills,elapsed*2.5))<.0001)
  assert.ok(ms>=100)
  if(elapsed===72)assert.ok(ms>=112&&ms<=127)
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
console.log('OK: 0.6 half-rate mob clock, 72s window, floor and magnet payback')

const roster=makeContext({sound:false})
vm.runInNewContext(runnableScript+`
const hit=dist=>{game.dist=dist;impact()}
start();assert.equal(game.enemy.hp,1);assert.equal(game.enemy.shape,'scout')
game.score=349;hit(0);game.score=349;wave();assert.equal(game.enemy.hp,1)
hit(0);game.score=5000;wave();assert.equal(game.enemy.hp,2);assert.equal(game.enemy.shape,'miner')
const saves=state.kills,coins=state.coins;hit(0);assert.equal(game.enemyHP,1);assert.equal(state.kills,saves);assert.equal(state.coins,coins)
hit(2);assert.equal(game.enemyHP,1);wave();assert.equal(game.enemyHP,1);hit(0);assert.equal(state.kills,saves+1)
wave();assert.equal(game.enemy.hp,5);assert.equal(game.enemy.shape,'moss')
for(let i=0;i<4;i++){hit(0);wave();assert.equal(game.enemyHP,4-i)}
assert.equal(state.bosses,0);assert.equal(state.questStage,'locked')
hit(0);assert.equal(game.enemyHP,0);assert.equal(state.bosses,0);assert.equal(state.questStage,'locked')
wave();assert.equal(game.enemy.hp,10);assert.equal(game.enemy.shape,'crown');assert.equal(game.boss,10)
const beforeBoss=state.bosses;for(let i=0;i<9;i++){hit(0);wave();assert.equal(game.enemyHP,9-i);assert.equal(state.bosses,beforeBoss)}
hit(0);assert.equal(state.bosses,beforeBoss+1);assert.equal(state.questStage,'antenna');assert.equal(state.best,game.score)
for(let i=0;i<4&&game.enemy.shape!=='moon';i++){wave();if(game.enemy.shape!=='moon')while(game.enemyHP>0)hit(0)}
assert.equal(game.enemy.shape,'moon')
assert.equal(enemyTiers[1].variants.length,2);assert.equal(enemyTiers[2].variants.length,2)
const normalBest=state.best;state.runMode='classic';start();hit(0)
assert.equal(state.best,normalBest);assert.equal(state.classicBest,game.score);assert.equal(game.enemy.hp,1)
`,roster.context)
console.log('OK: score-gated enemy tiers, no skip, one damage, distinct variants, bosses and classic records')

const decoys=makeContext({sound:false})
vm.runInNewContext(runnableScript+`
function nextChoice(score,tier,slot,cooldown){
 game.score=score;game.enemyTier=tier;game.encounter=slot;game.safeSinceDecoy=cooldown;game.enemyHP=0;game.boss=0;wave()
}
start()
nextChoice(749,1,1,99);assert.equal(Boolean(game.enemy.decoy),false)
nextChoice(750,1,1,6);assert.equal(Boolean(game.enemy.decoy),false)
nextChoice(750,1,1,7);assert.equal(game.enemy.decoy,true)
assert.equal(game.safeSinceDecoy,0)
const hp=game.hp,kills=state.kills,coins=state.coins,xp=state.xp,normalBest=state.best
game.dist=-1.4;advance(.02)
assert.equal(Boolean(game.enemy.decoy),false);assert.equal(game.hp,hp);assert.equal(state.kills,kills)
nextChoice(750,1,1,7);slam();game.dist=2;impact()
assert.equal(game.hp,hp);assert.equal(mode,'play');assert.equal(Boolean(game.enemy.decoy),false);assert.equal(game.misses,0)
nextChoice(750,1,1,7);slam();game.dist=0;impact()
assert.equal(mode,'over');assert.equal(game.hp,0);assert.equal(game.decoyFault,true)
assert.equal(game.misses,0)
assert.equal(state.kills,kills);assert.equal(state.coins,coins);assert.equal(state.xp,xp);assert.equal(state.best,normalBest)
start();nextChoice(2200,3,0,99);assert.equal(game.enemy.hp,10);assert.equal(game.boss,10)
game.safeSinceDecoy=99;wave();assert.equal(game.enemy.hp,10);assert.equal(Boolean(game.enemy.decoy),false)
`,decoys.context)
console.log('OK: rare marked decoy, safe pass and miss, fatal aimed hit without rewards, no boss interruption')
const lifecycle=makeContext({sound:false})
vm.runInNewContext(runnableScript+`
let frames=new Map(),frameNumber=0,cancelCount=0,renderCount=0,resizeCount=0,audioCount=0,resumeCount=0,suspendCount=0
requestAnimationFrame=fn=>{frames.set(++frameNumber,fn);return frameNumber}
cancelAnimationFrame=id=>{frames.delete(id);cancelCount++}
render=()=>{renderCount++};resize=()=>{resizeCount++}
function nextFrame(ms){const [id,fn]=frames.entries().next().value;frames.delete(id);fn(ms)}
const pressKey=code=>windowListeners.keydown({code,repeat:false,preventDefault(){}})
window.AudioContext=function(){
 audioCount++;this.state='suspended';this.currentTime=0
 this.resume=()=>{resumeCount++;this.state='running';return Promise.resolve()}
 this.suspend=()=>{suspendCount++;this.state='suspended';return Promise.resolve()}
 this.createOscillator=()=>({frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){}})
 this.createGain=()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}})
}
scheduleFrame();scheduleFrame();assert.equal(frames.size,1);nextFrame(100)
assert.equal(renderCount,1);assert.equal(resizeCount,1)
pressKey('Space');assert.equal(mode,'play');assert.equal(audioCount,0)
pointerListeners.pointerdown({isPrimary:true,button:0,clientX:-1,clientY:-1,preventDefault(){}})
assert.equal(audioCount,0)
game.phase='fly';nextFrame(116);assert.ok(game.run>0);const beforeHide=game.run
document.hidden=true;documentListeners.visibilitychange();assert.equal(mode,'pause');assert.equal(framePending,null)
windowListeners.resize();pressKey('Space');assert.equal(mode,'pause');assert.equal(frames.size,0)
assert.equal(renderCount,2);assert.equal(resizeCount,1)
document.hidden=false;documentListeners.visibilitychange();windowListeners.pageshow()
assert.equal(frames.size,1);nextFrame(80116);assert.equal(resizeCount,2);assert.equal(game.run,beforeHide)
assert.equal(mode,'pause');assert.equal(resumeCount,0)
pressKey('Space');assert.equal(mode,'play');assert.equal(audioCount,0)
sound();assert.equal(audioCount,1);assert.equal(resumeCount,1)
sound();assert.equal(suspendCount,1);pressKey('Space');assert.equal(resumeCount,1)
sound();assert.equal(resumeCount,2)
windowListeners.pagehide();assert.equal(mode,'pause');assert.equal(frames.size,0);assert.equal(suspendCount,2);assert.equal(cancelCount,2)
windowListeners.pageshow();pressKey('KeyP');assert.equal(mode,'play');assert.equal(resumeCount,3)
nextFrame(170116);assert.equal(game.run,beforeHide)
`,lifecycle.context)
console.log('OK: background frame cancellation, zero resume delta, resize coalescing and gesture-gated audio')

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

const particleCompaction=makeContext({sound:false})
vm.runInNewContext(runnableScript+`
start()
const buffer=game.sparks
const expired={x:0,y:0,dx:1,dy:1,age:.56}
const a={x:1,y:2,dx:4,dy:6,age:0}, b={x:3,y:4,dx:8,dy:10,age:.5}
buffer.push(expired,a,b)
advance(.02)
assert.equal(game.sparks,buffer)
assert.equal(buffer.length,2);assert.equal(buffer[0],a);assert.equal(buffer[1],b)
assert.equal(a.x,1.08);assert.equal(a.y,2.12);assert.equal(a.dy,18.3);assert.equal(a.age,.02)
advance(.56)
assert.equal(game.sparks,buffer);assert.equal(buffer.length,0)
`,particleCompaction.context)
console.log('OK: impact particles keep reusable buffer, expiry, draw order and trajectory')

const pacingHud=makeContext({sound:false})
vm.runInNewContext(runnableScript+`
start();game.activeRun=15;game.score=175
assert.equal(unlockMeters(game)[0].value,.5);assert.equal(unlockMeters(game)[1].value,.5)
game.activeRun=90;game.enemyTier=3;assert.deepEqual(Array.from(unlockMeters(game),m=>m.value),[1,1])
assert.equal(dangerFlash(0,true),1);assert.equal(dangerFlash(.3125,true),1)
assert.ok(dangerFlash(0,false)>.9&&dangerFlash(.3125,false)<.25)
assert.equal(enemyDanger({enemy:{decoy:true}}),true);assert.equal(enemyDanger({enemy:{tier:3}}),false)
game.enemy={hp:2,tier:1};game.enemyHP=2;game.boss=0
let soundCalls=0;note=()=>{soundCalls++};state.sound=true
game.dist=0;impact(true);assert.equal(soundCalls,3);assert.equal(game.rewards.length,0)
soundCalls=0;game.dist=0;impact(true);assert.equal(soundCalls,5);assert.equal(game.rewards[0].cash,1)
soundCalls=0;state.sound=false;showCoinReward(game,2);assert.equal(soundCalls,0);assert.equal(game.rewards[1].cash,2)
`,pacingHud.context)
console.log('OK: time/score progression HUD, hazard classification and credited coin feedback')

const centeredWarning=makeContext({sound:false})
vm.runInNewContext(runnableScript+`
for(const [w,h] of [[320,640],[390,844],[844,390]]){
 L=12;R=w-12;T=20;B=h-16
 const d=dangerBannerLayout()
 assert.equal(d.x,w/2);assert.ok(Math.abs((d.y-T)/(B-T)-.42)<1e-9)
 assert.ok(d.x-153*d.scale>=L&&d.x+153*d.scale<=R)
 assert.ok(d.y-50*d.scale>T&&d.y+50*d.scale<B-45)
}
`,centeredWarning.context)
console.log('OK: centered danger banner in compact, standard and landscape safe areas')

const levelRewards=makeContext({recordVersion:'1.0.0',xpVersion:2,xp:149,skin:11,owned:[0,11],best:1337,classicBest:804,sound:false})
vm.runInNewContext(runnableScript+`
assert.equal(state.skin,0)
for(const [level,xp] of [[2,150],[10,5000],[25,15500],[50,33000]]){
 const id=levelHatStart+hatLevels.indexOf(level)
 gainXP(xp-1-state.xp);assert.equal(hasHat(id),false)
 gainXP(1);assert.equal(hasHat(id),true);assert.equal(state.coins,0)
 state.skin=id;save()
}
assert.deepEqual([0,1,4,5,10,45,50,500].map(scoreMultiplier),[1,1,1,2,3,10,11,101])
start();game.chain=49;game.dist=0;impact();assert.equal(game.score,275)
game.dist=2;impact();assert.equal(scoreMultiplier(game.chain),1)
`,levelRewards.context)
vm.runInNewContext(runnableScript+`
assert.equal(state.skin,11);assert.equal(state.best,1337);assert.equal(state.classicBest,804)
for(let i=8;i<=11;i++)assert.equal(hasHat(i),true)
`,makeContext(levelRewards.values.get('tipa-gribok-1')).context)
console.log('OK: XP hats, equipped reward reload, records and uncapped multiplier')

vm.runInNewContext(runnableScript+`
const comboFrame=(chain,fx)=>{
 state.visualEffects=fx
 let fire=0,shake=0,large=''
 ctx={translate(){shake++},beginPath(){},moveTo(){},quadraticCurveTo(){},lineTo(){},fill(){fire++}}
 glow=oval=place=back=()=>{}
 label=(text,x,y,size)=>{if(size>18)large=text}
 drawCombo({chain,run:1},180,93,1)
 return [fire,shake,large]
}
assert.deepEqual(comboFrame(44,true),[0,0,'×9'])
assert.deepEqual(comboFrame(45,true),[2,1,'×10'])
assert.deepEqual(comboFrame(50,true),[2,1,'×11'])
assert.deepEqual(comboFrame(45,false),[2,0,'×10'])
assert.deepEqual(comboFrame(0,true),[0,0,''])
`,makeContext().context)
console.log('OK: multiplier flames start at x10, reduced effects and reset')

const veteran=makeContext({xp:1500,xpVersion:2,skin:11,recordVersion:'1.0.0',best:7341,classicBest:2415,sound:false})
vm.runInNewContext(runnableScript+`
assert.equal(state.level,5);assert.equal(state.skin,11)
assert.equal(hatLevels.length,caps.length-levelHatStart)
for(const level of [10,25,50]){
 const index=levelHatStart+hatLevels.indexOf(level)
 gainXP(xpFloor(level)-state.xp-1)
 assert.equal(hasHat(index),true);assert.equal(buyHat(index),false)
 assert.equal(gainXP(1),true);assert.equal(state.level,level)
 assert.equal(hasHat(index),true);assert.equal(state.coins,0)
 state.skin=index
}
assert.equal(state.xp,33000)
gainXP(700*950+19);save()
assert.equal(state.level,1000);assert.equal(state.xp-xpFloor(1000),19)
start()
for(let n=1;n<=40;n++){
 assert.equal(game.encounter,n)
 const sample={...game,kills:n-1,run:(n-1)*.86}
 const speed=level=>openingVelocity({...sample,startLevel:level})
 assert.equal(speed(1),enemyVelocity(sample.kills,sample.run))
 assert.equal(speed(50),speed(1000))
 if(n<=30)assert.ok(speed(1)<speed(15)&&speed(15)<speed(50))
 else assert.equal(speed(1),speed(50))
 wave();assert.equal(game.encounter,n)
 game.enemyHP=0;game.boss=0;wave()
}
assert.equal(rewardRadius>=50,true)
state.visualEffects=false;state.tapHint='off';state.strikeIndicator=false
start();game.dist=0;impact();assert.equal(game.sparks.length,24)
assert.equal(game.rewards[0].cash,1);showCoinReward(game,2)
assert.equal(game.rewards.length,2)
assert.equal(game.rewards[1].side,-game.rewards[0].side)
advance(.87);assert.equal(game.rewards.length,0)
`,veteran.context)
vm.runInNewContext(runnableScript+`
assert.equal(state.level,1000);assert.equal(state.skin,11);assert.equal(state.best,7341);assert.equal(state.classicBest,2415)
`,makeContext(veteran.values.get('tipa-gribok-1')).context)
console.log('OK: XP level 1000, hats through 50, equal speed from enemy 31, particles without assists')
