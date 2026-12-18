'use strict'
const TI=window.T||((key,fallback)=>fallback||key)
const canvas=document.querySelector('#game'), sky=document.createElement('canvas'), screenCtx=canvas.getContext('2d',{alpha:false})
const tasks=[
 {id:'hits',stat:'hits',goal:15,text:TI('taskHits'),coins:6,xp:10},
 {id:'chain',stat:'chain',goal:8,text:TI('taskChain'),coins:10,xp:15},
 {id:'bosses',stat:'bosses',goal:3,text:TI('taskBosses'),coins:18,xp:20}
]
const skills=[['none',TI('skillNone'),TI('skillNoneDesc')],['mycelium',TI('skillMycelium'),TI('skillMyceliumDesc')],['collector',TI('skillCollector'),TI('skillCollectorDesc')],['trail',TI('skillTrail'),TI('skillTrailDesc')]]
const questStages=['locked','antenna','boss','repair','done']
const collectionEntries=[
 {id:'quiet-yard',name:'Тихий двор',hint:'Первый ремонт телевизора',description:'Сонная черепаха в огромных наушниках делает стойку на одной лапе и прячется в панцирь при звуке будильника.'},
 {id:'pager-x10',name:'Пейджер',hint:'10 попаданий подряд',description:'Сигнал пойман. Черепаха уже спит.'},
 {id:'summer-2006',name:'Лето 2006',hint:'Победи босса 3 раза',description:'Переливающаяся шляпка с оригинальной графикой компакт-диска.'},
 {id:'caught-wave',name:'Пойманная волна',hint:'Починить телевизор',description:'Шляпка за завершение квеста «Пропавший сигнал».'}
]
const upgradeCatalog=[
 {id:'precision',name:TI('upgradePrecision'),description:TI('upgradePrecisionDesc'),max:3,prices:[90,180,360]},
 {id:'purse',name:TI('upgradePurse'),description:TI('upgradePurseDesc'),max:3,prices:[120,240,480]}
]
const boosterCatalog=[
 {id:'shield',name:TI('boosterShield'),description:TI('boosterShieldDesc'),price:75},
 {id:'magnet',name:TI('boosterMagnet'),description:TI('boosterMagnetDesc'),price:14},
 {id:'focus',name:TI('boosterFocus'),description:TI('boosterFocusDesc'),price:90},
 {id:'dew',name:TI('boosterDew'),description:TI('boosterDewDesc'),price:18},
 {id:'beacon',name:TI('boosterBeacon'),description:TI('boosterBeaconDesc'),price:9},
 {id:'clock',name:TI('boosterClock'),description:TI('boosterClockDesc'),price:5},
 {id:'fork',name:TI('boosterFork'),description:TI('boosterForkDesc'),price:8},
 {id:'compass',name:TI('boosterCompass'),description:TI('boosterCompassDesc'),price:7}
]
// Keep this 0.2 task order to migrate previously saved numeric claim indexes.
const legacyTaskIds=['hits','chain','bosses'], taskIds=new Set(tasks.map(task=>task.id))
const RELEASE_VERSION='1.0.2'
const SCORE_VERSION='1.0.0'
const saveKey='tipa-gribok-1', legacyXPForLevel=[0,80,200,360,560], xpForLevel=[0,150,400,850,1500],
 state={best:0,classicBest:0,recordVersion:'',runMode:'normal',skill:'none',language:window.GribI18n?.getLanguage?.()||'en',coins:0,skin:0,owned:[0],sound:true,tapHint:'first',strikeIndicator:true,musicVolume:100,sfxVolume:100,visualEffects:true,hits:0,kills:0,bosses:0,chain:0,claimed:[],xp:0,xpVersion:1,legacyHatCount:null,level:1,tutorialDone:false,questStage:'locked',finds:[],upgrades:{precision:0,purse:0},boosters:{shield:0,magnet:0,focus:0}}
try{
 const saved=JSON.parse(localStorage.getItem(saveKey))
 if(saved&&typeof saved==='object'&&!Array.isArray(saved)){
  const hasKillCount=Object.prototype.hasOwnProperty.call(saved,'kills')
  for(const key of Object.keys(state)){
   if(Object.prototype.hasOwnProperty.call(saved,key))state[key]=saved[key]
  }
  if(!hasKillCount)state.kills=state.hits
 }
}catch{}
if(typeof state.language==='string'&&window.GribI18n?.locales?.some(([id])=>id===state.language)){
 window.GribI18n.setLanguage(state.language)
}
let languageQuery='',languageScroll=0
for(const key of ['best','classicBest','coins','hits','kills','bosses','chain']){
 if(!Number.isSafeInteger(state[key])||state[key]<0)state[key]=0
}
state.skin=Number.isSafeInteger(state.skin)&&state.skin>=0&&state.skin<caps.length?state.skin:0
state.owned=Array.isArray(state.owned)
 ?[...new Set(state.owned.filter(skin=>Number.isSafeInteger(skin)&&skin>=0&&skin<caps.length&&!isCollectibleHat(skin)))]
 :[]
if(!state.owned.includes(0))state.owned.unshift(0)
state.questStage=questStages.includes(state.questStage)?state.questStage:'locked'
state.finds=Array.isArray(state.finds)
 ?[...new Set(state.finds.filter(id=>collectionEntries.some(entry=>entry.id===id)))]
 :[]
if(state.questStage==='locked'&&state.bosses>0)state.questStage='antenna'
if(state.bosses>=3){
 if(!state.owned.includes(summerHatSkin))state.owned.push(summerHatSkin)
 if(!state.finds.includes('summer-2006'))state.finds.push('summer-2006')
}
if(state.questStage==='done'){
 if(!state.owned.includes(waveHatSkin))state.owned.push(waveHatSkin)
 if(!state.finds.includes('quiet-yard'))state.finds.push('quiet-yard')
 if(!state.finds.includes('caught-wave'))state.finds.push('caught-wave')
}
state.sound=typeof state.sound==='boolean'?state.sound:true
state.strikeIndicator=state.strikeIndicator!==false
const tapHintChoices=[['first',TI('bottomHint')],['off',TI('hideHint')]]
if(!tapHintChoices.some(([id])=>id===state.tapHint))state.tapHint='first'
for(const key of ['musicVolume','sfxVolume'])state[key]=Number.isFinite(state[key])?Math.round(clamp(state[key],0,100)):100
state.visualEffects=typeof state.visualEffects==='boolean'?state.visualEffects:true
state.claimed=Array.isArray(state.claimed)
 ?[...new Set(state.claimed.map(id=>Number.isSafeInteger(id)?legacyTaskIds[id]:id).filter(id=>taskIds.has(id)))]
 :[]
