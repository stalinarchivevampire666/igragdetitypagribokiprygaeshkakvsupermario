const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const url=pathToFileURL(path.resolve(process.argv[2])).href;
const version=process.argv[3]||'1.0.1';
const policyVersion=['1.0.1','1.0.2'].includes(version)?'1.0.0':version;
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu']});
try{
const ctx=await b.newContext({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const p=await ctx.newPage(),errs=[],requests=[];
p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
await p.addInitScript(()=>{
 let n=0,callbacks=new Map();window.qaNow=0;
 window.requestAnimationFrame=f=>{callbacks.set(++n,f);return n};
 window.cancelAnimationFrame=i=>callbacks.delete(i);
 window.qaFrame=(gap=16)=>{qaNow+=gap;const ids=[...callbacks.keys()];for(const id of ids){const f=callbacks.get(id);callbacks.delete(id);if(f)f(qaNow)}return callbacks.size;};
 window.qaVis=(hidden)=>{Object.defineProperty(document,'hidden',{value:hidden,configurable:true});Object.defineProperty(document,'visibilityState',{value:hidden?'hidden':'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'));};
 let seed=240601;Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 const NativeAudio=window.AudioContext;window.qaAudio={created:0,resumed:0,suspended:0};
 window.AudioContext=class extends NativeAudio {constructor(...a){super(...a);qaAudio.created++}resume(){qaAudio.resumed++;return super.resume()}suspend(){qaAudio.suspended++;return super.suspend()}};
});
await p.goto(url);await p.evaluate(()=>{qaFrame();localStorage.setItem('tipa-gribok-1',JSON.stringify({recordVersion:'0.6.0',best:522,classicBest:365,coins:91,xp:429,xpVersion:2,level:3,hits:22,kills:20,bosses:3,chain:11,owned:[0,2,6,7],skin:2,runMode:'classic',sound:false,tutorialDone:true,questStage:'done',finds:['quiet-yard','caught-wave','summer-2006','pager-x10'],claimed:['hits'],upgrades:{precision:1,purse:0},boosters:{shield:1,magnet:1,focus:0}}));});
await p.reload();
const before=await p.evaluate(()=>{qaFrame();return {version:state.recordVersion,records:[state.best,state.classicBest],preserved:[state.coins,state.xp,state.level,state.bosses,state.hits,state.kills,state.chain,state.owned,state.skin,state.runMode,state.sound,state.tutorialDone,state.questStage,state.finds,state.claimed,state.upgrades.precision,state.boosters.shield,state.boosters.magnet]};});
assert.equal(before.version,policyVersion);assert.deepEqual(before.records,[0,0]);assert.deepEqual(before.preserved,[91,429,3,3,22,20,11,[0,2,6,7],2,'classic',false,true,'done',['quiet-yard','caught-wave','summer-2006','pager-x10'],['hits'],1,1,1]);
await p.keyboard.press('Space');
assert.deepEqual(await p.evaluate(()=>[mode,game.phase,qaAudio.created,game.classic]),['play','fly',0,true]);
await p.evaluate(()=>{window.qaEvent=f=>window.addEventListener('keydown',f,{once:true});qaEvent(()=>sound())});
await p.keyboard.press('KeyM');await p.waitForFunction(()=>!state.sound||audio?.state==='running');
assert.deepEqual(await p.evaluate(()=>[state.sound,qaAudio.created]),[true,1]);
await p.evaluate(()=>qaEvent(()=>sound()));await p.keyboard.press('KeyM');
await p.waitForFunction(()=>audio?.state==='suspended');assert.equal(await p.evaluate(()=>state.sound),false);
await p.evaluate(()=>{
 window.qaCounters={strikes:0,misses:0,decoys:0,spawns:0,duplicateInputs:0,lastMiss:-999};
 window.qaSoakChunk=()=>{
 const before=game.run,dt=1/60,C=qaCounters;
 for(let i=0;i<6000&&game.run<600;i++){
  if(mode!=='play')throw Error('deterministic run ended at '+game.run+' hp '+game.hp);
  const encounter=game.encounter,hits=game.hits;
  if(game.phase==='fly'){
   const aim=game.velocity*.115;
   const skip=!game.enemy?.decoy&&game.hp>=2&&game.encounter>4&&game.encounter%20===4&&C.lastMiss!==game.encounter;
   if(!game.enemy?.decoy&&!skip&&game.dist<=aim){slam();const age=game.t;slam();if(game.t!==age||game.phase!=='drop')throw Error('duplicate input changed pending slam');C.strikes++;C.duplicateInputs++;}
  }
  const were=game.enemy?.decoy,oldHp=game.hp,oldPhase=game.phase;
  advance(dt);
  if(game.encounter<encounter||game.encounter-encounter>1||game.hits-hits>1)throw Error('duplicate tick action/spawn');
  if(game.encounter>encounter){C.spawns++;if(were){C.decoys++;if(game.hp!==oldHp||game.hits!==hits)throw Error('decoy pass changed HP/score');}}
  if(oldPhase!=='hit'&&game.hp<oldHp){C.misses++;C.lastMiss=encounter;if(game.manualImpact)throw Error('planned no-input miss became manual impact');}
  if(!Number.isFinite(game.dist)||game.hp<0||game.hp>3)throw Error('bad movement or life state');
  if(i%60===0)render();
 }
 return {now:game.run,delta:game.run-before,score:game.score,hits:game.hits,hp:game.hp,location:locationForTime(game.activeRun),normal:state.best,classic:state.classicBest,...qaCounters};
 };
});
const checkpoints=[];
for(const [w,h] of [[390,844],[844,390],[320,640],[430,932],[360,800],[390,844],[844,390]]){
 await p.setViewportSize({width:w,height:h});await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[w,h]);
 await p.evaluate(()=>{dispatchEvent(new Event('resize'));qaFrame();});
 assert.deepEqual(await p.evaluate(()=>[W,H]),[w,h]);
 if(checkpoints.length===2){
  const t=await p.evaluate(()=>game.run);await p.evaluate(()=>{qaVis(true);qaFrame(30_000)});await p.keyboard.press('Space');
  assert.deepEqual(await p.evaluate(()=>[mode,game.run]),['pause',t]);
  await p.evaluate(()=>{qaVis(false);qaFrame(30_000)});assert.deepEqual(await p.evaluate(()=>[mode,game.run]),['pause',t]);
  await p.keyboard.press('Space');assert.equal(await p.evaluate(()=>mode),'play');
 }
 const row=await p.evaluate(()=>qaSoakChunk());checkpoints.push(row);if(row.now>=600)break;
}
const end=checkpoints.at(-1);assert.ok(end.now>=600&&end.now<600.1);assert.ok(end.strikes>500&&end.misses>0&&end.decoys>0&&end.spawns>100);assert.ok(end.duplicateInputs===end.strikes&&end.classic===end.score&&end.normal===0);
assert.deepEqual(errs,[]);assert.deepEqual(requests,[]);
await p.reload();const after=await p.evaluate(()=>{qaFrame();return [state.classicBest,state.best,state.sound,state.questStage,state.owned]});assert.deepEqual(after,[end.classic,0,false,'done',[0,2,6,7]]);
console.log('PASS migration, rotation, controls, 600s simulated actual ticks, hidden/audio lifecycle',JSON.stringify({checkpoints,after}));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
