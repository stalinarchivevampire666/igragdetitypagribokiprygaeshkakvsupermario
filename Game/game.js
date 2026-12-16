'use strict'
const canvas=document.querySelector('#game'), sky=document.createElement('canvas'), screenCtx=canvas.getContext('2d',{alpha:false})
const saveKey='tipa-gribok-1', xpForLevel=[0,80,200,360,560], state={best:0,coins:0,skin:0,owned:[0],sound:true,hits:0,bosses:0,chain:0,claimed:[],xp:0,level:1}
try{Object.assign(state,JSON.parse(localStorage.getItem(saveKey)))}catch{}
state.xp=Number.isSafeInteger(state.xp)?Math.max(0,Math.min(state.xp,xpForLevel[4])):0
function levelForXP(xp){let level=1;while(level<xpForLevel.length&&xp>=xpForLevel[level])level++;return level}
state.level=levelForXP(state.xp)
const save=()=>{try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{}}
function gainXP(amount){
 let previous=state.level,gained=Math.min(amount,xpForLevel[4]-state.xp)
 state.xp+=gained
 state.level=levelForXP(state.xp)
 if(game)game.xp+=gained
 return state.level>previous
}
const native=(cmd,data='')=>window.webkit?.messageHandlers?.game?.postMessage({cmd,data})
let W,H,U,T,B,L,R,D,land,now=0,last=0,mode='menu',zones=[],viewSkin=state.skin,game=null,audio,beat=0,nextBeat=0
function resize(){
 let safe=getComputedStyle(document.querySelector('#safe'))
 W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,2.4,Math.sqrt(4200000/W/H))
 T=parseFloat(safe.paddingTop)||0; B=H-(parseFloat(safe.paddingBottom)||0)
 L=parseFloat(safe.paddingLeft)||0;R=W-(parseFloat(safe.paddingRight)||0)
 land=(R-L)/(B-T)>1.05
 U=land?Math.min((B-T)/565,(R-L)/870):Math.min((R-L)/395,(B-T)/725)
 canvas.width=sky.width=Math.ceil(W*D);canvas.height=sky.height=Math.ceil(H*D)
 ctx=sky.getContext('2d');init();forest(W,H);ctx=screenCtx;init()
 function init(){ctx.setTransform(D,0,0,D,0,0);ctx.lineJoin='round';ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle'}
}
function unlock(){
 try{if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)()
 if(audio.state!=='running')audio.resume().catch(()=>{})}catch{}
}
function note(freq,dur=.1,type='sine',v=.08,wait=0,end=freq){
 if(!audio||!state.sound)return
 let time=audio.currentTime+wait,o=audio.createOscillator(),g=audio.createGain()
 o.type=type;o.frequency.setValueAtTime(freq,time);o.frequency.exponentialRampToValueAtTime(end,time+dur)
 g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(v,time+.008);g.gain.exponentialRampToValueAtTime(.0001,time+dur)
 o.connect(g);g.connect(audio.destination);o.start(time);o.stop(time+dur+.02)
}
function music(){
 if(!audio||!state.sound||audio.currentTime<nextBeat)return
 let i=beat++%32;nextBeat=audio.currentTime+.148
 let root=[196,146.83,164.81,130.81][Math.floor(i/8)]
 if(i%4===0)note(135,.2,'sine',.065,0,46)
 if([0,3,5].includes(i%8))note(root/2,.27,'triangle',.057)
 if(i%2===0)note(root*[2,3,4,3,2,4,3,4][i/2%8],.12,'sine',.016)
}
function label(txt,x,y,size,c=white,edge=0,b=ink,max=5000){
 ctx.font='700 '+size+'px Game, Arial, sans-serif'
 ctx.strokeStyle=b;ctx.lineWidth=edge;ctx.fillStyle=c
 if(edge)ctx.strokeText(String(txt),x,y,max)
 ctx.fillText(String(txt),x,y,max)
 ctx.lineWidth=size*.031;ctx.strokeStyle=c;ctx.strokeText(String(txt),x,y,max)
}
function area(x,y,w,h,act){zones.push({x,y,w:Math.max(w,48),h:Math.max(h,48),act})}
function uiScale(){return Math.max(.95,U)}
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
function icon(name){
 if(name==='sound'){
  paint('M-15 -6L-8 -6L1 -14L1 14L-8 6L-15 6Z',white,2)
  paint(state.sound?'M6 -6Q12 0 6 6M11 -11Q21 0 11 11':'M6 -6L16 6M6 6L16 -6',null,3.3,white)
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
 }else label(name,0,2,31,white,1.4,white)
}
function roundBtn(x,y,id,act,s=U,caption=''){
 place(x,y,s)
 oval(0,4,24,24,ink,3);oval(0,0,24,24,grad(-24,22,'#1c9a9c','#11405a'),3.5)
 oval(0,0,20.5,20.5,null,1.6,'#8fe6d3aa');icon(id)
 if(caption)label(caption,0,43,17,white,4)
 back();area(x,y+(caption?8:0)*s,58*s,(caption?80:54)*s,act)
}
function balance(){
 let s=uiScale(),x=L+24*s,y=T+32*s
 place(x,y,s);box(-9,-16,88,32,14,'#102737ca',2.5,ink);coin(4,0,19,-.12)
 label(state.coins,50,1,20,white,0,ink,48);back()
}
function levelProgress(){
 const floor=xpForLevel[state.level-1],ceiling=xpForLevel[state.level]||xpForLevel[4]
 return {floor,ceiling,progress:state.level===5?1:(state.xp-floor)/(ceiling-floor)}
}
function levelMeter(q,celebrating=false,showLevel=false){
 const {floor,ceiling,progress}=levelProgress(),x=R-42*q,top=T+72*q
 place(x,top+86*q,q)
 box(-38,-86,76,172,18,'#102137ed',2.5,celebrating?gold:'#8fe6d3')
 label(showLevel?'УРОВЕНЬ':'ОПЫТ',0,-66,14,white,2,ink,68)
 label(showLevel?state.level:state.xp+' XP',0,-46,showLevel?24:16,gold,2,ink,68)
 box(-11,-32,22,72,11,'#071322',1.5,white)
 if(progress>0)box(-7,39-68*progress,14,68*progress,7,'#83ef83')
 label(state.level===5?'MAX':(state.xp-floor)+'/'+(ceiling-floor)+' XP',0,59,13,white,1,ink,70)
 back()
}
function sound(){state.sound=!state.sound;save();note(740)}
function motes(){
 for(let i=0;i<42;i++){
  let x=(i*.618034%1)*W+9*sin(i+now),y=H-((i*129.1+now*(6+i%10))%H),r=U*(1.4+i%4*.6)
  place(x,y);fade(.57+.36*sin(i+now*2));oval(0,0,r,r,'#fff78b');back()
 }
}
const tasks=[['hits',15,'Попади по 15 шляпам',12,20],['chain',8,'Собери комбо ×8',20,30],['bosses',3,'Одолей 3 боссов',35,40]]
function menu(){
 const h=B-T,w=R-L,x=L+w*(land?.281:.5),f=land?1.10:.83,q=uiScale(),compact=land&&U<.7,
       menuScale=compact?q:U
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
 logo(land?x:L+w*.41,T+h*(compact ? .26 : land ? .309 : .185),U*(compact ? .85 : land ? .92 : .68))
 const y=T+h*(compact ? .565 : land ? .63 : .772)
 if(state.best>0){
   place(x,compact?y+54*q:y-61*U,compact?q*.72:U);box(-91,-15,182,32,16,'#102137dc');place(-67,1,.71);icon('cup');back()
   label('Рекорд  '+state.best,13,2,18);back()
 }
 button(x,y,244,'ИГРАТЬ',start,true,menuScale*(1+.012*sin(4*now)),true)
 let n=T+h*(compact ? .85 : land ? .831 : .9)
 roundBtn(x-105*menuScale,n,'skin',()=>{mode='shop';viewSkin=state.skin},q,'Шляпки')
 roundBtn(x,n,'tasks',()=>mode='tasks',q,'Задания')
 roundBtn(x+105*menuScale,n,'?',()=>mode='help',q,'Правила')
 if(tasks.some(([k,v],i)=>state[k]>=v&&!state.claimed.includes(i)))oval(x+19*menuScale,n-18*menuScale,7*menuScale,7*menuScale,'#ff453a',2,white)
 balance();roundBtn(R-34*q,T+34*q,'sound',sound,q);levelMeter(q,false,true)
}