state.xp=Number.isSafeInteger(state.xp)?Math.max(0,state.xp):0
const storedUpgrades=state.upgrades&&typeof state.upgrades==='object'&&!Array.isArray(state.upgrades)?state.upgrades:{}
state.upgrades={}
for(const item of upgradeCatalog){
 const level=storedUpgrades[item.id]
 state.upgrades[item.id]=Number.isSafeInteger(level)?Math.max(0,Math.min(item.max,level)):0
}
const storedBoosters=state.boosters&&typeof state.boosters==='object'&&!Array.isArray(state.boosters)?state.boosters:{}
state.boosters={}
for(const item of boosterCatalog){
 const count=storedBoosters[item.id]
 state.boosters[item.id]=Number.isSafeInteger(count)?Math.max(0,Math.min(99,count)):0
}
state.xpVersion=Number.isSafeInteger(state.xpVersion)&&state.xpVersion>0?state.xpVersion:1
const xpPerLevel=700
function xpFloor(level){
 return level<=5?xpForLevel[level-1]:xpForLevel[4]+(level-5)*xpPerLevel
}
function levelForXP(xp,thresholds=xpForLevel){
 if(thresholds===xpForLevel&&xp>=xpFloor(5))return 5+Math.floor((xp-xpFloor(5))/xpPerLevel)
 let level=1
 while(level<thresholds.length&&xp>=thresholds[level])level++
 return level
}
if(state.xpVersion<2){
 const oldLevel=levelForXP(state.xp,legacyXPForLevel)
 if(oldLevel===legacyXPForLevel.length)state.xp=xpForLevel[xpForLevel.length-1]
 else{
  const oldFloor=legacyXPForLevel[oldLevel-1],oldCeiling=legacyXPForLevel[oldLevel]
  const newFloor=xpForLevel[oldLevel-1],newCeiling=xpForLevel[oldLevel]
  state.xp=Math.round(newFloor+(state.xp-oldFloor)/(oldCeiling-oldFloor)*(newCeiling-newFloor))
 }
 state.xpVersion=2
}
state.level=levelForXP(state.xp)
// 1.0.0 previously awarded these four hats at levels 2–5. Migrate once.
if(state.legacyHatCount===null)state.legacyHatCount=state.recordVersion===SCORE_VERSION?Math.min(state.level-1,4):0
if(!Number.isInteger(state.legacyHatCount)||state.legacyHatCount<0||state.legacyHatCount>4)state.legacyHatCount=0
function hasHat(i){
 return hatLevel(i)?state.level>=hatLevel(i)||i-levelHatStart<state.legacyHatCount:state.owned.includes(i)
}
if(!hasHat(state.skin))state.skin=0
state.tutorialDone=state.tutorialDone===true||state.hits>0||state.best>0||state.kills>0
// Records are per release, not per launch. Keep the existing save namespace.
if(state.recordVersion!==SCORE_VERSION){state.best=0;state.classicBest=0;state.recordVersion=SCORE_VERSION}
state.runMode=state.runMode==='classic'?'classic':'normal'
if(!skills.some(s=>s[0]===state.skill)||!state.bosses)state.skill='none'
const save=()=>{try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{}}
function discover(id){
 if(!collectionEntries.some(entry=>entry.id===id)||state.finds.includes(id))return false
 state.finds.push(id)
 return true
}
function showFind(id,automatic=false){
 if(!state.finds.includes(id))return false
 replayId=id;replayAutoClose=automatic;replayTimer=automatic?1:0;mode='replay'
 return true
}
function finishReplay(){replayAutoClose=false;replayTimer=0;mode='collection'}
function updateReplay(dt){
 if(mode!=='replay'||!replayAutoClose)return
 replayTimer=Math.max(0,replayTimer-dt)
 if(replayTimer===0)finishReplay()
}
function repairQuest(){
 if(mode!=='quest'||state.questStage!=='repair')return false
 state.questStage='done'
 if(!state.owned.includes(waveHatSkin))state.owned.push(waveHatSkin)
 const firstRepair=discover('quiet-yard')
 discover('caught-wave')
 save()
 if(firstRepair)showFind('quiet-yard',true)
 else mode='collection'
 return true
}
save()
function gainXP(amount){
 const previous=state.level,gained=amount
 state.xp+=gained
 state.level=levelForXP(state.xp)
 if(game)game.xp+=gained
 return state.level>previous
}
const native=(cmd,data='')=>window.webkit?.messageHandlers?.game?.postMessage({cmd,data})
let W,H,U,T,B,L,R,D,land,now=0,last=null,framePending=null,needsResize=true,pageActive=true,mode='menu',zones=[],viewSkin=state.skin,shopTab='hats',shopIndex=0,replayId='',replayAutoClose=false,replayTimer=0,game=null,audio,beat=0,nextBeat=0
function classic(){return game?.classic===true}
function recordKey(){return classic()?'classicBest':'best'}
function perfectRadius(){return .36+(classic()?0:state.upgrades.precision*.025+(game?.focus?.08:0))}
function buyUpgrade(id){
 const item=upgradeCatalog.find(item=>item.id===id)
 if(!item)return false
 const level=state.upgrades[id],price=item.prices[level]
 if(price===undefined||state.coins<price)return false
 state.coins-=price;state.upgrades[id]++;save()
 return true
}
function buyBooster(id){
 const item=boosterCatalog.find(item=>item.id===id)
 if(!item||state.coins<item.price||state.boosters[id]>=99)return false
 state.coins-=item.price;state.boosters[id]++;save()
 return true
}
function buyHat(index){
 if(!Number.isSafeInteger(index)||index<0||index>=caps.length||isCollectibleHat(index)||state.owned.includes(index))return false
 const item=caps[index]
 if(!item||state.coins<item[1])return false
 state.coins-=item[1];state.owned.push(index);save()
 return true
}
function claimTask(id){
 const task=tasks.find(task=>task.id===id)
 if(!task||state.claimed.includes(id)||state[task.stat]<task.goal)return false
 state.claimed.push(id);state.coins+=task.coins;gainXP(task.xp);save();note(1046)
 return true
}
let scenery=-1
function cacheScenery(zone){
 if(scenery===zone)return
 ctx=sky.getContext('2d');ctx.setTransform(D,0,0,D,0,0);ctx.lineJoin='round';ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle'
 try{drawRunLocation(zone,W,H);scenery=zone}finally{ctx=screenCtx}
}
function shownScenery(){return game&&['play','pause','over'].includes(mode)?locationForTime(game.activeRun):0}
function resize(){
 let safe=getComputedStyle(document.querySelector('#safe'))
 W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,2.4,Math.sqrt(4200000/W/H))
 T=parseFloat(safe.paddingTop)||0; B=H-(parseFloat(safe.paddingBottom)||0)
 L=parseFloat(safe.paddingLeft)||0;R=W-(parseFloat(safe.paddingRight)||0)
 land=(R-L)/(B-T)>1.05
 U=land?Math.min((B-T)/565,(R-L)/870):Math.min((R-L)/395,(B-T)/725)
 canvas.width=sky.width=Math.ceil(W*D);canvas.height=sky.height=Math.ceil(H*D)
 scenery=-1;cacheScenery(shownScenery());init()
 function init(){ctx.setTransform(D,0,0,D,0,0);ctx.lineJoin='round';ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle'}
}
function unlock(){
 if(!state.sound||!screenActive())return
 try{if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)()
 if(audio.state!=='running')audio.resume().catch(()=>{})}catch{}
}
function suspendSound(){
 try{if(audio&&audio.state!=='closed'&&audio.state!=='suspended')audio.suspend().catch(()=>{})}catch{}
}
function channelVolume(channel){return state.sound?(channel==='music'?state.musicVolume:state.sfxVolume)/100:0}
function note(freq,dur=.1,type='sine',v=.08,wait=0,end=freq,channel='sfx'){
 const volume=channelVolume(channel)
 if(!audio||!volume||!screenActive()||audio.state!=='running')return
 v=Math.max(.0001,v*volume)
 let time=audio.currentTime+wait,o=audio.createOscillator(),g=audio.createGain()
 o.type=type;o.frequency.setValueAtTime(freq,time);o.frequency.exponentialRampToValueAtTime(end,time+dur)
 g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(v,time+.008);g.gain.exponentialRampToValueAtTime(.0001,time+dur)
 o.connect(g);g.connect(audio.destination);o.start(time);o.stop(time+dur+.02)
}
function music(){
 if(!audio||!channelVolume('music')||!screenActive()||audio.state!=='running'||audio.currentTime<nextBeat)return
 let i=beat++%32;nextBeat=audio.currentTime+.148
 let root=[196,146.83,164.81,130.81][Math.floor(i/8)]
 if(i%4===0)note(135,.2,'sine',.065,0,46,'music')
 if([0,3,5].includes(i%8))note(root/2,.27,'triangle',.057,0,root/2,'music')
 if(i%2===0){const melody=root*[2,3,4,3,2,4,3,4][i/2%8];note(melody,.12,'sine',.016,0,melody,'music')}
}
function label(txt,x,y,size,c=white,edge=0,b=ink,max=5000){
 ctx.font='700 '+size+'px Game, Arial, sans-serif'
 ctx.strokeStyle=b;ctx.lineWidth=edge;ctx.fillStyle=c
 if(edge)ctx.strokeText(String(txt),x,y,max)
 ctx.fillText(String(txt),x,y,max)
 ctx.lineWidth=size*.031;ctx.strokeStyle=c;ctx.strokeText(String(txt),x,y,max)
}
function area(x,y,w,h,act){zones.push({x,y,w:Math.max(w,44),h:Math.max(h,44),act})}
function button(x,y,w,text,act,prime=true,s=U,play=false){
 place(x,y,s);let h=prime?64:50
 box(-w/2,-h/2+7,w,h,h*.42,prime?'#c5571c':'#06424e',5)
 box(-w/2,-h/2,w,h,h*.42,prime?grad(-32,30,'#fffa70','#ffda1d','#ffa619'):grad(-25,25,'#24bbae','#087581'),4)
 box(-w/2+4,-h/2+4,w-8,h-8,h*.36,null,2,prime?'#fff67d':'#65dbcd')
 line(-w/2+22,-h/2+8,-w/2+48,-h/2+8,'#ffffffaa',4)
 if(play){place(-w*.27,0);paint('M-9 -12Q-9 -17 -4 -14L13 -3Q18 0 13 4L-4 14Q-9 17 -9 12Z',ink);back()}
 label(text,play?17:0,2,prime?32:21,prime?ink:white,prime?1.45:0,ink,w-(play?95:30))
 back();area(x,y,w*s,(h+8)*s,act)
}
function scoreMultiplier(chain){return 1+Math.floor(chain/5)}
function accuracyPercent(run){
 const attempts=run.hits+run.misses
 return attempts?Math.round(run.hits*100/attempts)+'%':'—'
}
const MOB_TIME_SCALE=2.5, FAST_PACE_AT=180/MOB_TIME_SCALE
function clockInfo(g){
 return g.clockUntil>g.run&&g.run<FAST_PACE_AT?Math.ceil(FAST_PACE_AT-g.run):null
}
function compassInfo(g){
 if(!(g.compassUntil>g.run))return null
 const next=runLocations[locationForTime(g.activeRun)+1]
 return next?{name:next.name,seconds:Math.ceil(next.at-g.activeRun)}:null
}
function playForkCue(g,previousDist){
 if(g.classic||g.enemy?.decoy||g.forkSent||g.forkCues<=0||!(g.forkUntil>g.run)||!channelVolume('sfx')||!screenActive()||audio?.state!=='running')return false
 const threshold=g.velocity*.245
 if(!(previousDist>threshold&&g.dist<=threshold&&g.dist>=g.velocity*.065))return false
 g.forkSent=true;g.forkCues--;note(740,.08,'triangle',.12)
 return true
}
function activeEffects(g){
 if(!g||g.classic)return []
 const rows=[]
 if(g.shield)rows.push(['shield','1'])
 if(g.magnetKills>0)rows.push(['magnet',String(g.magnetKills)])
 if(g.focus)rows.push(['focus','забег'])
 if(g.dew)rows.push(['dew','1'])
 if(g.beaconUntil>g.run)rows.push(['beacon',Math.ceil(g.beaconUntil-g.run)+'с'])
 const clock=clockInfo(g),compass=compassInfo(g)
 if(clock!==null)rows.push(['clock',Math.ceil(g.clockUntil-g.run)+'с'])
 if(g.forkCues>0&&g.forkUntil>g.run)rows.push(['fork',channelVolume('sfx')?g.forkCues+'·'+Math.ceil(g.forkUntil-g.run)+'с':'без зв.'])
 if(compass)rows.push(['compass',Math.ceil(g.compassUntil-g.run)+'с'])
 if(g.skill==='mycelium'&&!g.myceliumUsed)rows.push(['mycelium','1'])
 if(g.skill==='collector')rows.push(['collector',(g.preciseStreak||0)+'/3'])
 if(g.skill==='trail')rows.push(['trail','∞'])
 return rows
}
function drawEffects(g,cx,cy,q){
 const effects=activeEffects(g)
 effects.forEach(([id,count],i)=>{
  const clock=id==='clock',compass=id==='compass'
  const value=clock?clockInfo(g)+'с':compass?compassInfo(g).seconds+'с':count
  place(cx,cy+i*30*q,q)
  box(-34,-13,68,26,11,'#10233bea',1.5,'#82c9bd')
  place(-19,0,.61);icon(id);back()
  label(value,11,1,14,white,2,ink,39)
  back()
 })
}
function icon(name){
 if(name==='globe'){
  oval(0,0,21,21,'#65c4bb',2.2,'#efffb5')
  oval(0,0,21,21,null,1.8,'#0a5662')
  line(-21,0,21,0,'#efffb5',2);oval(0,0,9,21,null,2,'#efffb5')
  line(-16,-9,16,-9,'#efffb5',1.5);line(-16,9,16,9,'#efffb5',1.5)
 }else if(name==='settings'){
  for(let i=0;i<8;i++){const a=i*PI/4;line(9*cos(a),9*sin(a),15*cos(a),15*sin(a),'#d8fbef',4)}
  oval(0,0,10,10,null,4,'#d8fbef');oval(0,0,4,4,'#f6d982')
 }else if(name==='sound'){
  paint('M-15 -6L-8 -6L1 -14L1 14L-8 6L-15 6Z',white,2)
  paint(state.sound?'M6 -6Q12 0 6 6M11 -11Q21 0 11 11':'M6 -6L16 6M6 6L16 -6',null,3.3,white)
 }else if(name==='shield'||name==='mycelium'){
  paint('M-13 -11L0 -15L13 -11V0Q11 10 0 16Q-11 10 -13 0Z',name==='shield'?'#76c9ff':'#dfb2ff',2.2)
  paint(name==='shield'?'M-6 1L-1 6L7 -4':'M-7 5L0 -7L7 5M0 -7V8',null,2.8,'#373160')
 }else if(name==='magnet'){
  paint('M-11 -11V3Q-11 13 0 13Q11 13 11 3V-11',null,7,'#fa7d73')
  line(-11,-11,-11,-4,white,7);line(11,-11,11,-4,white,7)
 }else if(name==='focus'||name==='precision'){
  oval(0,0,13,13,null,3,'#fff389');oval(0,0,6,6,null,2,'#faae64')
  line(-16,0,-10,0,white,2);line(10,0,16,0,white,2);line(0,-16,0,-10,white,2);line(0,10,0,16,white,2)
 }else if(name==='dew'){
  paint('M0 -15C-9 -4 -13 1 -11 7Q-6 18 5 14Q15 10 11 1Z','#57e5d5',2.4)
  line(-5,5,5,5,white,2.5);line(0,0,0,10,white,2.5)
 }else if(name==='beacon'){
  box(-10,-8,20,20,4,'#ffb456',2.4);box(-6,-12,12,4,2,'#efdb8b',2)
  star(0,2,8,'#fffbd0');line(-16,0,-13,0,white,2);line(13,0,16,0,white,2)
 }else if(name==='clock'){
  paint('M-10 -13H10Q10 -6 3 0Q10 6 10 13H-10Q-10 6 -3 0Q-10 -6 -10 -13Z','#83e6e9',2.4)
  paint('M-6 -8H6L0 -2Z M-6 9L0 3L6 9Z','#fff2a9')
 }else if(name==='fork'){
  paint('M-8 -14V-4Q-8 5 0 5Q8 5 8 -4V-14M0 5V14',null,4,'#dcabff')
  line(11,-9,16,-12,white,2);line(12,-4,17,-4,white,2)
 }else if(name==='compass'){
  oval(0,0,13,13,'#497b8c',2.4);oval(0,0,10,10,null,1.2,'#b8f5ed')
  paint('M7 -9L2 3L-7 9L-2 -3Z','#ffbd65',1.2);oval(0,0,2,2,white)
 }else if(name==='trail'){
  for(const [x,y,r] of [[-9,7,4],[0,-1,5],[9,-8,4]])oval(x,y,r,r,'#e7d8ff',1)
 }else if(name==='collector'||name==='purse'){
  paint('M-11 11Q-14 3 -8 -3L-4 -6L-8 -12H8L4 -6L8 -3Q14 3 11 11Q0 16 -11 11Z','#dfa04f',2.4)
  star(0,5,7,'#fff282')
 }else if(name==='pause'){
  box(-10,-12,7,24,2,white);box(3,-12,7,24,2,white)
 }else if(name==='cup'){
  paint('M-10 -10L-17 -10Q-17 1 -7 2M10 -10L17 -10Q17 1 7 2',null,3,gold)
  paint('M-11 -14H11Q11 4 2 6V11H9V15H-9V11H-2V6Q-11 3 -11 -14',gold)
  star(0,-6,6,'#f58719',0,0,ink,5,.54)
 }else if(name==='skin'){
  box(-10,-6,20,19,7,white,2.5)
  paint('M-17 1Q-14 -17 0 -16Q15 -16 17 1Q16 6 0 3Q-17 6 -17 1','#ff3936',2.4)
  oval(-5,-9,4,3,white);oval(8,-4,3,3,white);line(-4,7,-4,9,ink,2.5);line(4,7,4,9,ink,2.5)
 }else if(name==='tasks'){
  box(-12,-13,24,29,4,'#ffdc83',2.4);box(-7,-16,14,7,2,'#ff7b32',2)
  paint('M-7 2L-2 7L7 -3',null,4,'#056357')
 }else if(name==='quest'){
  line(-1,13,-1,-11,white,3);line(-1,-10,-11,-4,white,3);line(-1,-10,11,-4,white,3)
  oval(-1,-12,4,4,gold);oval(-11,-4,3,3,'#ffdc83');oval(11,-4,3,3,'#ffdc83')
 }else if(name==='collection'){
  star(-9,0,9,gold,0,1.5,ink,4,.45);star(8,-5,9,white,.2,1.5,ink,4,.45);star(5,9,7,'#86f5dc',0,1,ink,4,.45)
 }else label(name,0,2,31,white,1.4,white)
}
function roundBtn(x,y,id,act,s=U,caption=''){
 place(x,y,s)
 oval(0,4,24,24,ink,3);oval(0,0,24,24,grad(-24,22,'#1c9a9c','#11405a'),3.5)
 oval(0,0,20.5,20.5,null,1.6,'#8fe6d3aa');icon(id)
 if(caption)label(caption,0,43,16,white,4)
 back();area(x,y+(caption?8:0)*s,58*s,(caption?80:54)*s,act)
}
function balance(){
 let s=Math.max(.82,U),x=L+24*s,y=T+32*s
 place(x,y,s);box(-9,-16,88,32,14,'#102737ca',2.5,ink);coin(4,0,19,-.12)
 label(state.coins,50,1,20,white,0,ink,48);back()
}
function sound(){
 state.sound=!state.sound;save()
 if(state.sound){unlock();note(740)}
 else suspendSound()
}
let settingsReturn='menu'
function openSettings(){settingsReturn=mode==='pause'?'pause':'menu';mode='settings'}
function closeSettings(){mode=settingsReturn}
function cycleTapHint(){const i=tapHintChoices.findIndex(([id])=>id===state.tapHint);state.tapHint=tapHintChoices[(i+1)%tapHintChoices.length][0];save()}
function changeAudioLevel(key,delta){
 if(key!=='musicVolume'&&key!=='sfxVolume')return
 state[key]=clamp(state[key]+delta,0,100);save()
 if(key==='sfxVolume')note(620,.09,'triangle',.1)
}
function showTapHint(g){return state.tapHint==='first'&&!state.tutorialDone&&g.encounter<=1}
function motes(){
 for(let i=0;i<42;i++){
  let x=(i*.618034%1)*W+9*sin(i+now),y=H-((i*129.1+now*(6+i%10))%H),r=U*(1.4+i%4*.6)
  place(x,y);fade(.57+.36*sin(i+now*2));oval(0,0,r,r,'#fff78b');back()
 }
}
function menu(){
 const h=B-T,w=R-L,x=L+w*(land?.281:.5),f=land?1.10:.83
 const ax=L+w*(land?.737:.5),ay=T+h*(land?.50:.506)
 place(ax,ay,U*f)
 for(let i=0;i<10;i++){
  place(0,0,1,i*.628+now*.022);paint('M-5 0L-17 -250L29 -262L8 0','#fffdb121');back()
 }
 glow(0,-12,205,'#fff987bd')
 let a=sin(now*3.1)
 oval(54,149,91,12,'#1139346b')
 paint('M-148 6Q-106 66 -32 63Q-94 80 -148 6 M-168 11Q-133 51 -107 58Q-132 57 -168 11',white)
 for(let i=0;i<3;i++){place(2,25,1,-1.23+i*.55);paint('M0 0L-9 -69L9 -31L25 -68L12 0',gold,3);back()}
 tracker(57,21+3*sin(now*9),.67,-.16,now*.69,false,0,true)
 hero(-37,-28+9*a,.91,.19+.045*a,now*.7,state.skin)
 star(-140,-50,13,white,now*.3);star(109,-66,18,gold,.34,3,ink,5,.53);star(138,-32,7,white)
 star(-65,98,10,white);star(-94,80,5,gold)
 leaf(113,81,.55,1.3+sin(now)*.2);leaf(-142,90,.52,-.72+sin(now)*.24)
 back()
 logo(x,T+h*(land?.309:.185),U*(land?.92:.855))
 const y=T+h*(land?.63:.772)
 const menuBest=state.runMode==='classic'?state.classicBest:state.best
 if(menuBest>0){
   place(x,y-61*U,U);box(-91,-15,182,32,16,'#102137dc');place(-67,1,.71);icon('cup');back()
   label(TI('record')+'  '+menuBest,13,2,18);back()
 }
 button(x,y,244,state.runMode==='classic'?TI('classic'):TI('play'),start,true,U*(1+.012*sin(4*now)),true)
 const floor=xpFloor(state.level),ceiling=xpFloor(state.level+1),
       progress=(state.xp-floor)/(ceiling-floor),py=T+h*(land?.735:.838)
 const next=hatLevels.findIndex((level,i)=>!hasHat(levelHatStart+i))
 const reward=next<0?'':' · Ур. '+hatLevels[next]+' '+caps[levelHatStart+next][0]
 place(x,py,U)
 label('Ур. '+state.level+' · '+(state.xp-floor)+' / '+(ceiling-floor)+' XP'+reward,0,-8,14,white,3,ink,320)
 box(-75,4,150,8,4,'#102137dc',1.5,ink)
 box(-73,4,146*progress,5,2,'#83ef83')
 back()
 let n=T+h*(land?.831:.9)
 const navU=Math.min(U,(R-L)/390)
 roundBtn(x-160*navU,n,'skin',()=>{mode='shop';shopTab='hats';shopIndex=0;viewSkin=state.skin},navU,TI('hats'))
 roundBtn(x-80*navU,n,'tasks',()=>mode='tasks',navU,TI('tasks'))
 roundBtn(x,n,'quest',()=>mode='quest',navU,TI('quest'))
 roundBtn(x+80*navU,n,'collection',()=>mode='collection',navU,TI('finds'))
 roundBtn(x+160*navU,n,'?',()=>mode='help',navU,TI('rules'))
 if(tasks.some(task=>state[task.stat]>=task.goal&&!state.claimed.includes(task.id)))oval(x-61*navU,n-18*navU,7*navU,7*navU,'#ff453a',2,white)
 balance();roundBtn(R-34*Math.max(.86,U),T+34*Math.max(.86,U),'settings',openSettings,Math.max(.86,U))
 roundBtn(L+34*Math.max(.86,U),T+94*Math.max(.86,U),'globe',()=>{mode='languages';languageQuery='';languageScroll=0},Math.max(.86,U),TI('language'))
 button((L+R)/2,T+39*U,132,TI('modeSkills'),()=>mode='skills',false,.74*U)
}

