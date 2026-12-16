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
const {context} = makeContext({best:0,coins:0,skin:1,owned:[0,1],sound:false,hits:0,bosses:0,chain:0,claimed:[]})
vm.runInNewContext(runnableScript + `
assert.equal(state.level,1)
assert.equal(state.xp,0)
assert.deepEqual(Array.from(state.owned),[0,1])
function tick(n){for(let i=0;i<n;i++)advance(1/60)}
start()
tick(220)
assert.equal(game.hp,3)
assert.equal(game.dist,0)
slam()
tick(21)
assert.equal(game.score,25)
assert.equal(game.coins,2)
assert.equal(game.chain,1)
for(let i=1;i<12;i++){
  game.t=game.sec-1/60
  tick(1)
  slam()
  tick(21)
  assert.equal(game.hits,i+1)
  if(i===8)assert.equal(game.boss,3)
}
assert.equal(state.bosses,1)
assert.equal(game.hp,3)
assert.equal(game.chain,12)
assert.equal(game.score,2625)
assert.equal(game.coins,30)
assert.equal(game.xp,100)
assert.equal(state.xp,100)
assert.equal(state.level,2)
assert.equal(JSON.parse(localStorage.getItem('tipa-gribok-1')).xp,100)
tick(12)
slam()
tick(10)
assert.equal(game.hp,2)
assert.equal(game.chain,0)
assert.equal(state.xp,100)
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
assert.equal(gainXP(1000),true)
assert.equal(state.level,5)
assert.equal(state.xp,560)
assert.equal(gainXP(1),false)
assert.equal(state.xp,560)
console.log('OK: tutorial, hits, boss, combo, XP levels, miss, game over, restart, pause and best score')
`, context)

const corrupted = makeContext({
 best:'not-a-number',coins:null,skin:99,owned:null,sound:'false',
 hits:{},bosses:'3',chain:-1,claimed:null,xp:'80'
})
vm.runInNewContext(runnableScript + `
assert.equal(state.skin,0)
assert.deepEqual(Array.from(state.owned),[0])
assert.deepEqual(Array.from(state.claimed),[])
assert.equal(state.sound,true)
assert.equal(state.xp,0)
for(const key of ['best','coins','hits','bosses','chain'])assert.equal(state[key],0)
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
assert.equal(state.bosses,1)
assert.equal(state.chain,8)
assert.equal(state.xp,80)
assert.equal(state.level,2)
assert.equal(state.sound,false)
assert.deepEqual(Array.from(state.claimed),['hits','chain','bosses'])
assert.deepEqual(JSON.parse(localStorage.getItem(saveKey)).claimed,['hits','chain','bosses'])
`, migrated.context)

const unreadable = makeContext('{invalid json')
vm.runInNewContext(runnableScript + `
assert.equal(state.skin,0)
assert.deepEqual(Array.from(state.owned),[0])
assert.deepEqual(JSON.parse(localStorage.getItem(saveKey)).owned,[0])
`, unreadable.context)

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

const gameRoot = __dirname + '/../Game/'
const index = fs.readFileSync(gameRoot + 'index.html', 'utf8')
const manifest = JSON.parse(fs.readFileSync(gameRoot + 'manifest.webmanifest', 'utf8'))
const serviceWorker = fs.readFileSync(gameRoot + 'service-worker.js', 'utf8')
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
