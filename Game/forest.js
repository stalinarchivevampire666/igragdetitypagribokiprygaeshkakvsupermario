function seeded(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function leaf(x,y,s,r,c='#8ed739',b='#30a759'){
  place(x,y,s,r)
  paint('M0 0Q-26 -34 9 -67Q34 -14 0 0',c)
  paint('M0 0Q11 -34 9 -67Q34 -14 0 0',b);back()
}
function forest(w,h){
 const rand=seeded(7091),g=h*.78,u=Math.min(w/410,h/710),v=h/750
 ctx.fillStyle=grad(0,g,'#2094c4','#47d6da','#b4f7ca','#ffe477');ctx.fillRect(0,0,w,h)
 glow(w*.54,h*.43,h*.5,'#fff797af')
 for(let j=0;j<3;j++){
   let c=['#80d9b8','#44b2a1','#238c84'][j]
   for(let x=-100*v;x<w+100*v;x+=v*75){
     let y=g-v*(200-j*60+rand()*120),sz=v*(.8+rand()*.63)
     place(x,y,sz);ctx.fillStyle=c;ctx.fillRect(-6,10,12,460)
     for(let i=0;i<5;i++){
       place(0,36*i,.55+i*.19)
       paint('M0 0Q-17 63 -61 91Q-38 95 -24 89L-35 106Q2 116 38 104L24 87L59 94Q20 57 0 0',c)
       back()
     }back()
   }
 }
 for(let side of [0,1]){
  place(side*w,0,side?-1:1,0,1)
  for(let i=0;i<3;i++){
    place((i===0?-.03:i===1?.12:.21)*w,0,v*(i===0?1.2:.67),.08+i*.035,v)
    let color=['#154758','#1f757d','#389d93'][i]
    paint('M-80 -50L50 -50Q6 153 26 232Q69 198 127 107Q112 197 31 280Q24 447 87 640L-100 640Z',color)
    paint('M34 0L45 0Q1 182 22 230L5 213Z M25 302L45 514L18 434Z','#afffb52b')
    back()
  }
  for(let j=0;j<4;j++){
    const c=['#55bc64','#109777','#086763','#09464f'][j]
    for(let i=0;i<11;i++){
      let x=rand()*w*.56,y=h*(.26-.26*x/(w*.56)-j*.054-rand()*.08)
      oval(x,y,100*u,(50+rand()*48)*u,c)
    }
    for(let i=0;i<12;i++){
      let x=rand()*w*.58,y=g-h*(.24-.29*x/(w*.56)-j*.046-rand()*.1)
      oval(x,y+76*u,100*u,96*u,c)
    }
  }
  for(let i=0;i<35;i++)leaf(rand()*w*.21,h*(.04+rand()*.13),u*(.35+rand()*.6),2.1+rand()*1.7,'#107666','#0b5659')
  back()
 }
 place(w*.6,-4,1,.43)
 for(let i=0;i<9;i++){
   place((i-3)*65*u,0,1,0,1);ctx.fillStyle=grad(0,h,'#fff8a53b','#fffdc300')
   ctx.fillRect(0,0,(12+rand()*50)*u,h);back()
 }back()
 ctx.fillStyle=grad(g,h,'#9b6036','#573546','#123343','#0b2337');ctx.fillRect(0,g,w,h-g)
 for(let i=0;i<w/(6*u);i++){
   const x=rand()*w
   oval(x,g+rand()*116*u,rand()*12*u,rand()*7*u,'#30193260')
   leaf(x,g+3*u,(.1+.36*rand())*u,rand()*1.9-.95,'#65ba34','#3c9f38')
 }
 for(let j=0;j<3;j++){
   let c=['#235743','#77c82c','#d5f652'][j]
   for(let x=0;x<w+24*u;x+=12*u)oval(x,g+(14-j*11+rand()*6)*u,18*u,17*u,c)
 }
 ctx.fillStyle='#b9ee3d';ctx.fillRect(0,g-15*u,w,20*u)
 for(let side of [0,1]){
   place(side*w,0,side?-1:1,0,1)
   for(let i=0;i<72;i++){
    let k=rand()*.65
    let x=w*k,y=g+h*(.12+k*.23+rand()*.1)
    leaf(x,y,(.55+rand())*u,rand()*2.5-1.25,'#0e6262','#074454')
   }
   for(let j=0;j<2;j++){
    place((j*37+18)*u,g+(j*22+57)*u,(.7-j*.25)*u,.3-j*.7)
    oval(0,0,13,35,'#ffd696',3)
    paint('M-41 -22Q-27 -82 9 -70Q30 -67 40 -27Q41 -16 -12 -15Q-45 -14 -41 -22','#ff5449',4)
    oval(-9,-54,11,8,white);oval(18,-37,8,8,white);oval(-28,-33,6,6,white)
    back()
   }
   for(let i=0;i<26;i++)leaf(rand()*w*.55,h*(1+.05*rand()),(1+rand())*u,rand()*2-1,'#0d3d50','#0a2b3d')
   back()
 }
}
const letters=[
'M-29 37L-30 -30Q-3 -36 28 -32L26 -8L-4 -9L-3 35Z',
'M-31 50L-32 -31L-11 -34L-8 -27C40 -64 54 46 -6 33L-5 50ZM-6 -8L-6 10C14 17 13 -18 -6 -8Z',
'M-31 -32L-7 -33L-9 3Q7 -16 8 -33L31 -33L31 35L10 36L9 24Q-36 62 -31 -2Z',
'M27 -56L28 -34Q-8 -36 -11 -17C46 -49 48 43 -2 37Q-38 37 -31 -17Q-30 -56 27 -56ZM-10 5C-10 21 9 21 9 5C9 -10 -10 -10 -10 5Z',
'M1 -36C46 -36 44 38 0 37C-45 38 -44 -36 1 -36ZM-9 0C-9 21 10 20 9 0C10 -20 -10 -20 -9 0Z',
'M27 -56L28 -34Q-8 -36 -11 -17C46 -49 48 43 -2 37Q-38 37 -31 -17Q-30 -56 27 -56ZM-10 5C-10 21 9 21 9 5C9 -10 -10 -10 -10 5Z',
'M-34 34L-15 -34L14 -36L35 33L10 37L7 24L-7 24L-10 37ZM-5 5L5 5L0 -16Z',
'M31 -27L20 -6Q-8 -23 -9 1Q-9 22 21 6L33 27C9 48 -34 39 -33 0Q-32 -52 31 -27Z']
function logo(x,y,s){
 place(x,y,s,-.048)
 // Keep the author's exact wording and order. Only change with explicit approval.
 // ГРИБОБАС fits the original title width at all menu sizes.
 place(0,-42,.75,0,.89)
 for(let layer=0;layer<4;layer++)letters.forEach((d,i)=>{
   let v=i-(letters.length-1)/2
   place(v*66,-2+v*v*1.25+[0,3,-2,2,-2,2,0,-1][i]+[9,7,0,0][layer],1,v*.05)
   if(layer<3)paint(d,[ink,'#bb4823',ink][layer],[19,10,10][layer],[ink,'#ba4824',ink][layer])
   else {
    let c=grad(-36,33,'#fff990','#ffdf35','#ffb10c')
    ctx.fillStyle=c;ctx.fill(path(d),'evenodd')
    ctx.strokeStyle='#ffcb22';ctx.lineWidth=2;ctx.stroke(path(d))
    if(i<3)line(-24,-25,-16,-26,'#fffdda',4)
    else if(i===6)line(-10,-26,-4,-27,'#fffdda',4)
    else if(i===3||i===5)oval(-19,-31,6,3,'#fffdda',0,ink,-.67)
    else oval(-13,-23,6,3,'#fffdda',0,ink,-.67)
   }
   back()
 })
 back()
 const FT=window.T||((key,fallback)=>fallback||key)
 label(FT('subtitle1','mushroom game'),0,32,27,white,8,ink,343)
 label(FT('subtitle2','jump like in super mario'),0,66,26,white,8,ink,391)
 for(let i of [-1,1]){
   star(i*174,28,12,gold,.24,3.8,ink)
   star(i*190,12,6,white)
 }
 back()
}

// Active run time selects scenery only. These boundaries are shared by both modes.
const runLocations=[
 {at:0,name:window.T?.('location_forest','Forest')||'Forest'},
 {at:30,name:window.T?.('location_marsh','Glass Marsh')||'Glass Marsh'},
 {at:60,name:window.T?.('location_station','Amber Station')||'Amber Station'},
 {at:90,name:window.T?.('location_caves','Spore Grottos')||'Spore Grottos'}
]
function locationForTime(seconds){
 for(let i=runLocations.length-1;i>0;i--)if(seconds>=runLocations[i].at)return i
 return 0
}

function drawRunLocation(zone,w,h){
 if(!zone){forest(w,h);return}
 const rand=seeded(7091+zone*193),g=h*.78
 const palettes=[
  ['#271831','#663c80','#b288b8','#2b1d49','#180f2c','#c7a6eb'],
  ['#372634','#8f514a','#f7af70','#5a3933','#27212e','#ffca8d'],
  ['#0e2131','#1c4866','#438396','#163d57','#0d2338','#a1edd9']
 ]
 const [top,mid,light,soil,shadow,edge]=palettes[zone-1]
 const rect=(x,y,b,d,c)=>{ctx.fillStyle=c;ctx.fillRect(x*w,y*h,b*w,d*h)}
 const poly=(points,c)=>{
  ctx.beginPath();points.forEach(([x,y],i)=>{if(i)ctx.lineTo(x*w,y*h);else ctx.moveTo(x*w,y*h)})
  ctx.closePath();ctx.fillStyle=c;ctx.fill()
 }
 const ellipse=(x,y,rx,ry,c)=>{
  ctx.beginPath();ctx.ellipse(x*w,y*h,rx*w,ry*h,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
 }
 ctx.fillStyle=grad(0,g,top,mid,light);ctx.fillRect(0,0,w,h)
 if(zone===1){
  // Clear a quiet lane through the reeds so the target silhouette remains visible.
  ellipse(.68,.32,.115,.068,'#ebcdf4');ellipse(.68,.304,.104,.059,'#b991c6')
  for(let layer=0;layer<3;layer++){
   const horizon=.57+layer*.034,c=['#be97c2','#9870aa','#74578e'][layer]
   const hills=[[-.05,.78],[-.05,horizon]]
   for(let i=0;i<15;i++)hills.push([i/14,horizon-rand()*.085])
   hills.push([1.05,.78]);poly(hills,c)
  }
  rect(0,.66,1,.12,'#604978')
  for(let i=0;i<68;i++){
   const y=.667+rand()*.106,x=rand()
   rect(x,y,.014+rand()*.14,.0019,i%4?'#ac80b8':'#e0c3e6')
  }
  for(const x of [.03,.11,.21,.77,.89,.97]){
   const y=.735+rand()*.04,a=.06+rand()*.13,k=.022+rand()*.021
   poly([[x-k,y],[x-k*.6,y-a*.6],[x+k*.28,y-a],[x+k,y-a*.57],[x+k*.78,y]],'#321e50')
   poly([[x-.005,y],[x+k*.28,y-a],[x+k,y-a*.57],[x+k*.78,y]],'#bc8de4')
   poly([[x-k*.6,y-a*.6],[x+k*.28,y-a],[x-.005,y]],'#e5b6fb')
  }
 }else if(zone===2){
  // Roof trusses, a defunct clock and a disused platform at sunset.
  ellipse(.74,.37,.11,.063,'#ffd7a3')
  for(let i=0;i<22;i++){
   const x=i*.05,b=.015+rand()*.044,d=.025+rand()*.09
   rect(x,.64-d,b,d,'#9b615c')
  }
  poly([[0,.19],[.71,.19],[.92,.24],[.24,.32],[0,.31]],'#3c2b42')
  poly([[0,.29],[.71,.21],[.86,.24],[.12,.34],[0,.34]],'#5a3d4d')
  for(const x of [.065,.28,.8,.93]){
   rect(x,.29,.012,.43,'#573a46');rect(x-.006,.68,.025,.02,'#744750')
  }
  rect(.052,.37,.18,.069,'#3b2b3c');rect(.059,.376,.166,.057,'#70454c')
  ctx.fillStyle='#ffdaa3';ctx.font=`bold ${Math.max(9,Math.min(w*.028,h*.027))}px sans-serif`
  ctx.fillText('ЯНТАРЬ',.142*w,.411*h)
  ellipse(.83,.37,.038,.023,'#593e4b');ellipse(.83,.37,.032,.018,'#ffcc92')
  line(.83*w,.37*h,.83*w,.356*h,'#513745',2)
  line(.83*w,.37*h,.847*w,.374*h,'#513745',2)
  rect(0,.681,1,.042,'#67454d');rect(0,.716,1,.009,'#ffd197')
  for(let i=0;i<24;i++)rect(i*.046,.751,.027,.02,'#553c44')
  rect(0,.743,1,.007,'#e1a77d')
 }else{
  // Layered limestone teeth, deep pools, and low bioluminescent mushrooms.
  for(let i=0;i<24;i++){
   const x=i/23,d=.052+rand()*.149,b=.023+rand()*.034
   poly([[x-b,0],[x+b,0],[x+b*.48,d*.56],[x+d*.06,d],[x-b*.31,d*.56]],i%2?'#142d46':'#192e48')
  }
  for(let i=0;i<19;i++){
   const x=i/18,d=.03+rand()*.125,b=.028+rand()*.05
   poly([[x-b,.78],[x-b*.55,.72-d*.45],[x,.75-d],[x+b*.68,.74-d*.3],[x+b,.78]],i%2?'#244f6b':'#31607a')
  }
  for(let i=0;i<44;i++)ellipse(rand(),.2+rand()*.46,.001+rand()*.002,.0016,i%4?'#8aaeb7':'#9df7d4')
  for(const x of [.04,.15,.25,.72,.84,.91,.98]){
   const a=.016+rand()*.057,y=.753-a
   rect(x-.004,y,.008,a,'#74b3c0');ellipse(x,y,.028+a*.19,.01+a*.075,'#256c84')
   ellipse(x,y-.004,.026+a*.19,.006+a*.035,'#9cebd4')
  }
 }
 ctx.fillStyle=grad(g,h,soil,shadow);ctx.fillRect(0,g,w,h-g)
 rect(0,.777,1,.007,edge)
 for(let i=0;i<46;i++){
  const y=.797+rand()*.18,d=.002+rand()*.006
  ellipse(rand(),y,.006+rand()*.025,d,i%3?shadow:soil)
 }
}