// Each approach is measured in hat radii, independent of screen size.
function start(){
 mode='play';beat=0;nextBeat=0
 game={score:0,coins:0,hp:3,chain:0,record:state.best,best:0,hits:0,boss:0,phase:'fly',sparks:[],fireworks:[],flash:0,bossBanner:0,bossAward:0,text:'',pop:0,shake:0,run:0,train:state.hits===0,xp:0}
 wave();note(392);note(587,.15,'triangle',.13,.07)
}
function wave(){
 let g=game
 if(g.hits%12===9&&!g.boss)g.boss=3
 g.phase='fly';g.t=0;g.p=0
 g.speed=2.65+Math.min(3.9,g.hits*.112)+Math.random()*.35
 g.sec=(g.hits===0?1.46:Math.max(.69,1.21-g.hits*.019))*(.91+Math.random()*.22)
 g.dir=g.hits<3?1:Math.random()<.42?-1:1
 g.dist=g.speed;g.offset=0
}
function slam(){
 let g=game
 if(g.phase!=='fly'||g.t<.15)return
 g.phase='drop';g.from=flight(g);g.t=0;g.train=false
 note(620,.105,'triangle',.128,0,105)
}
function flight(g){return 1-(1-Math.min(1,g.t/(g.sec*.77)))**2+.039*sin(g.t*7)}
function launchFireworks(g){
 const colors=[gold,white,'#ff577d','#8cff6a','#55dcff']
 g.fireworks=[]
 for(let burst=0;burst<8;burst++){
  let x=L+(R-L)*(.08+burst*.12),y=T+(B-T)*(.12+Math.random()*.28)
  for(let i=0;i<36;i++){
   let angle=Math.random()*PI*2,speed=70+Math.random()*150
   g.fireworks.push({x,y,dx:speed*cos(angle),dy:speed*sin(angle)-22,age:0,life:1+Math.random()*.45,size:2+Math.random()*3,spin:(Math.random()-.5)*8,confetti:Math.random()<.72,c:colors[(i+burst)%colors.length]})
  }
 }
}
function impact(){
 let g=game
 g.phase='hit';g.t=0;g.pop=.63
 g.ok=abs(g.dist)<=1.05
 const perf=abs(g.dist)<.36
 g.shake=g.ok?perf?9:5:7
 if(g.ok){
  g.hits++;state.hits++;g.chain++;g.best=Math.max(g.chain,g.best);state.chain=Math.max(g.best,state.chain)
  let king=g.boss===1
  if(g.boss){g.boss--;if(king)state.bosses++}
  let pts=(king?100:perf?25:10)*Math.min(10,g.chain),cash=king?8:perf?2:1
  let xpBefore=state.xp
  gainXP((perf?5:1)+(king?120:0))
  if(king){g.bossAward=state.xp-xpBefore;g.bossBanner=3;g.flash=.3;launchFireworks(g)}
  g.score+=pts;g.coins+=cash;state.coins+=cash;state.best=Math.max(state.best,g.score)
  g.text=(king?'Босс пройден!':perf?'В яблочко!':'Бум!')+'  +'+pts
  note(130,.18,'sine',.25,0,42);let key=440*2**(Math.min(12,g.chain)/12)
  note(key,.16,'triangle',.18,.03);if(perf||king)note(key*1.5,.25,'sine',.09,.12)
  if(king){note(1046,.25,'triangle',.18,.25);g.hp=Math.min(3,g.hp+1)}
  native('impact',perf?'heavy':'light')
 }else{
  g.hp--;g.chain=0;g.text=g.dist>0?'Рановато!':'Поздно!'
  note(210,.32,'triangle',.16,0,65);native('impact','miss')
 }
 for(let i=0;i<24;i++){
   let ang=Math.random()*PI*2,power=80+Math.random()*245
   g.sparks.push({x:0,y:0,dx:power*cos(ang),dy:power*sin(ang)-145,age:0,c:g.ok?[white,gold,'#ff8153','#fcff92'][i%4]:'#ff714c',size:3+Math.random()*10})
 }
 save()
}
function advance(dt){
 let g=game;g.run+=dt;g.t+=dt;g.pop=Math.max(0,g.pop-dt);g.shake*=Math.exp(-14*dt)
 g.sparks=g.sparks.filter(p=>{p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=615*dt;p.age+=dt;return p.age<.57})
 g.flash=Math.max(0,g.flash-dt);g.bossBanner=Math.max(0,g.bossBanner-dt)
 g.fireworks=g.fireworks.filter(p=>{p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=220*dt;p.age+=dt;return p.age<p.life})
 if(g.phase==='fly'){
    g.dist=g.speed*(1-g.t/g.sec)
    if(g.train&&g.dist<=0){g.t=g.sec;g.dist=0}
    if(g.dist< -1.32){g.from=flight(g);g.t=0;g.phase='drop'}
 }else if(g.phase==='drop'){
    if(g.t>=.115)impact()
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
function bossToast(g,q,bot){
 let w=Math.min(320*q,R-L-24*q),h=72*q,y=Math.min(bot,B-38*q)
 place(W/2,y,q)
 box(-w/(2*q),-h/(2*q),w/q,h/q,h/(3*q),'#102137f2',2.5,'#ffdf55')
 label('БОСС ПРОЙДЕН!',0,-13,19,gold,2,ink,w/q-20)
 label('+'+g.bossAward+' XP',0,13,16,white,1.5,ink,w/q-20)
 back()
}
function gameFrame(){
 let g=game,x=W/2,u=Math.min(W/386,(B-T)/625),q=Math.max(.95,U),
     y=H*.78+(u<.7?20*q:0)-15*u,
     scale=(g.boss? .79:.58)*u,r=scale*71,hat=y-193*scale,
     ready=abs(g.dist)<=1.05,perfect=abs(g.dist)<.36,mark=ready?'#abff37':white,
     h=g.phase==='fly'?flight(g):g.phase==='drop'?g.from*(1-Math.min(1,g.t/.115)**2):0
 let ceiling=T+(B-T)*(u<.7 ? .47 : u<.95 ? .4 : .43),
     fy=hat-(g.boss?35:0)*scale,hy=fy-(fy-ceiling)*h,
    hx=x+r*g.dir*g.dist,hit=g.phase==='hit'
 if(hit&&!g.ok)hy=y
 if(hit&&g.ok)hy+=scale*85*sin(Math.min(1,g.t/.185)*PI)
 place(sin(now*157)*u*g.shake,cos(now*197)*u*g.shake)
 if(g.boss){ctx.fillStyle='#80026736';ctx.fillRect(0,0,W,H)}
 
 place(x,fy,u)
 if(!hit){
  ctx.fillStyle=grad(-150,0,'#ffffaa00',ready?'#daff5385':'#ffffff41');ctx.fillRect(-r/u,-150,r*2/u,150)
  oval(0,0,r/u+5,9,null,4,mark)
  for(let i=0;i<3;i++){place(0,-54+i*15+(g.run*40%15),1);fade(.4+i*.26);paint('M-12 -6 L0 1L12 -6',null,5,mark);back()}
 }
 back()
 oval(hx,y,84*scale,10*scale,'#27242572')
 let squish=hit&&g.ok?sin(PI*Math.min(1,g.t/.185)):0
 if(g.dir===-1)place(hx,hat+squish*scale*106,-1,0,1);else place(hx,hat+squish*scale*106)
 tracker(0,0,scale,0,g.run*1.08,!!g.boss||g.hits>0&&g.hits%12===0&&hit&&g.ok,squish,ready)
 back()
 if(g.phase==='drop'){
  place(x,hy,u);paint('M-38 -52L-20 -165L-12 -118L3 -198L23 -107L39 -156L36 -32', '#ffff95cb');back()
 }
 if(ready&&!hit)glow(x,hy-45*u,96*u,'#fbff72cf')
 const heroY=hy-46*u
 const hudQ=u<.7 ? .68 : q,levelY=Math.max(T+82*hudQ+21*q,heroY-64*u-22*q)
 for(let p of g.sparks){place(x+p.x*u,fy+p.y*u,u);fade(1-p.age/.57);star(0,0,p.size,p.c,p.age*8,1,ink,5,.55);back()}
 hero(x,heroY,.5*u,hit?.07:sin(g.run*5)*.11,g.run,state.skin,1-squish*.16,hit&&!g.ok?1:0)
 back()
 if(g.flash>0){ctx.fillStyle='rgba(255,255,255,'+(.58*g.flash/.3)+')';ctx.fillRect(0,0,W,H)}
 for(let p of g.fireworks){
  place(p.x,p.y,1,p.age*p.spin);fade(1-p.age/p.life)
  if(p.confetti)box(-p.size*q/2,-p.size*q,p.size*q,p.size*q*2,1,p.c)
  else star(0,0,p.size*q,p.c,p.age*8,1,ink,5,.5)
  back()
 }
 place(x,levelY,q);box(-76,-19,152,38,19,'#102137ee',2,'#f4d94d')
 label('УРОВЕНЬ '+state.level,0,1,18,white,2,ink,132);back()
 if(g.pop>0&&!g.bossBanner)label(g.text,x,T+(B-T)*.21-(.63-g.pop)*40*q,25*q,g.ok?gold:'#ff9d87',6*q,ink,W*.87)
 for(let i=0;i<3;i++)heart(L+(27+i*34)*hudQ,T+32*hudQ,.79*hudQ,g.hp>i)
 label(g.score,x,T+37*hudQ,42*hudQ,white,8*hudQ)
 if(g.chain>1)label('КОМБО ×'+g.chain,x,T+80*hudQ,20*hudQ,gold,5*hudQ)
 roundBtn(R-35*q,T+35*q,'pause',pause,q)
 let bot=H*.78+(B-H*.78)*.51
 if(g.boss){label('БОСС   '+g.boss+' / 3',x,bot-31*q,20*q,'#ffb6cf',4*q)}
 let txt=hit?(g.ok?'Ещё!':'Попробуй снова'):ready?(perfect?'БЕЙ!':'ЖМИ!'):g.hits<3?'Жми, когда шляпа под тобой':'Поймай момент'
 if(g.bossBanner>0)bossToast(g,q,bot)
 else{
  let w=Math.min((ready&&!hit?171:333)*q,R-L-32*q)
  box(x-w/2,bot-22*q,w,44*q,21*q,ready&&!hit?'#ccfc4f':'#101b36dc',3*q,ink)
  label(txt,x,bot+2*q,(ready&&!hit?27:18)*q,ready&&!hit?ink:white,0,ink,w-16*q)
  if(g.hits>=3&&!g.boss)label('До босса  '+(9-g.hits%12),x,bot-49*q,16*q,white,4*q)
 }
 levelMeter(q,g.bossBanner>0)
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
 let title={tasks:'Задания',shop:'Шляпки',help:'Как играть',pause:'Пауза',over:game&&game.score>game.record?'Новый рекорд!':'Игра окончена'}[mode]
 label(title,0,-184,31,gold,6,ink,288)
 back()
 const btn=(yy,t,f,p=false,w=257)=>button(x,y+s*yy,w,t,f,p,s)
 const tag=(txt,yy,sz=20,c=white)=>label(txt,x,y+s*yy,sz*s,c,0,ink,304*s)
 if(mode==='over'){
  tag(game.score,-101,57)
  tag('Рекорд  '+state.best,-47,21,gold)
  tag('Комбо ×'+game.best+'     Монеты +'+game.coins,-10,19)
  tag('Опыт +'+game.xp+' XP',22,19,gold)
  btn(69,'ЕЩЁ РАЗ',start,true);btn(143,copied||'Поделиться',share,false,214)
  tag('В меню',200,19);area(x,y+s*200,166*s,44*s,home)
 }else if(mode==='pause'){
  tag('Счёт  '+game.score,-101,27)
  btn(-25,'ДАЛЬШЕ',()=>mode='play',true)
  btn(61,state.sound?'Звук включён':'Звук выключен',sound)
  btn(147,'В меню',home)
 }else if(mode==='help'){
  hero(x,y-66*s,.41*s,.1,now,state.skin)
  tag('Гриб сам летит вверх.',9)
  tag('Когда шляпа под тобой,',39)
  tag('коснись экрана для удара.',68)
  tag('Попади в центр для бонуса.',108,18,gold)
  btn(171,'ИГРАТЬ',start,true)
 }else if(mode==='shop'){
  let [n,price]=caps[viewSkin],owned=state.owned.includes(viewSkin)
  hero(x,y-35*s+sin(now*3)*6*s,.72*s,.08,now,viewSkin)
  roundBtn(x-128*s,y-49*s,'‹',()=>viewSkin=(viewSkin+caps.length-1)%caps.length,s)
  roundBtn(x+128*s,y-49*s,'›',()=>viewSkin=(viewSkin+1)%caps.length,s)
  tag(n,55,26)
  tag('Монеты   '+state.coins,94,19,gold)
  btn(161,owned?state.skin===viewSkin?'НАДЕТО':'НАДЕТЬ':state.coins>=price?'КУПИТЬ ЗА '+price:'Нужно '+price+' монет',()=>{
    if(!owned){if(state.coins<price){note(130);return}state.coins-=price;state.owned.push(viewSkin)}
    state.skin=viewSkin;save();home()
  },owned||state.coins>=price,279)
 }else if(mode==='tasks'){
  tasks.forEach(([key,goal,txt,prize,xp],i)=>{
    let yy=-119+i*98,earned=state.claimed.includes(i),ready=state[key]>=goal
    tag(txt,yy,19)
    if(ready&&!earned)btn(yy+39,'Забрать  +'+prize+' монет, '+xp+' XP',()=>{state.claimed.push(i);state.coins+=prize;gainXP(xp);save();note(1046)},false,270)
    else tag(earned?'Получено  +'+prize+' монет · +'+xp+' XP':state[key]+' / '+goal+' · +'+prize+' монет · +'+xp+' XP',yy+34,16,gold)
  })
  tag('Монеты  '+state.coins,177,20)
 }
 if(!['pause','over'].includes(mode))roundBtn(x+153*s,y-213*s,'×',home,s)
}
function render(){
 zones=[];ctx.drawImage(sky,0,0,W,H);motes()
 if(mode==='menu')menu()
 else if(mode==='play')gameFrame()
 else panel()
}
function frame(ms){
 const dt=Math.min(.05,(ms-last)/1000);last=ms;now+=dt
 if(mode==='play'){advance(dt);music()}
 if(mode!=='over')copied=''
 render();requestAnimationFrame(frame)
}
function target(x,y){return zones.find(z=>abs(x-z.x)<=z.w/2&&abs(y-z.y)<=z.h/2)}
canvas.addEventListener('pointerdown',e=>{
 e.preventDefault();if(!e.isPrimary||e.button>0)return
 unlock();const z=target(e.clientX,e.clientY)
 if(z){note(554,.09,'triangle');z.act();render()}
 else if(mode==='play')slam()
})
canvas.addEventListener('pointermove',e=>canvas.style.cursor=mode==='play'||target(e.clientX,e.clientY)?'pointer':'default')
window.addEventListener('keydown',e=>{
 if(e.repeat)return
 if(e.code==='Escape'||e.code==='KeyP'){if(mode==='pause')mode='play';else if(mode==='play')pause();else home()}
 if(e.code==='Space'||e.code==='Enter'){e.preventDefault();unlock();if(mode==='play')slam();else if(mode==='pause')mode='play';else start()}
})
window.addEventListener('resize',resize)
window.addEventListener('pagehide',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();audio?.suspend().catch(()=>{})}})
resize();requestAnimationFrame(frame)