// Each approach is measured in hat radii, independent of screen size.
function start(){
 mode='play';beat=0;nextBeat=0
 if(!versionBadge)versionBadge=document.getElementById('build-version')
 if(versionBadge)versionBadge.hidden=true
 let isClassic=state.runMode==='classic',shield=!isClassic&&state.boosters.shield>0,magnet=!isClassic&&state.boosters.magnet>0,focus=!isClassic&&state.boosters.focus>0
 const dew=!isClassic&&state.boosters.dew>0,beacon=!isClassic&&state.strikeIndicator&&state.boosters.beacon>0
 const clock=!isClassic&&state.boosters.clock>0,fork=!isClassic&&state.boosters.fork>0,compass=!isClassic&&state.boosters.compass>0
 if(clock)state.boosters.clock--
 if(fork)state.boosters.fork--
 if(compass)state.boosters.compass--
 if(dew)state.boosters.dew--
 if(beacon)state.boosters.beacon--
 if(shield)state.boosters.shield--
 if(magnet)state.boosters.magnet--
 if(focus)state.boosters.focus--
 game={startLevel:state.level,score:0,coins:0,hp:3,chain:0,record:isClassic?state.classicBest:state.best,classic:isClassic,skill:isClassic?'none':state.skill,myceliumUsed:false,preciseStreak:0,questTracking:state.questStage==='antenna'||state.questStage==='boss',questStreak:0,signalTime:0,questInvite:false,questBossFound:false,pagerFound:false,best:0,hits:0,misses:0,boss:0,enemy:null,enemyHP:0,enemyTier:0,enemyVariant:[0,0,0,0],encounter:0,safeSinceDecoy:0,manualStrike:false,decoyFault:false,kills:0,recordBroken:false,phase:'fly',heroAge:0,manualImpact:false,sparks:[],text:'',pop:0,shake:0,run:0,xp:0,shield,magnetKills:magnet?10:0,focus,dew,beaconUntil:beacon?20:0,clockUntil:clock?25:0,forkUntil:fork?30:0,forkCues:fork?5:0,forkSent:false,activeRun:0,rewards:[],rewardSide:-1,compassUntil:compass?35:0}
 if(shield||magnet||focus||dew||beacon||clock||fork||compass)save()
 wave();note(392);note(587,.15,'triangle',.13,.07)
}
function enemyVelocity(kills,seconds){
 // Compress the difficulty clock, not the actual run timer or kill count.
 const elapsed=Math.max(0,seconds)*MOB_TIME_SCALE
 const warmup=Math.min(1,elapsed/60),killCap=.48+1.62*warmup*warmup*(3-2*warmup)
 const timeGain=14*Math.pow(Math.min(elapsed,180)/180,1.75)+2*(1-Math.exp(-Math.max(0,elapsed-180)/60))
 return 2.625+timeGain+killCap*(1-Math.exp(-kills*1.42/killCap))
}
const enemyTiers=[
 {score:0,hp:1,variants:[{shape:'scout',name:'Гном-разведчик',color:'#73e4a1'}]},
 {score:350,hp:2,variants:[{shape:'miner',name:'Камнеруб',color:'#a0d9ec'},{shape:'watch',name:'Железный дозорный',color:'#ffcf86'}]},
 {score:1000,hp:5,variants:[{shape:'moss',name:'Моховой великан',color:'#c1ed70'},{shape:'ember',name:'Угольный комендант',color:'#ffa077'}]},
 {score:2200,hp:10,variants:[{shape:'crown',name:'Стеклянный король',color:'#c5b7ff'},{shape:'moon',name:'Лунный маршал',color:'#9feafa'}]}
]
const decoyRules={score:750,minRealEncounters:7,shape:'decoy',name:'Ложный проводник',color:'#ffe38c'}
function takeEnemy(g){
 const next=enemyTiers[g.enemyTier+1],levelUp=Boolean(next&&g.score>=next.score)
 if(levelUp)g.enemyTier++
 const number=g.encounter++,cadence=number%4
 const tier=levelUp||cadence===0?g.enemyTier:cadence===2?Math.max(0,g.enemyTier-1):0
 if(tier===0&&!levelUp&&g.score>=decoyRules.score&&g.safeSinceDecoy>=decoyRules.minRealEncounters){
  g.enemy={...decoyRules,tier:0,hp:0,decoy:true};g.enemyHP=1;g.safeSinceDecoy=0
  return
 }
 g.safeSinceDecoy++
 const type=enemyTiers[tier],card=type.variants[g.enemyVariant[tier]++%type.variants.length]
 g.enemy={...card,hp:type.hp,tier}
 g.enemyHP=type.hp
 // Full bosses alone use the existing boss counter and defeat/reward path.
 g.boss=tier===3?type.hp:0
}
// Count opponents, not hits. Retries on the same enemy keep its encounter index.
function openingVelocity(g){
 const base=enemyVelocity(g.kills,g.run)
 if(g.startLevel<=1||g.encounter>30)return base
 const power=clamp((g.startLevel-1)/49,0,1)
 const ramp=.12+.26*(1-Math.exp(-(g.encounter-1)/4))
 const tail=clamp((g.encounter-8)/23,0,1)
 const fade=1-tail*tail*(3-2*tail)
 return base+Math.min(base*ramp,Math.max(0,20-base))*power*fade
}
function wave(){
 let g=game
 if(!g.boss&&g.enemyHP<=0)takeEnemy(g)
 g.phase='fly';g.t=0;g.p=0;g.manualStrike=false;g.manualImpact=false
 g.speed=3.2;g.velocity=openingVelocity(g);g.sec=g.speed/g.velocity
 g.dir=g.hits<3?1:Math.random()<.42?-1:1
 g.dist=g.speed;g.offset=0;g.forkSent=false
}
function slam(){
 let g=game
 if(g.phase!=='fly')return
 g.phase='drop';g.from=flight(g);g.t=0;g.train=false;g.manualStrike=true
 note(620,.105,'triangle',.128,0,105)
}
const HERO_ASCENT=.5,HERO_DESCENT=3
function flight(g){
 const age=g.heroAge%(HERO_ASCENT+HERO_DESCENT)
 return age<HERO_ASCENT?1-(1-age/HERO_ASCENT)**2:1-((age-HERO_ASCENT)/HERO_DESCENT)**2
}
const coinLifetime=.86
function showCoinReward(g,cash){
 if(!(cash>0))return
 // Remember the original hat's height, even after the next enemy spawns.
 const height=g.boss||g.enemy?.tier===3?228*.79:g.enemy?.tier===2?193*.68:193*.58
 g.rewards.push({start:g.run,cash,side:g.rewardSide,height})
 g.rewardSide*=-1
 if(mode==='play'&&state.sound&&screenActive()){
  note(1175,.08,'triangle',.10);note(1760,.15,'sine',.09,.055)
 }
}
function impact(manual=true){
 let g=game
 const questStageBefore=state.questStage
 g.summerHatFound=false
 g.phase='hit';g.t=0;g.pop=.63;state.tutorialDone=true
 g.manualImpact=manual
 if(manual)g.heroAge=0
 g.ok=manual&&abs(g.dist)<=1.05
 if(g.enemy?.decoy){
  // Aimed taps alone are fatal; a missed tap or no tap is safe.
  if(manual&&g.manualStrike&&g.ok){
   g.decoyFault=true;g.hp=0;mode='over';note(135,.35,'triangle',.12)
  }else{
   g.enemyHP=0;wave()
  }
  return
 }
 const perf=abs(g.dist)<perfectRadius()
 const defeated=(g.boss||g.enemyHP||1)===1
 g.shake=g.ok?perf?9:5:7
 if(g.ok){
  g.hits++;state.hits++;g.chain++;g.best=Math.max(g.chain,g.best);state.chain=Math.max(g.best,state.chain)
  if(g.chain===10&&discover('pager-x10'))g.pagerFound=true
  let king=g.boss===1
  if(g.enemyHP>0)g.enemyHP--
  if(g.boss){
   g.boss--
   if(king){
    state.bosses++
    if(state.bosses===1&&questStageBefore==='locked'){state.questStage='antenna';g.questInvite=true}
    if(state.bosses===3){
     if(!state.owned.includes(summerHatSkin))state.owned.push(summerHatSkin)
     if(discover('summer-2006'))g.summerHatFound=true
    }
    if(questStageBefore==='boss'&&g.questTracking){state.questStage='repair';g.questBossFound=true}
   }
  }
  if(g.questTracking&&questStageBefore==='antenna'){
   if(perf&&++g.questStreak===3){state.questStage='boss';g.questStreak=0;g.signalTime=.7}
   else if(!perf)g.questStreak=0
  }
  let pts=(king?100:perf?25:10)*scoreMultiplier(g.chain),cash=0
  if(defeated){
   const previousKills=state.kills
   state.kills++;g.kills++
   let purseBonus=classic()?0:Math.floor(state.kills*state.upgrades.purse/5)-Math.floor(previousKills*state.upgrades.purse/5)
   cash=(king?5:perf?1:state.kills%3===0?1:0)+purseBonus
   if(g.magnetKills>0){cash*=2;g.magnetKills--}
  }
  g.preciseStreak=perf?g.preciseStreak+1:0
  if(g.skill==='collector'&&g.preciseStreak===3){cash++;g.preciseStreak=0}
  let leveled=gainXP((perf?2:state.hits%4===0?1:0)+(king?12:0))
  g.lastPointsAt=g.run;g.score+=pts;g.coins+=cash;state.coins+=cash;showCoinReward(g,cash);const keyRecord=recordKey(),newRecord=g.score>state[keyRecord]&&!g.recordBroken;if(newRecord)g.recordBroken=true;state[keyRecord]=Math.max(state[keyRecord],g.score)
  g.text=(king?'Босс повержен!':perf?'В яблочко!':'Бум!')+'  +'+pts+(leveled?'  Уровень '+state.level+'!':'')+(newRecord?' · РЕКОРД!':'')+(g.questInvite?' · Новый квест!':'')+(g.questBossFound?' · Телевизор ждёт ремонта':'')+(g.summerHatFound?' · Шляпка найдена!':'')
  note(130,.18,'sine',.25,0,42);let key=440*2**(Math.min(12,g.chain)/12)
  note(key,.16,'triangle',.18,.03);if(perf||king)note(key*1.5,.25,'sine',.09,.12)
  if(g.dew&&perf&&g.hp<3&&!king&&!g.boss){g.dew=false;g.hp++;g.text+=' · Живая роса';note(523,.15)}
  if(king){note(1046,.25,'triangle',.18,.25);g.hp=Math.min(3,g.hp+1)}
  native('impact',perf?'heavy':'light')
 }else{
  g.misses++
  if(g.shield){g.shield=false;g.text='Щит спас от промаха!'}
  else{g.hp--;g.text=g.dist>0?'Рановато!':'Поздно!'}
  g.preciseStreak=0
  if(g.questTracking&&questStageBefore==='antenna')g.questStreak=0
  if(g.skill==='mycelium'&&!g.myceliumUsed){g.myceliumUsed=true;g.text+=' · Мицелий'}else g.chain=0
  note(210,.32,'triangle',.16,0,65);native('impact','miss')
 }
 for(let i=0;i<24;i++){
   let ang=Math.random()*PI*2,power=80+Math.random()*245
   g.sparks.push({x:0,y:0,dx:power*cos(ang),dy:power*sin(ang)-145,age:0,c:g.ok?[white,gold,'#ff8153','#fcff92'][i%4]:'#ff714c',size:3+Math.random()*10})
 }
 save()
}
function advance(dt,heroDt=dt){
 let g=game;g.heroAge+=heroDt;g.activeRun+=heroDt;g.run+=dt;g.t+=dt;g.pop=Math.max(0,g.pop-dt);g.shake*=Math.exp(-14*dt);g.signalTime=Math.max(0,g.signalTime-dt)
 // Keep particle order for the renderer without allocating an array every tick.
 let survivingSparks=0
 for(const spark of g.sparks){
  spark.x+=spark.dx*dt;spark.y+=spark.dy*dt;spark.dy+=615*dt;spark.age+=dt
  if(spark.age<.57)g.sparks[survivingSparks++]=spark
 }
 g.sparks.length=survivingSparks
 while(g.rewards.length&&g.run-g.rewards[0].start>=coinLifetime)g.rewards.shift()
 if(g.phase==='hit')g.dist-=g.velocity*dt
 if(g.phase==='fly'){
    const previousDist=g.dist;g.dist-=g.velocity*dt
    if(g.forkCues>0)playForkCue(g,previousDist)
    if(g.dist< -1.32){
     if(g.enemy?.decoy){g.enemyHP=0;wave();return}
     g.manualStrike=false;g.t=0;g.phase='drop'
    }
 }else if(g.phase==='drop'){
    g.dist-=g.velocity*Math.min(dt,Math.max(0,.115-(g.t-dt)));if(g.t>=.115)impact(g.manualStrike)
 }else if(g.t>(g.ok?.185:.47)){
   if(g.hp<=0){mode='over';note(175,.43,'triangle',.13);note(110,.6,'triangle',.13,.22)}
   else wave()
 }
}
function heart(x,y,s,on){
 place(x,y,s)
 paint('M0 13C-42 -12 -8 -22 0 -9C9 -22 41 -12 0 13',on?'#ff3e50':'#30384e',3)
 if(on)oval(-7,-8,4,2,'#ffa5a1',0,ink,-.5);back()
}
function enemyDanger(g){return g.enemy?.decoy===true}
const reduceDangerMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
function dangerFlash(t,reduced=reduceDangerMotion){return reduced?1:.57+.38*Math.cos(t*PI*3.2)}
function unlockMeters(g){
 const here=locationForTime(g.activeRun),region=runLocations[here+1],tier=enemyTiers[g.enemyTier+1],previous=enemyTiers[g.enemyTier]
 return [
  region?{name:'Локации',value:clamp((g.activeRun-runLocations[here].at)/(region.at-runLocations[here].at),0,1),detail:region.name+' · '+Math.ceil(region.at-g.activeRun)+' с'}:{name:'Локации',value:1,detail:'Все открыты'},
  tier?{name:'Мобы',value:clamp((g.score-previous.score)/(tier.score-previous.score),0,1),detail:tier.hp+' HP · '+tier.variants[0].name+' · '+Math.max(0,tier.score-g.score)+' оч.'}:{name:'Мобы',value:1,detail:'Все открыты'}
 ]
}
function meterScale(){return Math.min((R-L)/390,(B-T)/430,1.22)}
function drawUnlockMeters(g){
 const s=meterScale(),cx=(L+R)/2
 unlockMeters(g).forEach(({name,value,detail},i)=>{
  const mint=!i,light=mint?'#b4ff93':'#ffdf67',rim=mint?'#52d39f':'#ff993c'
  place(cx+(i?95:-95)*s,B-38*s,s)
  box(-91,-25,182,56,17,'#10182d',3)
  box(-91,-28,182,54,17,grad(-28,26,mint?'#12685e':'#8d443a','#11273e'),3)
  box(-88,-25,176,48,14,null,1.6,rim)
  // Two enamel badges, one for the forest and one for the enemy roster.
  place(-65,-3)
  oval(0,0,20,20,grad(-20,20,light,rim),2.6)
  oval(0,0,17,17,mint?'#16636b':'#6a3031',1.5,white)
  if(mint){
   line(0,3,0,13,'#eba14d',5)
   paint('M0 -16L-10 -3H-6L-14 8Q0 14 14 8L6 -3H10Z','#35c065',2)
   paint('M0 -14L-9 -3L0 -5L8 -3Z','#c6ff6e')
   paint('M0 -5L-10 6L0 4L9 6Z','#8eed4e')
  }else{
   oval(0,6,12,10,'#ffc177',2)
   paint('M-14 1L-9 -10Q0 -17 9 -10L14 1Z','#ce5335',2)
   box(-16,-3,32,6,3,'#ffb83d',2)
   oval(-5,7,1.7,2.7,ink);oval(5,7,1.7,2.7,ink)
   star(0,-8,5,white,0,0,ink,5,.5)
  }
  back()
  label(name,-10,-14,15,white,2,ink,62)
  label(Math.floor(value*100)+'%',59,-14,15,light,2,ink,42)
  label(detail,19,1,12,white,1.5,ink,120)
  box(-41,10,122,10,5,'#08182b',1.6,ink)
  if(value>0){
   const fill=Math.max(2,118*value)
   box(-39,12,fill,6,3,grad(12,18,light,mint?'#38dc8a':'#ffa21f'))
   if(fill>7)line(-36,13,fill-42,13,'#ffffcd',1)
  }
  if(value===1)star(76,15,7,white,.2,1.4,rim)
  back()
 })
}
function dangerBannerLayout(){
 const w=R-L,h=B-T
 return {x:(L+R)/2,y:T+.42*h,scale:Math.min(w/510,h/510,1.2)}
}
function drawDangerBanner(g){
 if(!enemyDanger(g))return
 const {x,y,scale}=dangerBannerLayout(),pulse=dangerFlash(now)
 place(x,y,scale)
 // The pulse is confined to the outline; the message remains readable.
 box(-153,-50,306,100,21,'#240a1dda',3,'#ff4259')
 place();fade(pulse)
 box(-151,-48,302,96,19,null,4,'#ff263f')
 line(-92,35,92,35,'#ff4055',3)
 back()
 paint('M-130 -11L-111 -43L-92 -11Z','#ff4654',3,'#ffc3b4')
 label('!',-111,-22,20,white,2,'#681628')
 label('НЕ БЕЙ',11,-14,48,white,4,'#891733',224)
 label('ПРОПУСТИ, ЧТОБЫ ВЫЖИТЬ',0,18,15,'#ffe5d8',2,'#6e1a2d',273)
 back()
}
function scorePulse(g){
 const age=g.run-g.lastPointsAt
 return !reduceDangerMotion&&age>=0&&age<.34?sin(PI*Math.sqrt(age/.34))**2:0
}
function drawRunHUD(g){
 const w=R-L,h=B-T,wide=w/h>1.3
 const q=Math.min(w/(wide?705:390),h/(wide?408:660),1.45)
 const x=L+94*q,pulse=scorePulse(g)
 const shake=state.visualEffects?pulse:0
 place(x,T+58*q,q)
 box(-86,-50,172,108,22,'#071d38ce',2,'#83dec7')
 place(3*shake*sin(97*g.run),-13+2*shake*cos(73*g.run))
 label(g.score,0,0,54+11*pulse,pulse>.5?'#fff9a4':white,6,ink,154)
 back()
 label('Рекорд: '+state[recordKey()],0,26,16,gold,2,ink,150)
 if(g.chain)label('Серия  '+g.chain,0,46,15,white,2,ink,150)
 else label('Уровень  '+state.level,0,46,15,white,2,ink,150)
 back()
 for(let i=0;i<3;i++)heart(x+(i-1)*38*q,T+137*q,.84*q,g.hp>i)
 drawCombo(g,wide?x:L+250*q,T+(wide?224:88)*q,q)
 roundBtn(R-36*q,T+35*q,'pause',pause,Math.max(.78,q))
 drawEffects(g,R-41*q,T+84*q,q)
 if(g.pop>0&&!enemyDanger(g)){
  const cx=wide?(L+R)/2:L+(w-74*q)/2
  const cy=wide?T+37*q:T+178*q
  const max=wide?w-380*q:w-94*q
  const parts=g.text.split(' · ')
  label(parts[0],cx,cy,24*q,g.ok?gold:'#ff9d87',5*q,ink,max)
  if(parts.length>1)label(parts.slice(1).join(' · '),cx,cy+24*q,16*q,white,4*q,ink,max)
 }
 if(g.signalTime>0&&!enemyDanger(g)){
  const sx=wide?x:L+58*q,sy=T+(wide?280:226)*q
  star(sx-40*q,sy,11*q,gold,now*1.8,2,ink,4,.45)
  label('СИГНАЛ',sx+7*q,sy,14*q,gold,3*q,ink,72*q)
 }
 drawUnlockMeters(g)
}
function drawCombo(g,x,y,q){
 if(!g.chain)return
 const mult=scoreMultiplier(g.chain)
 const pulse=scorePulse(g)*(g.chain%5===0?1:.35)
 const t=reduceDangerMotion?0:g.run
 const size=mult>=10?1.44+.19*pulse:1+.16*pulse
 place(x,y,q*size)
 if(state.visualEffects&&!reduceDangerMotion&&(pulse>0||mult>=10)){
  const shake=(mult>=10?.7:0)+pulse*2
  ctx.translate(shake*sin(t*53),shake*cos(t*67))
 }
 if(mult<10){
  label('×'+mult,0,0,35,gold,6,ink,96)
  back();return
 }
 {
  glow(0,-2,45,'#ff5a00d9')
  for(let layer=0;layer<2;layer++){
   const base=layer?8:12
   ctx.beginPath();ctx.moveTo(-35,base)
   for(let i=0;i<7;i++){
    const a=t*8+i*2.4,dx=-35+10*i,tip=-15-(layer?0:10)-9*sin(a)-8*cos(i-3)-8*pulse
    ctx.quadraticCurveTo(dx-1,-7,dx+5+4*sin(a*.7),tip)
    ctx.quadraticCurveTo(dx+6,-6,dx+10,-9+4*cos(a))
   }
   ctx.lineTo(35,base);ctx.quadraticCurveTo(0,base+10,-35,base)
   ctx.fillStyle=layer?'#ffb21d':'#f54012';ctx.fill()
  }
  for(let i=0;i<5;i++){
   const p=(t*1.6+i*.21)%1
   oval(-28+i*14+4*sin(t*6+i),-17-30*p,1.8*(1-p),3*(1-p),'#ffeb63')
  }
 }
 label('×'+mult,0,0,32,'#ff671b',9,ink,73)
 label('×'+mult,0,0,32,'#fff595',4,'#d1350a',73)
 back()
}
function gameFrame(){
 let g=game,x=W/2,u=Math.min(W/386,(B-T)/625),y=H*.78-15*u,
     scale=(g.enemy?.tier===2?.68:g.boss||g.enemy?.tier===3?.79:.58)*u,r=scale*71,hat=y-193*scale,
     ready=!g.enemy?.decoy&&abs(g.dist-(g.phase==='fly'?g.velocity*.115:0))<=1.05,perfect=abs(g.dist-(g.phase==='fly'?g.velocity*.115:0))<perfectRadius(),mark=ready?'#abff37':white,
     h=flight(g),heroBase=y-193*.58*u,heroTop=T+(B-T)*.34,
     strike=g.phase==='drop'&&g.manualStrike,hit=g.phase==='hit',strikeImpact=hit&&g.manualImpact
 let fy=hat-(g.boss?35:0)*scale,hy=heroBase-(heroBase-heroTop)*h,
    hx=x+r*g.dir*g.dist
 if(strike){const from=heroBase-(heroBase-heroTop)*g.from;hy=from+(fy-from)*Math.min(1,g.t/.115)**2}
 if(strikeImpact&&!g.ok)hy=y
 if(strikeImpact&&g.ok)hy=fy+scale*85*sin(Math.min(1,g.t/.185)*PI)
 const shake=state.visualEffects?g.shake:0
 place(sin(now*157)*u*shake,cos(now*197)*u*shake)
 if(g.boss){ctx.fillStyle='#80026736';ctx.fillRect(0,0,W,H)}
 // The reward flies out of the action lane, behind the actors and HUD.
 for(const reward of g.rewards){
  const t=clamp((g.run-reward.start)/coinLifetime,0,1)
  const travel=reduceDangerMotion?1:1-(1-t)**4
  const side=reward.side,room=side>0?R-x:x-L
  const reach=Math.min(140*u,Math.max(0,room-67*u))
  const cx=x+side*reach*(.32+.68*travel)
  const cy=y-u*(reward.height+38+(reduceDangerMotion?79:285*t-175*t*t))
  rewardCoin(cx,cy,u,t,reward.cash)
 }
 drawDangerBanner(g)
 
 place(x,fy,u)
 if(state.strikeIndicator&&!hit){
  ctx.fillStyle=grad(-150,0,'#ffffaa00',ready?'#daff5385':'#ffffff41');ctx.fillRect(-r/u,-150,r*2/u,150)
  oval(0,0,r/u+5,9,null,4,mark)
  for(let i=0;i<3;i++){place(0,-54+i*15+(g.run*40%15),1);fade(.4+i*.26);paint('M-12 -6 L0 1L12 -6',null,5,mark);back()}
 }
 back()
 oval(hx,y,84*scale,10*scale,'#27242572')
 let squish=hit&&g.ok?sin(PI*Math.min(1,g.t/.185)):0
 if(g.dir===-1)place(hx,hat+squish*scale*106,-1,0,1);else place(hx,hat+squish*scale*106)
 if(enemyDanger(g)){
  const pulse=dangerFlash(now)
  place(0,54*scale);fade(pulse)
  glow(0,0,119*scale,'#ff1626b8')
  oval(0,0,79*scale,132*scale,null,8*scale,'#ff2535')
  back()
 }
 tracker(0,0,scale,0,g.run*1.08,Boolean(g.boss||g.enemy?.tier===3),squish,ready)
 if(g.enemy&&(g.enemy.tier>0||g.enemy.decoy))enemyCrest(0,0,scale,g.enemy)
 back()
 if(enemyDanger(g)){
  const signX=Math.max(L+24*U,Math.min(R-24*U,hx)),signY=hat-33*U
  place(signX,signY,Math.max(.67,U))
  paint('M0 -17L19 16H-19Z','#fff2aa',3,'#392516')
  label('!',0,5,21,'#342318')
  back()
 }
 if(strike){
  place(x,hy,u);paint('M-38 -52L-20 -165L-12 -118L3 -198L23 -107L39 -156L36 -32', '#ffff95cb');back()
 }
 if(state.strikeIndicator&&g.skill==='trail'&&ready&&!hit)oval(x,fy,12*u,5*u,'#fff9a8',2,white)
 if(state.strikeIndicator&&g.beaconUntil>g.run&&ready&&!hit){glow(x,fy-18*u,55*u,'#ffd888bb');oval(x,fy,17*u,7*u,null,3*u,'#ffeb91')}
 if(ready&&!hit)glow(x,hy-45*u,96*u,'#fbff72cf')
 hero(x,hy-46*u,.5*u,strikeImpact?.07:sin(g.run*5)*.11,g.run,state.skin,1-squish*.16,strikeImpact&&!g.ok?1:0)
 for(let p of g.sparks){place(x+p.x*u,fy+p.y*u,u);fade(1-p.age/.57);star(0,0,p.size,p.c,p.age*8,1,ink,5,.55);back()}
 back()
 drawRunHUD(g)
 const bot=B-70*meterScale()-28*U
 let txt=g.enemy?.decoy||!showTapHint(g)?'':hit?(g.ok?'Ещё!':'Попробуй снова'):ready?(perfect?'БЕЙ!':'ЖМИ!'):!state.tutorialDone?'Жми, когда шляпа под тобой':''
 const nameY=txt?bot-39*U:bot+3*U
 if(g.enemy&&g.enemy.tier>0){
  const name=(g.enemy.tier===3?'БОСС · ':g.enemy.tier===2?'МИНИ-БОСС · ':'')+g.enemy.name
  label(name+'   '+g.enemyHP+'/'+g.enemy.hp+' HP',x,nameY,17*U,white,4*U,ink,(R-L)*.89)
 }
 let w=(ready&&!hit?171:333)*U
 if(txt){box(x-w/2,bot-21*U,w,44*U,21*U,ready&&!hit?'#ccfc4f':'#101b36dc',3*U,ink)
 label(txt,x,bot+2*U,(ready&&!hit?27:18)*U,ready&&!hit?ink:white,0,ink,w-16*U)}

}
function pause(){if(mode==='play')mode='pause'}
function home(){mode='menu';game=null}
let copied=''
async function share(){
 let text=document.title+'\nМой счёт — '+game.score+'. Комбо ×'+game.best+'. Побьёшь?'
 try{
  if(window.webkit?.messageHandlers?.game)return native('share',text)
  if(navigator.share)return await navigator.share({text})
  await navigator.clipboard.writeText(text);copied='Скопировано'
 }catch(e){if(e.name!=='AbortError')copied='Счёт '+game.score}
}
function panel(){
 ctx.fillStyle='#05172ccb';ctx.fillRect(0,0,W,H)
 let x=(L+R)/2,y=(T+B)/2,s=Math.min((R-L)/389,(B-T)/532,1.52)
 place(x,y,s)
 box(-175,-232,350,469,34,'#0c182e',5)
 box(-175,-239,350,469,34,grad(-238,226,'#12666f','#09394c','#12243f'),5)
 box(-167,-231,334,453,27,null,2,'#469d98')
 let title={languages:TI('languageTitle'),settings:TI('settings'),skills:TI('modeSkills'),tasks:TI('tasks'),quest:TI('quest'),collection:TI('collection'),shop:TI('shop'),help:TI('help'),pause:TI('pause'),over:game&&game.score>game.record?TI('newRecord'):TI('over')}[mode]
 menuHeading(title)
 back()
 const sceneTime=reduceDangerMotion?1.55:now
 const preview=(kind,yy,scale=1,skin=state.skin)=>menuScene(x,y+yy*s,s*scale,kind,sceneTime,skin)
 const btn=(yy,t,f,p=false,w=257)=>button(x,y+s*yy,w,t,f,p,s)
 const tag=(txt,yy,sz=20,c=white,max=304)=>label(txt,x,y+s*yy,sz*s,c,0,ink,max*s)
 if(mode==='languages'){
  place(x,y-175*s,s)
  box(-153,-24,306,48,18,'#062d44',2.5,'#69bdb3')
  label((TI('search')+': '+(languageQuery||'—')),0,2,17,white,0,ink,290)
  back()
  area(x,y-175*s,306*s,48*s,()=>{})
  const query=languageQuery.toLowerCase()
  const matches=window.GribI18n.locales.filter(([code,name])=>{
   return !query||name.toLowerCase().includes(query)||code.toLowerCase().includes(query)||name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(query)
  })
  const visible=7,start=Math.max(0,Math.min(languageScroll,Math.max(0,matches.length-visible)))
  matches.slice(start,start+visible).forEach(([code,name],i)=>{
   const yy=-118+i*49,selected=window.GribI18n.getLanguage()===code
   place(x,y+yy*s,s)
   box(-153,-21,306,42,15,selected?grad(-20,20,'#fff58e','#ffbb31'):'#10384e',2.5,selected?'#803e21':'#397784')
   label(name,-5,2,18,selected?ink:white,0,ink,254)
   if(selected){
    place(126,-1,.65);icon('tasks');back()
   }
   back()
   area(x,y+yy*s,306*s,42*s,()=>{
    if(window.GribI18n.setLanguage(code)){
     state.language=code;save()
     mode='menu';languageQuery='';languageScroll=0
     scheduleFrame();window.location.reload()
    }
   })
  })
  roundBtn(x-125*s,y+205*s,'‹',()=>{languageScroll=Math.max(0,languageScroll-1)},s)
  roundBtn(x+125*s,y+205*s,'›',()=>{languageScroll=Math.min(Math.max(0,matches.length-visible),languageScroll+1)},s)
  tag(TI('selected')+': '+window.GribI18n.locales.find(([code])=>code===window.GribI18n.getLanguage())[1],176,15,gold)
  roundBtn(x+153*s,y-213*s,'×',()=>mode='menu',s)
 }else if(mode==='over'){
  menuIcon('cup',x,y-144*s,1.14*s)
  tag(game.score,-100,47)
  tag(TI('record')+'  '+state[recordKey()],-47,21,gold)
  tag(TI('series')+' '+game.best+' · ×'+scoreMultiplier(game.best)+'    '+TI('coins')+' +'+game.coins,-10,19)
  tag(TI('accuracy')+' '+accuracyPercent(game)+' · '+TI('xp')+' +'+game.xp+' XP',22,17,gold)
  const eventLines=[]
  const unlock=hatLevels.findIndex((level,i)=>i>=state.legacyHatCount&&level>game.startLevel&&level<=state.level)
  if(unlock>=0)eventLines.push('Новая шляпка · '+caps[levelHatStart+unlock][0])
  else if(state.level>game.startLevel)eventLines.push('Новый уровень · '+state.level)
  if(game.decoyFault)eventLines.push('Ложного проводника нужно пропустить.')
  if(game.pagerFound)eventLines.push('Пейджер: сигнал пойман. Черепаха уже спит.')
  if(game.questInvite)eventLines.push('В лесу снова слышен сигнал. Найди источник точными ударами.')
  eventLines.slice(0,2).forEach((line,i)=>tag(line,40+i*14,12,gold,310))
  btn(eventLines.length?103:69,TI('again'),start,true)
  btn(eventLines.length?160:153,copied||TI('share'),share,false,214)
  tag(TI('menu'),211,19);area(x,y+s*211,166*s,44*s,home)
 }else if(mode==='skills'){
  const skill=skills.find(s=>s[0]===state.skill)||skills[0]
  const classicMode=state.runMode==='classic'
  btn(-132,classicMode?TI('classicMode'):TI('normalMode'),()=>{state.runMode=state.runMode==='classic'?'normal':'classic';save()},false,270)
  tag(classicMode?TI('classicDesc'):TI('bonusDesc'),-82,16)
  tag(state.bosses?skill[1]:'Открой навыки',-48,23,gold)
  tag(state.bosses?(classicMode?'Работает в обычном режиме':skill[0]==='none'?'Выбери навык ниже':skill[2]):'Победи первого босса',-20,17)
  preview(state.bosses?skill[0]:'boss',53)
  if(state.bosses)btn(142,TI('changeSkill'),()=>{state.skill=skills[(skills.findIndex(a=>a[0]===state.skill)+1)%skills.length][0];save()},false,248)
  else tag(TI('bossScore'),141,16,gold)
  btn(204,TI('menu'),home,false,178)
 }else if(mode==='settings'){
  label(TI('tapHint'),x-82*s,y-136*s,16*s,gold,0,ink,146*s)
  label(TI('indicator'),x+82*s,y-136*s,16*s,gold,0,ink,146*s)
  button(x-82*s,y-98*s,146,tapHintChoices.find(([id])=>id===state.tapHint)[1],cycleTapHint,false,s)
  button(x+82*s,y-98*s,146,state.strikeIndicator?'Вкл.':'Выкл.',()=>{state.strikeIndicator=!state.strikeIndicator;save()},false,s)
  const volumeRow=(key,text,yy)=>{
   tag(text,yy-23,16,gold)
   tag(state[key]+'%',yy+5,21)
   place(x,y+(yy+24)*s,s)
   box(-64,-3,128,6,3,'#062239')
   if(state[key]>0)box(-64,-3,state[key]*1.28,6,3,'#93ef9d')
   back()
   button(x-108*s,y+s*(yy+6),55,'−',()=>changeAudioLevel(key,-10),false,s)
   button(x+108*s,y+s*(yy+6),55,'+',()=>changeAudioLevel(key,10),false,s)
  }
  volumeRow('musicVolume',TI('music'),-25)
  volumeRow('sfxVolume',TI('sfx'),51)
  tag(TI('shake'),102,14,gold)
  button(x-82*s,y+140*s,142,state.visualEffects?TI('shakeOn'):TI('shakeOff'),()=>{state.visualEffects=!state.visualEffects;save()},false,s)
  button(x+82*s,y+140*s,142,state.sound?TI('soundOn'):TI('soundOff'),sound,false,s)
  btn(205,TI('back'),closeSettings,false,174)
 }else if(mode==='pause'){
  tag(TI('score')+'  '+game.score,-135,27)
  tag(TI('record')+'  '+state[recordKey()],-103,17,gold)
  preview('hat',-36,.82)
  btn(53,TI('next'),()=>mode='play',true)
  btn(128,TI('settings'),openSettings)
  btn(195,TI('menu'),home)
 }else if(mode==='help'){
  tag(TI('catchMoment'),-132,25,gold)
  tag(TI('tutorial1'),-96,18)
  tag(TI('tutorial2'),-71,18)
  preview('how',9)
  tag(TI('perfect'),92,17,gold)
  tag(TI('missHint'),121,16)
  btn(177,TI('play'),start,true)
 }else if(mode==='shop'){
  const tabs=[['hats',TI('hats')],['upgrades',TI('upgrades')],['boosters',TI('boosters')]]
  tabs.forEach(([key,text],i)=>{
   const tx=x+(i-1)*106*s,ty=y-143*s,active=shopTab===key
   place(tx,ty,s)
   box(-49,-21,98,42,15,active?grad(-20,21,'#fdff9d','#ffbf26'):'#0b4457',2.5,active?ink:'#5dbfb4')
   label(text,0,1,16,active?ink:white,0,ink,88);back()
   area(tx,ty,98*s,52*s,()=>{shopTab=key;shopIndex=0})
  })
  const hats=shopTab==='hats',upgrade=shopTab==='upgrades'
  const catalog=hats?caps:upgrade?upgradeCatalog:boosterCatalog
  const i=hats?viewSkin:shopIndex%catalog.length,item=catalog[i]
  const cycle=delta=>{
   const next=(i+delta+catalog.length)%catalog.length
   if(hats)viewSkin=next
   else shopIndex=next
  }
  tag(hats?item[0]:item.name,-94,25,white)
  let action,caption,enabled,info
  if(hats){
   const owned=hasHat(i),level=hatLevel(i),special=isCollectibleHat(i),price=item[1]
   const hint=level?'Награда за уровень '+level:i===summerHatSkin?'Победи босса 3 раза':'Почини телевизор в квесте'
   tag(special?(owned?'Шляпка уже твоя!':hint):'Меняет цвет шляпки и шарфа',-65,17)
   info=level&&!owned?'Ещё '+(xpFloor(level)-state.xp)+' XP':owned?'Не влияет на силу удара':special?'Покупать не нужно':'Цена '+price+'   ·   У тебя '+state.coins
   caption=owned?(state.skin===i?'НАДЕТО':'НАДЕТЬ'):special?'ЗАКРЫТО':state.coins>=price?'КУПИТЬ ЗА '+price:'Не хватает '+(price-state.coins)
   enabled=owned||!special&&state.coins>=price
   action=()=>{if(!owned&&!buyHat(i)){note(130);return}state.skin=i;save();home()}
  }else if(upgrade){
   const level=state.upgrades[item.id],price=item.prices[level],max=level===item.max
   tag(item.id==='precision'?'Проще попасть точно в центр':'За 5 врагов +1 монета за уровень',-65,17)
   info='Уровень '+level+' из '+item.max+(max?'   ·   Максимум':'   ·   Цена '+price+'   ·   Есть '+state.coins)
   caption=max?'МАКСИМУМ':state.coins>=price?'УЛУЧШИТЬ':'Не хватает '+(price-state.coins)
   enabled=!max&&state.coins>=price
   action=()=>{if(!buyUpgrade(item.id))note(130)}
  }else{
   const count=state.boosters[item.id]
   tag(item.description,-65,17)
   info='Цена '+item.price+'   ·   Есть '+state.coins+'   ·   Запас '+count
   caption=count>=99?'ЗАПАС ПОЛОН':state.coins>=item.price?'КУПИТЬ БУСТЕР':'Не хватает '+(item.price-state.coins)
   enabled=state.coins>=item.price&&count<99
   action=()=>{if(!buyBooster(item.id))note(130)}
  }
  place(x,y-37*s,s)
  box(-149,-14,298,28,12,'#062d44')
  if(!hats||(!hasHat(i)&&!isCollectibleHat(i)))coin(-131,0,10)
  label(info,0,1,16,gold,0,ink,235)
  back()
  preview(hats?'hat':item.id,50,1,hats?i:state.skin)
  roundBtn(x-125*s,y+50*s,'‹',()=>cycle(-1),s)
  roundBtn(x+125*s,y+50*s,'›',()=>cycle(1),s)
  const footer=hats?'Шляпка '+(i+1)+' из '+catalog.length:upgrade?'Навсегда в обычном режиме':
   item.id==='beacon'&&!state.strikeIndicator?'Для маяка включи индикатор':'На следующий обычный забег'
  tag(footer,126,15,'#a8f4dc')
  btn(177,caption,action,enabled,277)
 }else if(mode==='tasks'){
  tag(TI('tasks')+' · '+TI('xp'),-144,18)
  tasks.forEach((task,i)=>{
   const yy=-78+i*100,earned=state.claimed.includes(task.id),ready=state[task.stat]>=task.goal
   place(x,y+s*yy,s)
   box(-151,-44,302,90,18,ready&&!earned?'#195b53':'#08334a',2,ready?'#b4ef7a':'#397784')
   label(task.text,0,-23,18,white,0,ink,280)
   menuIcon(['precision','collection','cup'][i],-123,9,1.06)
   label('+'+task.coins+' монет  ·  +'+task.xp+' XP',-26,-1,14,gold,0,ink,136)
   box(-101,15,141,10,5,'#041e33')
   if(state[task.stat])box(-101,15,141*Math.min(1,state[task.stat]/task.goal),10,5,'#a2f065')
   if(ready&&!earned){
    box(51,-11,91,46,15,grad(-9,33,'#fff789','#ffb11b'),2.5)
    label('Забрать',96,12,17,ink)
    area(x+96*s,y+(yy+12)*s,91*s,46*s,()=>claimTask(task.id))
   }else label(earned?'Получено':state[task.stat]+' / '+task.goal,94,12,17,earned?'#b4ef7a':white,0,ink,91)
   back()
  })
  tag('Монеты  '+state.coins,193,19,gold)
 }else if(mode==='quest'){
  const step=questStages.indexOf(state.questStage)
  const [name,goal,detail]=[
   ['Пропавший сигнал','Победи первого босса.','Он появится от 2200 очков.'],
   ['Найди антенну','Попади в центр 3 раза подряд.','Собери серию за один забег.'],
   ['Поймай сигнал','Антенна найдена!','Теперь победи любого босса.'],
   ['Почини телевизор','Сигнал пойман! Починка бесплатна.','В награду получишь новую шляпку.'],
   ['Сигнал пойман!','Телевизор снова работает.','Ищи «Пойманную волну» в шляпках.']
  ][step]
  tag(name,-139,24,gold)
  tag(goal,-105,18);tag(detail,-80,16)
  preview(step===1?'how':step===2?'boss':'quest',-5)
  place(x,y+76*s,s)
  line(-89,0,89,0,'#48757e',5)
  for(let i=0;i<4;i++){
   const dx=i*59-89
   oval(dx,0,15,15,i<step?'#aaef68':i===step?gold:'#174360',2,ink)
   if(i<step){line(dx-7,0,dx-2,5,ink,3);line(dx-2,5,dx+7,-6,ink,3)}
   else label(i+1,dx,1,16,i===step?ink:white)
  }
  back()
  if(step===3)btn(131,'ПОЧИНИТЬ ТВ',repairQuest,true,265)
  else if(step===4)btn(131,'ПОВТОРИТЬ ЭПИЗОД',()=>showFind('quiet-yard'),false,270)
  else tag('Награда  ·  «Пойманная волна»',131,17,gold)
  btn(198,'В меню',home,false,190)
 }else if(mode==='collection'){
  tag(TI('found')+' '+state.finds.length+' / '+collectionEntries.length,-146,19)
  collectionEntries.forEach((entry,i)=>{
   const yy=-91+i*73,found=state.finds.includes(entry.id)
   place(x,y+s*yy,s)
   box(-150,-32,300,64,16,found?grad(-31,31,'#fff58e','#ffbe32'):'#10384e',2.5,found?'#803e21':'#357887')
   oval(-115,0,24,24,'#082c44',2,'#60afad')
   if(!found)menuIcon('lock',-115,0)
   else if(i===0)sleepyTurtle(-115,0,.26,.4)
   else if(i===1)menuIcon('pager',-115,0)
   else hero(-115,5,.145,.05,sceneTime,i===2?summerHatSkin:waveHatSkin)
   label(found?entry.name:'Секрет '+(i+1),16,-10,19,found?ink:white,0,ink,192)
   label(entry.hint,16,13,14,found?'#623326':'#a6e9de',0,ink,199)
   if(found)paint('M121 -8L133 0L121 8Z',ink)
   back()
   area(x,y+s*yy,300*s,64*s,()=>{if(found)showFind(entry.id)})
  })
  btn(195,'В меню',home,false,199)
 }
 if(!['pause','over'].includes(mode))roundBtn(x+153*s,y-213*s,'×',mode==='settings'?closeSettings:home,s)
}
function replayFrame(){
 ctx.fillStyle='#06142ce8';ctx.fillRect(0,0,W,H)
 const x=(L+R)/2,y=(T+B)/2,s=Math.min((R-L)/390,(B-T)/520,1.35)
 const entry=collectionEntries.find(item=>item.id===replayId)
 place(x,y,s)
 box(-174,-225,348,450,30,'#0c182e',5)
 box(-166,-217,332,434,24,grad(-215,216,'#12666f','#09394c','#12243f'),4,'#469d98')
 menuHeading(entry?entry.name:'Находка')
 if(entry)label(entry.hint,0,-144,18,white,0,ink,293)
 if(replayId==='quiet-yard'){
  sleepyTurtle(0,18,1.55,replayAutoClose?1-replayTimer:Math.abs(sin(now*1.6)))
  label('Субботнее шоу «Тихий двор»',0,108,16,white,3,ink,300)
  label('БИП! Будильник!',0,139,14,gold,2,ink,280)
 }else if(replayId==='pager-x10'){
  box(-106,-50,212,116,18,'#d7e5cd',4,'#252643')
  box(-96.5,-40,193,96,12,'#b7d5ab',2,'#61765c')
  label('ЛЕСНОЙ ПЕЙДЖЕР',0,-20,12,'#324937',0,ink,174)
  label('Сигнал пойман.',0,4,14,'#263d33',0,ink,180)
  label('Черепаха уже спит.',0,27,13,'#263d33',0,ink,184)
 }else if(replayId==='summer-2006'||replayId==='caught-wave'){
  hero(0,30,1.02,.04,now,replayId==='summer-2006'?summerHatSkin:waveHatSkin)
  label('Примерь её в магазине',0,126,17,gold,2,ink,300)
 }else label(entry?entry.description:'',0,30,16,white,2,ink,300)
 back()
 button(x,y+176*s,230,replayAutoClose?'ПРОПУСТИТЬ':'В КОЛЛЕКЦИЮ',finishReplay,false,s)
}
let versionBadge
function render(){
 if(versionBadge===undefined)versionBadge=document.getElementById('build-version')
 if(versionBadge){
  const hide=mode!=='menu'
  if(versionBadge.hidden!==hide)versionBadge.hidden=hide
 }
 zones=[];cacheScenery(shownScenery());ctx.drawImage(sky,0,0,W,H);motes()
 if(mode==='menu')menu()
 else if(mode==='play')gameFrame()
 else if(mode==='replay')replayFrame()
 else panel()
}
function screenActive(){return pageActive&&!document.hidden}
function scheduleFrame(){
 if(framePending===null&&screenActive())framePending=requestAnimationFrame(frame)
}
function sleepScreen(){
 if(framePending!==null)cancelAnimationFrame(framePending)
 framePending=null;last=null;pause();suspendSound()
}
function resumeScreen(){
 if(!screenActive())return
 last=null;scheduleFrame()
}
function frame(ms){
 framePending=null
 if(!screenActive()){last=null;return}
 const elapsed=last===null?0:Math.max(0,(ms-last)/1000),dt=Math.min(.05,elapsed);last=ms;now+=dt
 if(needsResize){resize();needsResize=false}
 if(mode==='play'){if(dt>0)advance(dt,elapsed<=1?elapsed:0);music()}
 updateReplay(dt)
 if(mode!=='over')copied=''
 render();scheduleFrame()
}
function target(x,y){return zones.find(z=>abs(x-z.x)<=z.w/2&&abs(y-z.y)<=z.h/2)}
canvas.addEventListener('pointerdown',e=>{
 e.preventDefault();if(!e.isPrimary||e.button>0||!screenActive())return
 unlock();const z=target(e.clientX,e.clientY)
 if(z){note(554,.09,'triangle');z.act();scheduleFrame()}
 else if(mode==='play')slam()
 else if(mode==='replay')finishReplay()
})
canvas.addEventListener('pointermove',e=>canvas.style.cursor=mode==='play'||target(e.clientX,e.clientY)?'pointer':'default')
window.addEventListener('keydown',e=>{
 if(e.repeat||!screenActive())return
 if(e.code==='Escape'||e.code==='KeyP'){if(mode==='pause'){unlock();mode='play'}else if(mode==='play')pause();else if(mode==='replay')finishReplay();else if(mode==='settings')closeSettings();else home()}
 if(mode==='languages'){
  if(e.key==='Backspace'){languageQuery=languageQuery.slice(0,-1);languageScroll=0;e.preventDefault()}
  else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){languageQuery+=e.key;languageScroll=0;e.preventDefault()}
 }
 if((e.code==='Space'||e.code==='Enter')&&['menu','over','play','pause','replay'].includes(mode)){
  e.preventDefault();unlock()
  if(mode==='play')slam()
  else if(mode==='pause')mode='play'
  else if(mode==='replay')finishReplay()
  else start()
 }
})
window.addEventListener('resize',()=>{needsResize=true;scheduleFrame()})
canvas.addEventListener('wheel',e=>{
 if(mode==='languages'){e.preventDefault();languageScroll=clamp(languageScroll+(e.deltaY>0?1:-1),0,38);scheduleFrame()}
},{passive:false})
window.addEventListener('pagehide',()=>{pageActive=false;sleepScreen()})
window.addEventListener('pageshow',()=>{pageActive=true;resumeScreen()})
document.addEventListener('visibilitychange',()=>{if(screenActive())resumeScreen();else sleepScreen()})
scheduleFrame()
