const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const input=process.argv[2],capture=process.argv[3];
if(!input){console.error('Usage: node shop-tools-browser.cjs <unpacked index.html> [capture-directory]');process.exit(2)}
if(capture)fs.mkdirSync(capture,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu']});try{
const c=await b.newContext({offline:true,hasTouch:true,isMobile:true,viewport:{width:390,height:844}}),p=await c.newPage(),errs=[],urls=[];
p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))urls.push(r.url())});
await p.addInitScript(()=>{const q=[];window.requestAnimationFrame=cb=>q.push(cb);window.qaFrame=t=>{for(const f of q.splice(0))f(t)};});
await p.goto(pathToFileURL(path.resolve(input)).href);
const hats=await p.evaluate(()=>{qaFrame(16);return [caps.map(x=>x[0]),summerHatSkin,waveHatSkin,collectionEntries.map(x=>x.id)]});
assert.deepEqual(hats,[['Мухомор','Черника','Лайм','Жвачка','Затмение','Самородок','Лето 2006','Пойманная волна','Светлячок','Громобой','Полярное сияние','Лесной король'],6,7,['quiet-yard','pager-x10','summer-2006','caught-wave']]);
const buy=await p.evaluate(()=>{state.coins=60;state.bosses=3;state.questStage='done';save();window.ids=['dew','beacon','clock','fork','compass'];const ok=ids.map(id=>buyBooster(id));return [ok,state.coins,ids.map(x=>state.boosters[x])]});
assert.deepEqual(buy,[[true,true,true,true,true],13,[1,1,1,1,1]]);
await p.reload();const init=await p.evaluate(()=>{qaFrame(16);window.ids=['dew','beacon','clock','fork','compass'];return [ids.map(x=>state.boosters[x]),state.coins,state.owned.slice().sort((a,b)=>a-b),state.finds.slice().sort()]});assert.deepEqual(init,[[1,1,1,1,1],13,[0,6,7],['caught-wave','quiet-yard','summer-2006']]);
await p.evaluate(()=>{mode='shop';shopTab='boosters';shopIndex=boosterCatalog.findIndex(x=>x.id==='compass');render()});
if(capture)await p.locator('#game').screenshot({path:path.join(capture,'shop-compass.png')});
const modes=await p.evaluate(()=>{state.sound=false;state.runMode='classic';start();const classic=[activeEffects(game),ids.map(x=>state.boosters[x])];state.runMode='normal';start();game.score=700;game.activeRun=10;render();return [classic,ids.map(x=>state.boosters[x]),activeEffects(game),clockInfo(game),compassInfo(game)?.seconds]});
assert.deepEqual(modes,[[[],[1,1,1,1,1]],[0,0,0,0,0],[['dew','1'],['beacon','20с'],['clock','25с'],['fork','без зв.'],['compass','35с']],72,20]);
if(capture)await p.locator('#game').screenshot({path:path.join(capture,'effect-chips.png')});
const effects=await p.evaluate(()=>{game.hp=2;game.dist=.8;impact();const partial=[game.hp,game.dew];game.dist=0;game.boss=0;impact();const full=[game.hp,game.dew];game.run=20;const beacon=activeEffects(game).some(x=>x[0]==='beacon');game.run=25;const clock=clockInfo(game);game.run=35;const compass=compassInfo(game);return [partial,full,beacon,clock,compass]});assert.deepEqual(effects,[[2,true],[3,false],false,null,null]);
await p.evaluate(()=>{state.sound=true;mode='menu';render()});await p.keyboard.press('Space');
const fork=await p.evaluate(async()=>{await audio.resume();game.forkCues=5;game.forkUntil=30;game.run=1;game.dist=game.velocity*.18;const prev=game.velocity*.3;game.enemy={decoy:true};const decoy=playForkCue(game,prev);game.enemy={decoy:false};state.sound=false;const muted=playForkCue(game,prev);state.sound=true;const real=playForkCue(game,prev);const repeat=playForkCue(game,prev);game.forkSent=false;game.run=30;const expired=playForkCue(game,prev);return {decoy,muted,real,repeat,expired,left:game.forkCues}});
assert.deepEqual(fork,{decoy:false,muted:false,real:true,repeat:false,expired:false,left:4});assert.deepEqual(errs,[]);assert.deepEqual(urls,[]);console.log('PASS',JSON.stringify({hats,buy,init,modes,effects,fork}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
