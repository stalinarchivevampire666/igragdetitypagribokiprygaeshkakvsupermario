/* Original vector art for Tipa Gribok. Coordinates are local to each actor. */
let ctx
const ink='#20152f', white='#fffce7', gold='#ffcf32', PI=Math.PI, sin=Math.sin,cos=Math.cos,abs=Math.abs,
    clamp=(n,l,h)=>Math.max(l,Math.min(h,n)), mix=(a,b,t)=>a+(b-a)*t
const paths=new Map()
function path(d){
  if(typeof d!=='string') return d
  let p=paths.get(d)
  if(!p){p=new Path2D(d);if(paths.size<900)paths.set(d,p)}
  return p
}
function place(x=0,y=0,s=1,a=0,sy=s){ctx.save();ctx.translate(x,y);if(a)ctx.rotate(a);ctx.scale(s,sy)}
function back(){ctx.restore()}
function paint(d,c,l=0,b=ink){
  const p=path(d)
  if(c){ctx.fillStyle=c;ctx.fill(p)}
  if(l){ctx.lineWidth=l;ctx.strokeStyle=b;ctx.stroke(p)}
  return p
}
function oval(x,y,w,h,c,l=0,b=ink,r=0){let p=new Path2D();p.ellipse(x,y,w,h,r,0,PI*2);return paint(p,c,l,b)}
function line(x,y,x2,y2,c,l){let p=new Path2D();p.moveTo(x,y);p.lineTo(x2,y2);paint(p,null,l,c)}
function box(x,y,w,h,r,c,l=0,b=ink){
  let p=new Path2D();r=Math.max(0,Math.min(r,w/2,h/2))
  p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r)
  p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath()
  return paint(p,c,l,b)
}
function grad(y,ye,...cs){let g=ctx.createLinearGradient(0,y,0,ye);cs.forEach((c,i)=>g.addColorStop(i/(cs.length-1),c));return g}
function glow(x,y,r,c){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');oval(x,y,r,r,g)}
function fade(a){ctx.globalAlpha*=clamp(a,0,1)}
function star(x,y,r,c='#fffbc0',a=0,l=0,b=ink,n=4,f=.34){
  let p=new Path2D()
  for(let i=0;i<n*2;i++){let t=PI*i/n+a,k=i%2?r*f:r;p.lineTo(x+k*sin(t),y-k*cos(t))}
  p.closePath();paint(p,c,l,b)
}
function coin(x,y,r,a=0){
  place(x,y,r/30,a)
  oval(0,0,26,30,'#f38717',3.3);oval(-3,-1,24,28,grad(-30,20,'#fff78b','#ffca21'),2.5,'#713024')
  oval(-3,-1,18,22,'#ffb300',2.4,'#e1770f')
  star(-3,0,16,'#da6717',.1,0,ink,5,.55);star(-3,-2.5,16,'#ffed68',.1,0,ink,5,.55)
  paint('M-22 -13Q-18 -26 -4 -26Q-11 -24 -22 -13','#fff')
  star(11,-22,8,white);back()
}
const caps=[
 ['Мухомор',0,'#ff5936','#fa2326','#a8072d','#ffe139','#ed760e'],
 ['Черника',25,'#88a4ff','#6452ff','#36169d','#66fddb','#09b3a8'],
 ['Лайм',50,'#c7fc37','#51c728','#0f6c43','#ff9874','#ff4039'],
 ['Жвачка',90,'#ff9fc4','#ff3f98','#ac176d','#87ffff','#3e93fa'],
 ['Затмение',145,'#69659c','#302952','#130d2e','#ffc74c','#ff5133'],
 ['Самородок',240,'#fff753','#ffb416','#ef5216','#faf1ff','#ad82ff']
]
const summerHatSkin=caps.length
caps.push(['Лето 2006',0,'#e5f4ff','#9be6ef','#5c53bd','#fff1a7','#fa79c3'])
const waveHatSkin=caps.length
caps.push(['Пойманная волна',0,'#9bffe4','#4ed2d3','#16647b','#fff49a','#f483b1'])
const levelHatStart=caps.length
caps.push(
 ['Светлячок',0,'#8bf4ac','#127c6b','#103846','#fbee63','#fb8d2a'],
 ['Громобой',0,'#71c9fc','#343cb2','#201759','#ffe855','#ff732d'],
 ['Полярное сияние',0,'#8973f5','#392681','#170c48','#6ff9e1','#2387d1'],
 ['Лесной король',0,'#ff7583','#b31645','#540c32','#ffdd62','#e56b12']
)
const hatLevels=[2,10,25,50]
const hatLevel=i=>hatLevels[i-levelHatStart]||0
const isCollectibleHat=i=>i===summerHatSkin||i===waveHatSkin||hatLevel(i)>0
function drawLevelHat(level,t){
  if(level===2){
    for(const [x,y] of [[-83,-22],[-52,-55],[-16,-88],[10,-39],[48,-69],[75,-31]]){
      const r=7+2*sin(t*3+x)
      glow(x,y,3*r,'#ffea49cf')
      oval(x,y,r,r,'#fffc97',2,'#fffde3')
      oval(x-5,y-9,6,3,'#c5fff6',0,ink,.6);oval(x+5,y-9,6,3,'#c5fff6',0,ink,-.6)
    }
  }else if(level===3){
    for(const x of [-75,-40,40,75])line(x,-80,x*.85,-14,'#619dfe',6)
    paint('M-4 -110L-34 -55H-9L-21 -15L35 -76H8L30 -110Z',gold,5,ink)
    paint('M-1 -103L-23 -62H-8L14 -103Z',white)
  }else if(level===4){
    for(const [dy,c] of [[0,'#50e3bb'],[12,'#80fff3'],[24,'#db8dff']]){
      place(0,dy+3*sin(t*2+dy))
      paint('M-114 -61Q-72 -94 -37 -70T28 -75T112 -53',null,10,c);back()
    }
    for(const [x,y] of [[-77,-29],[-31,-97],[14,-36],[42,-59],[76,-29]])star(x,y,8+2*sin(t*3+x),white,.2,0,ink,4,.3)
  }else if(level===5){
    paint('M-115 -6Q-9 -51 116 -14',null,11,gold)
    paint('M-46 -84L-21 -65L0 -101L21 -65L46 -84L34 -40H-34Z',gold,5,ink)
    for(const x of [-46,0,46])oval(x,x===0?-101:-84,6,6,'#fff183',3,ink)
    paint('M0 -76L11 -61L0 -48L-11 -61Z','#45f4e6',3,ink)
    for(const x of [-73,73])star(x,-48,14,white,t*.7,0,ink,4,.32)
  }
}
function boot(x,y,a,s=1){
  place(x,y,s,a)
  paint('M-14 -14Q1 -22 13 -12L14 0C39 0 42 27 22 30L-11 30Q-20 27 -17 13Z','#362039',5)
  paint('M-14 19Q7 24 31 16L30 24Q23 31 -12 28Z','#9b4c42',3)
  oval(19,8,7,3,'#875569',0,ink,-.22);back()
}
function hand(x,y,s,a){
  place(x,y,s,a)
  paint('M-16 7Q-19 -5 -11 -11Q-9 -24 3 -20Q9 -23 15 -16Q24 -14 22 -2Q29 8 12 16Q-9 24 -16 7Z','#36203d',4)
  paint('M-15 0Q-12 -13 -3 -12Q4 -9 2 -4L-4 0M9 -19L11 -14M18 -14L18 -9',null,3)
  oval(1,-15,6,2.7,'#78506c',0,ink,-.23);back()
}
// Hero has articulated limbs, a wind-driven scarf and a springy cap.
function hero(x,y,s,a,t,skin=0,squash=1,face=0){
  const [, ,light,red,shade,cloth,fold]=caps[skin], w=sin(t*9)*5
  place(x,y,s,a,s*squash)
  place(-29,13,1,-.09+w*.012)
  paint('M8 28Q-43 50 -100 25L-73 20L-96 2Q-53 24 0 3Z',fold,5)
  paint('M11 24C-37 47 -64 0 -115 15L-97 -2L-119 -20C-65 -32 -54 8 10 5Z',cloth,5)
  paint('M-103 -15 Q-80 -21 -57 -5L-93 -9Z','#fff7a4');paint('M-50 8Q-12 22 0 11L-6 28Z',fold)
  back()
  place(-26,44,1,.65+w*.022)
  line(0,0,-12,28,ink,17);place(-13,25,-.83,.24,.83);boot(0,0,0);back();back()
  line(15,49,39,68,ink,18);boot(42,63,-.43+w*.01,1.02)
  line(-30,26,-67,12,ink,18);hand(-70,9,-1.04,-.35+w*.03)
  line(35,25,67,-5,ink,18);hand(70,-7,1.04,.28-w*.03)
  paint('M-32 16Q-49 61 -6 65Q39 70 36 31L24 0Z',grad(25,70,'#ffe9a9','#ee9954'),5)
  paint('M-39 16Q3 31 41 13Q48 23 38 32Q8 51 -37 32Q-50 26 -39 16Z',cloth,4.7)
  paint('M0 37Q25 37 39 23Q34 34 16 37',fold)
  paint('M-59 -47Q-71 21 -20 27Q32 37 48 10Q58 -13 45 -48Z',grad(-35,24,'#ed9848','#ffe6ab','#fff5cd'),5)
  oval(-34,4,11,5,'#ff9870');oval(37,3,7,4,'#ff9870')
  if(face===1){
    paint('M-29 -14L-13 -6L-27 0 M30 -15L18 -8L33 -1',null,5.3)
    oval(4,10,7,9,ink)
  }else{
    oval(-18,-11,7,14,ink,0,ink,-.24);oval(26,-12,6,13,ink,0,ink,.2)
    oval(-20,-16,2.7,3.8,'#fff');oval(24,-17,2,3,'#fff')
    if(face!==2)paint('M-32 -28Q-18 -26 -7 -16M15 -17Q21 -26 37 -30',null,6)
    paint('M-10 5Q6 10 22 0Q18 20 4 20Q-5 19 -10 5Z',ink,2.8)
    paint('M-3 15Q6 9 13 14Q6 22 -3 15','#fb5a61')
    paint('M9 7L15 5L13 11Z',white)
  }
  place(-4,-38,1,-.055+w*.003)
  paint('M-110 1C-117 -29 -82 -111 -18 -116C54 -124 108 -54 111 -11C118 38 63 22 32 9C-9 -4 -44 20 -79 20Q-104 20 -110 1Z','#bc4431',6)
  paint('M-103 6Q-75 -29 56 -17L103 -3Q116 35 35 7Q-4 -5 -56 15Q-97 27 -103 6Z','#ffba7d',4.7)
  paint('M-87 11L-64 4M-68 14L-55 5M75 5L92 13M65 9L75 15',null,3.3,'#c26349')
  let cap='M-109 3C-121 -33 -78 -116 -16 -119C42 -128 106 -72 111 -16Q114 12 87 8C32 -12 -18 -15 -73 6Q-100 16 -109 3Z'
  place()
  ctx.clip(paint(cap,grad(-116,8,light,red,red,shade)))
  paint('M-103 -18Q-84 -4 -63 -13Q-31 -26 27 -29Q88 -32 88 -73L124 -23L116 39L-120 44Z',shade+'88')
  if(hatLevel(skin))drawLevelHat(skin-levelHatStart+2,t)
  else if(skin===summerHatSkin){
    for(const [y,c] of [[-106,'#ff6396'],[-89,'#ffcc54'],[-72,'#79e59a'],[-55,'#66d8ff']])
      paint(`M-92 ${y+12}Q-30 ${y-25} 79 ${y+5}`,null,8,c)
    oval(-3,-66,31,31,'#eff7ff',3,'#6354b0')
    oval(-3,-66,9,9,'#9284d0',2,'#6354b0')
    paint('M-26 -84Q-7 -101 18 -83',null,4,white)
    ctx.save();ctx.font='700 18px Game, Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#50418f';ctx.fillText('Лето 2006',-4,-38);ctx.restore()
  }else if(skin===waveHatSkin){
    paint('M-105 -43Q-75 -76 -44 -43T18 -43T82 -43',null,12,'#efffff')
    paint('M-110 -22Q-79 -55 -48 -22T14 -22T78 -22',null,10,'#fbfff0')
    paint('M-103 -1Q-72 -34 -41 -1T21 -1T85 -1',null,8,'#fff1a5')
    for(const [x,y] of [[-72,-90],[54,-91],[69,-56],[-48,-59]])star(x,y,7,white,.2,0,ink,4,.4)
  }else{
    const spot=skin===4?'#ffe16a':white
    for(const [x,y,rx,ry,r] of [[-89,-51,12,24,.52],[-41,-91,24,14,-.38],[-38,-40,15,12,-.2],[15,-70,27,25,.1],[60,-100,18,11,.72],[79,-37,17,22,-.43],[49,-25,6,5,.2],[-8,-105,6,5,.1]]){
      if(skin===4 || skin===5)star(x,y,rx*1.17,spot,r,0,ink,skin===5?5:4,.42)
      else oval(x,y,rx,ry,spot,0,ink,r)
    }
  }
  paint('M-87 -63Q-45 -134 37 -103Q-35 -116 -87 -63','#ffffff99')
  oval(-59,-79,19,6,'#ffffffaa',0,ink,-.7);oval(-75,-61,5,4,'#ffffffaa')
  back()
  paint(cap,null,6);back();back()
}
function tracker(x,y,s,a,t,boss=false,hit=0,panic=false){
  place(x,y,s,a,s*(1-hit*.55))
  const k=sin(t*12), jacket=boss?'#7746b2':'#167267', rim=boss?'#f1832c':'#5aae59', brim=boss?'#c23947':'#237055'
  // origin is at the crown, facing left
  for(let i of [1,-1]){
    place(8+i*12,140,1,i*k*.85)
    line(0,-6,0,24,ink,24);line(0,-6,0,24,'#554165',16)
    place(0,24,-.88,.1,.9);boot(0,0,0);back();back()
  }
  place(45,99,1,.35+k*.09)
  box(-9,-16,42,61,13,'#a24e28',5);box(-13,-17,49,17,6,'#e59236',4)
  line(-3,14,24,14,'#713429',4);line(-3,26,24,26,'#713429',4);back()
  line(3,104,-55,110+k*24,ink,28);line(3,104,-55,110+k*24,jacket,19);hand(-59,110+k*24,-.8,-1)
  paint('M-23 74Q23 61 39 85L47 143Q6 156 -31 139Z',jacket,5)
  paint('M-30 118Q4 132 45 119L47 135Q9 148 -31 133Z','#703633',4);box(-19,123,20,16,2,gold,3)
  place(0,0,1,panic?.12:0)
  paint('M-44 36Q-73 55 -65 86L-73 100L-57 96Q-57 119 -20 127L-26 117Q5 129 39 101L28 101Q74 73 43 23Z',grad(27,128,'#ffba3d','#ec6823','#a13430'),5)
  paint('M-40 22C-56 34 -61 75 -33 81Q24 93 38 54Q40 14 -40 22Z','#ffb476',4)
  oval(39,61,13,14,'#ff9663',4);paint('M34 65Q39 51 45 62',null,3)
  for(const i of [-1,1]){
    let ex=-19+i*17
    if(hit>.1)paint(i===1?'M-9 43L6 60M6 43L-9 60':'M-43 43L-29 60M-29 43L-43 60',null,4.5)
    else{
      oval(ex,53,16,panic?21:17,white,3.8)
      oval(ex-(panic?1:6),panic?43:53,5,9,ink)
    }
  }
  if(!panic && hit<.1)paint('M-52 36L-25 46M-13 46L13 33',null,6)
  paint('M-28 79C-14 72 7 76 9 91Q9 106 -13 101Q-35 92 -28 79Z',ink,3)
  paint('M-12 97Q-8 84 5 94Q1 102 -12 97','#f87c78')
  paint('M-22 81L-5 80L-8 87L-24 86Z',white)
  oval(-32,69,21,12,'#fc7b51',3.8,ink,-.1);oval(-39,65,8,3,'#ffd797')
  paint('M-56 83L-52 92L-46 90M-38 103L-29 109M17 86L20 79L27 82',null,3,'#b94627')
  place(0,0,1,.055)
  paint('M-49 17C-50 -7 -36 -3 -21 -1Q2 1 11 -3Q36 -10 45 27L-49 33Z',rim,5)
  paint('M-50 11L44 9L47 21L-49 28Z','#71413b',4)
  paint('M-73 34Q-75 22 -46 19Q11 10 60 17Q76 18 67 31Q59 45 32 38Q7 27 -52 39Q-72 44 -73 34Z',brim,5)
  paint('M-68 31Q-52 21 6 22Q-42 26 -68 31', '#9fd45c')
  if(boss){
    paint('M-39 15L-54 -27L-19 -12L-3 -45L17 -13L45 -33L35 11Z',grad(-37,17,'#ffff94','#ffaf16'),5)
    star(-3,-5,13,'#ff473b',0,2.5)
  }else{
    paint('M27 13Q17 -21 54 -38L52 -20L45 -13L52 -14Q49 5 27 13Z','#ffc332',4)
    line(24,16,43,-18,ink,3)
  }
  back();back()
  let ax=47+19*cos(t*12),ay=111-27*k
  line(30,99,ax,ay,ink,30);line(30,99,ax,ay,jacket,20);hand(ax+3,ay,1,-1.1-k*.7);back()
}
function sleepyTurtle(x,y,s,phase=0){
  const tuck=clamp((phase-.58)/.24,0,1),lift=phase<.58?sin(phase/.58*PI)*.65:0
  place(x,y,s)
  oval(-30,23,19,10,'#55946a',3,ink)
  place(29,22,1,-lift);paint('M-8 -3Q7 -4 13 5L8 16Q2 19 -8 12Z','#68ac7b',3);back()
  oval(0,2,68,47,'#49715d',4)
  paint('M-29 1Q-20 -26 6 -26Q31 -24 33 2Q24 27 -3 25Q-26 20 -29 1Z','#7eaa74',3)
  paint('M-12 -14L1 -24L15 -13L12 3L-2 10L-17 1Z','#91bf83',2,'#456c5a')
  paint('M-24 7L-17 1L-14 17L-23 13M12 3L25 -2L23 14L10 19',null,3,'#456c5a')
  let headX=33-tuck*11,headY=-9+tuck*17
  place(headX,headY,1-tuck*.58)
  oval(0,0,27,24,'#77bd83',4)
  paint('M-11 0Q-2 -4 8 0',null,2.4,'#35644b')
  oval(-1,7,2,2,ink)
  paint('M-22 -13Q-18 -38 2 -37Q21 -35 24 -13',null,7,'#48365f')
  oval(-19,-8,8,13,'#c47ce0',3,'#503a68')
  oval(20,-8,8,13,'#c47ce0',3,'#503a68')
  paint('M-13 -2Q-8 -7 -3 -2M5 -2Q10 -7 15 -2',null,2.5,ink)
  back()
  if(phase>.45){star(49,-39,8,'#ffe56b',phase*3);star(60,-49,5,white,phase*2)}
  back()
}

function enemyCrest(x,y,s,enemy){
 place(x,y,s)
 const c=enemy.color
 if(enemy.shape==='decoy'){
  paint('M-56 13L-46 -23L-28 -27L-11 -64L15 -48L40 -49L54 10Z','#b0a5a7',6)
  paint('M-30 0Q0 -28 33 0',null,5,c)
 }else if(enemy.shape==='miner'){
  paint('M-55 -2L-43 -42Q0 -67 42 -40L53 1Z',c,6)
  box(-12,-41,24,23,5,'#ffe898',4)
 }else if(enemy.shape==='watch'){
  paint('M-59 4L-57 -30L-37 -47L-16 -31L12 -31L33 -53L55 -26L57 4Z',c,6)
  paint('M-43 -10L-16 -13M11 -13L42 -10',null,5,'#6b4538')
 }else if(enemy.shape==='moss'){
  paint('M-75 15L-54 -39L-36 -13L-17 -61L0 -17L24 -53L40 -10L65 -37L74 16Z',c,6)
  oval(-29,-4,11,8,'#688646',3);oval(22,-15,11,7,'#688646',3)
 }else if(enemy.shape==='ember'){
  paint('M-67 14L-58 -30L-31 -22L-20 -52L8 -19L32 -43L63 -26L69 15Z','#553344',6)
  paint('M-51 6L-30 -9L-9 1L12 -19L36 2L62 -13',null,7,c)
 }else if(enemy.shape==='crown'){
  paint('M-72 16L-73 -39L-42 -18L-29 -63L-5 -31L17 -69L38 -23L67 -54L75 17Z',c,7)
  star(-3,-15,15,'#f7e9ff',0,3,ink,4,.52)
 }else if(enemy.shape==='moon'){
  paint('M-65 13L-57 -41L-35 -57L-13 -24Q16 -25 34 -63L58 -50L68 14Z',c,7)
  paint('M9 -32C-15 -45 -23 -15 -7 -5C9 5 23 -12 21 -23C15 -10 5 -15 9 -32Z','#f6f6c4',3)
 }
 back()
}

// Menu illustrations share the same canvas, actors and palette as a run.
function menuHeading(title){
  for(const side of [-1,1]){
    place(130*side,-202,side,0,1)
    leaf(-4,1,.62,.22);leaf(1,0,.56,1.02,'#cff452','#71bf33')
    paint('M-25 -9L31 -9L21 5L30 21L-20 18Z','#e86b29',3)
    back()
  }
  box(-135,-232,270,57,25,'#843832',4)
  box(-135,-236,270,55,24,grad(-235,-180,'#fff688','#ffca32','#ff9827'),4)
  box(-130,-231,260,44,20,null,2,'#ffec87')
  for(const side of [-1,1])star(115*side,-208,8,'#fffbd9',.2,1.5,'#c06612')
  label(title,0,-205,28,'#ffefa0',0,ink,205)
  label(title,0,-208,28,ink,0,ink,205)
}
function menuIcon(id,x,y,scale=1){
  place(x,y,scale)
  if(id==='lock'){
    box(-8,-15,16,19,8,null,5,ink);box(-8,-15,16,19,8,null,2.6,'#b3e4ee')
    box(-13,-5,26,20,5,gold,2.6);oval(0,3,3,3,ink);line(0,3,0,9,ink,3)
  }else if(id==='pager'){
    box(-17,-12,34,24,5,'#6b75bb',2.4)
    box(-13,-8,26,11,2,'#b1fd93',1.8);line(-9,-3,6,-3,'#377b62',2)
    oval(9,7,2,2,gold);oval(2,7,2,2,'#ff7258')
  }else if(id==='heart')heart(0,0,.85,true)
  else if(id==='none')icon('skin')
  else icon(id)
  back()
}
function menuScene(x,y,s,kind,t,skin=0){
  place(x,y,s)
  const dusk=['compass','fork','beacon','quest','clock','trail'].includes(kind)
  box(-151,-55,302,114,20,'#081e35',3)
  const frame=box(-151,-58,302,112,20,dusk?grad(-58,54,'#273778','#764ba1','#f89c79'):grad(-58,54,'#16899d','#76dcd0','#d3f795'))
  place();ctx.clip(frame)
  const sunX=dusk?88:-89
  glow(sunX,-29,51,'#fff7b2ac');oval(sunX,-29,15,15,dusk?'#ffebc5':'#fff890')
  if(dusk)oval(sunX-6,-33,13,13,'#49448b')
  for(let i=0;i<11;i++){
    const dx=i*29-145,dy=11+14*sin(i*3.7)
    oval(dx,dy+25,34,33,dusk?'#453579':'#36ad86')
    place(dx,dy,.55+.23*cos(i*2))
    paint('M-5 50V0L-26 7L-10 -14L-19 -9L0 -47L19 -9L11 -14L27 7L5 0V50Z',dusk?'#32265e':'#16796c')
    back()
    star(dx,-33+10*sin(i*7+t),2.7+sin(t*3+i),white,.18)
  }
  oval(0,80,265,54,dusk?'#272456':'#116059')
  oval(0,74,222,48,dusk?'#8a6cd4':'#81d943',2,dusk?'#dca0fc':'#dfff7a')
  for(const side of [-1,1]){
    place(side*107,51,side,0,1)
    for(let i=0;i<5;i++)leaf(i*9,2,.37+i*.065,-.95+i*.38,dusk?'#7076c7':'#47b568',dusk?'#434589':'#0a7960')
    back()
  }
  oval(0,37,62,7,'#162a4355')
  const bob=sin(t*3)*3,phase=(t%2.6)/2.6
  if(kind==='hat'){
    glow(0,-5,69,'#fffcaeac')
    hero(0,9+bob,.37,.09*sin(t*3),t,skin)
    for(const side of [-1,1])star(55*side,-10+side*bob,7+side*sin(t*4)*2,'#fff98b',.15,1,ink)
  }else if(kind==='how'||kind==='precision'||kind==='focus'||kind==='trail'||kind==='beacon'){
    const travel=clamp((phase-.08)/.55,0,1),impact=clamp((phase-.58)/.1,0,1)
    const jump=phase<.58?0:phase<.68?impact*impact:1-clamp((phase-.68)/.25,0,1)
    const targetX=82*(1-travel),squish=sin(PI*clamp((phase-.68)/.18,0,1))
    tracker(targetX,-2+squish*12,.21,0,t,false,squish)
    const r=kind==='focus'||kind==='precision'?28:19
    oval(0,0,r,4,'#fff17a77',2.5,'#fff799')
    if(kind==='beacon')glow(0,-2,31,'#fff072df')
    if(targetX<r&&phase<.68){
      glow(0,0,27,'#fff988cf')
      label('ЖМИ!',-60,-14,18,'#fff794',4)
      paint('M-30 -15L-20 -9L-30 -4Z',gold,2)
    }
    hero(0,-26+17*jump,.185,-.09,t,skin)
    if(phase>.68&&phase<.96)label('+25',-52,-13-55*(phase-.68),23,gold,4)
    if(kind!=='how')menuIcon(kind,-85,20,1.05)
  }else if(kind==='quest'){
    line(-20,-48,0,-32,ink,4);line(19,-48,0,-32,ink,4)
    for(const a of [-20,19])oval(a,-48,4,4,gold,1.7)
    box(-55,-34,110,71,13,'#c35135',4);box(-55,-36,110,67,13,'#ffab40',3)
    box(-48,-29,76,53,10,'#162b4c',3)
    for(let i=0;i<2;i++)oval(41,-14+i*18,6,6,'#fff0a8',2)
    if(state.questStage==='done')sleepyTurtle(-9,0,.42,.45+.37*sin(t*3))
    else{
      for(let j=0;j<5;j++)line(-40,-20+j*8,20,-20+j*8,'#244d6f',2)
      menuIcon(state.questStage==='locked'?'lock':'quest',-10,-4,1.15)
    }
    for(const side of [-1,1])for(let i=0;i<2;i++){
      place(65*side,0,side,0,1);fade(.65+.32*sin(t*4-i))
      paint(i?'M12 -26Q31 -4 12 18':'M1 -20Q15 -4 1 11',null,4,'#ffe690');back()
    }
  }else if(kind==='boss'){
    tracker(0,-25,.32,.04,t,true)
    for(const side of [-1,1])star(48*side,-14+bob,9,gold,.3,2)
  }else{
    const benefit=kind==='purse'||kind==='collector'||kind==='magnet'
    hero(-33,12+bob,.32,.1,t,skin)
    if(kind==='shield'||kind==='mycelium')oval(-33,-3,42,45,'#74f9ff42',3,'#bdfffc')
    if(benefit)for(let i=0;i<3;i++){
      const p=(phase*2+i/3)%1
      coin(88-p*92,8-27*sin(p*PI),8,.1)
    }
    if(kind==='dew')for(let i=0;i<3;i++)heart(9+20*i,25,.49,i<2||phase>.45)
    if(['clock','fork','compass'].includes(kind)){
      const message=kind==='fork'?'♪  ♪':(kind==='clock'?25:30)-Math.floor(phase*5)+' с'
      label(message,40,27,17,white,3)
    }
    glow(36,-12,35,'#ffd956cf')
    menuIcon(kind,36,-13-bob,1.6)
  }
  back()
  box(-151,-58,302,112,20,null,2.5,'#96edd0')
  back()
}

// A spinning, bevelled gold coin. Scale is in logical playfield units.
const rewardRadius=56
function rewardCoin(x,y,u,t,cash){
 const turn=reduceDangerMotion?0:PI*2*clamp((t-.05)/.67,0,1)
 const width=.26+.74*abs(cos(turn)),edge=sin(turn)*9
 const lift=clamp(t/.17,0,1),pop=1+.09*sin(lift*PI)
 place(x,y,u*pop,-.15+.16*sin(t*PI))
 fade(clamp((1-t)*5,0,1))
 glow(0,0,88,'#ffb515ae')
 // The rim stays visible edge-on while the face turns.
 for(let i=4;i>0;i--)oval(i*edge/4,3,rewardRadius*width,56,grad(-56,56,'#ffe692','#bb4804','#ffbe22','#8e3603'),i===4?4:0,'#58250a')
 place(0,0,width,0,1)
 oval(0,0,56,56,grad(-56,56,'#fffecc','#ffcb2f','#ff9206','#ffe675'),3,'#783208')
 oval(0,0,51,51,null,2,'#fff8a5')
 oval(0,0,44,44,grad(-43,44,'#cf5a04','#ffaf09','#ffdf36','#ff9600'),3,'#ad5002')
 for(let j=0;j<20;j++){
  const a=j*PI/10
  line(46*cos(a),46*sin(a),49*cos(a),49*sin(a),'#bd5e04',2)
 }
 star(0,4,36,'#aa4503',0,4,'#a23802',5,.54)
 star(0,0,36,grad(-36,35,'#ffffef','#fff79f','#ffcf22'),0,3,'#ffe554',5,.54)
 paint('M0 -32L0 0L-14 -7Z M0 0L28 -9L14 6Z M0 0L0 16L-19 26Z','#fffcd4')
 // A moving specular stripe follows the face, clipped inside its rim.
 place();ctx.clip(oval(0,0,54,54,null))
 const sweep=reduceDangerMotion?-29:-95+195*clamp((t-.45)/.42,0,1)
 place(sweep,0,1,.43)
 ctx.fillStyle='#fffde493';ctx.fillRect(-10,-78,17,156)
 ctx.fillStyle='#ffffffbe';ctx.fillRect(13,-78,5,156)
 back();back();back()
 const flash=sin(PI*t)
 star(-34,-40,10+10*flash,white,.2,1.3,'#ffdb4f')
 star(40,25,5+8*flash,white,.1,1,'#ffcd21')
 back()
 place(x,y+54*u,u)
 fade(clamp((1-t)*5,0,1))
 label('+'+cash,0,0,28,'#fff6a2',6,'#562207',106)
 back()
}
