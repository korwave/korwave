// Run with node tools/coast.mjs. Each drawing unit is one pixel in the scene.
import { mkdirSync, writeFileSync } from 'node:fs'
const W = 480, H = 160, horizon = 98
const assets = new URL('../assets/', import.meta.url)
mkdirSync(assets, { recursive:true })

function render(night) {
  let seed = 751
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const int = (a,b) => Math.floor(a + (b-a+1)*random())
  const pick = choices => choices[int(0,choices.length-1)]
  const color = (day, dark) => night ? dark : day
  const ink = color('302345','101432')
  const cream = color('fff7d5','ecffff')
  const gold = color('ffbf64','7be6fc')
  const svg = []
  const add = s => svg.push(s)
  function group(css, paint, attrs='') {
    add(`<g class="${css}" ${attrs}>`)
    paint()
    add('</g>')
  }
  function path(d,c) {
    add(`<path fill="#${c}" d="${d}"/>`)
  }
  function box(x,y,w,h,c) {
    path(`M${x} ${y}h${w}v${h}h-${w}Z`,c)
  }
  function oval(x,y,a,b,c) {
    let d = ''
    for (let j=-b; j<=b; j++) {
      const r = Math.round(a*Math.sqrt(1-(j/(b+.25))**2))
      d += `M${x-r} ${y+j}h${2*r+1}v1H${x-r}Z`
    }
    path(d,c)
  }
  function line(x,y,u,v,c,size=1) {
    const n=Math.max(Math.abs(u-x),Math.abs(v-y),1)
    for(let j=0;j<=n;j++)
      box(Math.round(x+(u-x)*j/n),Math.round(y+(v-y)*j/n),size,size,c)
  }
  function grad(id,stops) {
    add(`<linearGradient id="${id}" x2="0" y2="1">`)
    stops.forEach(([at,c])=>add(`<stop offset="${at}%" stop-color="#${c}"/>`))
    add('</linearGradient>')
  }
  function star(x,y,c,r=2) {
    box(x-r+1,y,r*2-1,1,c)
    box(x,y-r,1,r*2+1,c)
    if(r>2)box(x-1,y-1,3,3,c)
  }
  add(`<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="480" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">
<title>korwave · ${night?'Moonrise':'Sunset'} at the lighthouse</title>
<desc>A cat with a red scarf watches the waves from a grassy headland.</desc>
<style>
@keyframes clouds {to {transform:translateX(12px)}}
@keyframes ripple {0% {opacity:0} 35%,60% {opacity:1} 100% {transform:translateX(9px);opacity:0}}
@keyframes pulse {0%,100% {opacity:.18} 50% {opacity:1}}
@keyframes bob {to {transform:translateY(2px)}}
@keyframes sweep {0%,100% {opacity:.12;transform:scaleX(.24)} 40%,60% {opacity:.95;transform:scaleX(1)}}
@keyframes fly {0% {transform:translate(22px,-1px);opacity:0} 12%,85% {opacity:1} 100% {transform:translate(-45px,3px);opacity:0}}
@keyframes meteor {0%,79% {opacity:0} 80% {opacity:1} 87%,100% {opacity:0;transform:translate(-66px,22px)}}
@keyframes frame {0% {opacity:1} 12.5%,100% {opacity:0}}
.cloud {animation:clouds 14s linear infinite alternate}
.wave {animation:ripple 3.6s linear infinite}
.star {animation:pulse 4s linear infinite}
.boat {animation:bob 1.6s steps(2) infinite alternate}
.light {transform-origin:399px 46px;animation:sweep 8s cubic-bezier(.77,0,.175,1) infinite}
.gulls {animation:fly 17s linear infinite}
.comet {animation:meteor 14s linear infinite}
.frame {opacity:0;animation:frame 3.2s steps(1) infinite}
.still {opacity:1}
@media (prefers-reduced-motion:reduce) {g {animation:none!important}}
</style>
<defs>`)
  grad('sky',night ? [[0,'0b1543'],[40,'243d87'],[73,'5a69ba'],[92,'bb91dc'],[100,'f5acc6']]
                   : [[0,'5451a0'],[35,'c777aa'],[70,'ff997e'],[94,'ffcf82'],[100,'fff19d']])
  grad('sea',night ? [[0,'708fcd'],[13,'3665a9'],[46,'214484'],[100,'10183f']]
                   : [[0,'ffab82'],[16,'c77193'],[52,'795396'],[100,'30285c']])
  add(`<radialGradient id="halo"><stop stop-color="#${cream}" stop-opacity=".72"/><stop offset=".38" stop-color="#${gold}" stop-opacity=".36"/><stop offset="1" stop-color="#${gold}" stop-opacity="0"/></radialGradient>
<linearGradient id="beam"><stop stop-color="#fff6b4" stop-opacity="0"/><stop offset="1" stop-color="#fff6b4" stop-opacity=".78"/></linearGradient>
</defs>
<rect width="480" height="98" fill="url(#sky)"/>`)
  const sunX=309, sunY=night?54:83
  function glow(x,y,r) {
    add(`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#halo)"/>`)
  }
  glow(sunX,sunY,night?62:103)
  oval(sunX,sunY,night?13:20,night?13:20,cream)
  if(night) {
    for(const [x,y,r] of [[-6,-4,3],[-8,2,1],[-3,5,2],[6,8,1],[7,-6,2]])
      oval(sunX+x,sunY+y,r,r,'caf0fb')
  }
  for(let j=0;j<8;j++)group('star',()=>{
    for(let k=0;k<(night?22:5);k++){
      const x=int(3,476), y=int(2,night?76:38)
      if((x>115 && x<295 && y>23) || Math.hypot(x-sunX,y-sunY)<18)continue
      if(k===2)star(x,y,cream)
      else box(x,y,1,1,pick([cream,'ffd5c8','95cefc']))
    }
  },`style="animation-delay:-${j/2}s"`)
  if(night)group('comet',()=>{
    for(let i=0;i<12;i++)box(364-i*3,5+i,3,1,i>7?cream:'8daae5')
    star(330,16,cream)
  })

  // Layered cumulus banks, lit from below.
  function cloud(x,y,w,h) {
    const colors = night?['323977','484f91','6668b5','ad93dc']:['8d589a','ce6997','fa8791','ffbc8c']
    const centers = Array.from({length:10},()=>[random(),.07+random()*.22,.3+random()*.72])
    let tops=[]
    for(let i=0;i<w;i+=2) {
      const t=i/w
      let a = 0
      for(const [center,r,height] of centers)
        a=Math.max(a,Math.sqrt(Math.max(0,1-((t-center)/r)**2))*height)
      tops.push(Math.ceil(h*Math.sin(Math.PI*t)**.65*a))
    }
    for(let layer=0;layer<4;layer++) {
      let d=''
      for(let i=0;i<tops.length;i++){
        const height=Math.ceil(tops[i]*[1,.84,.51,.16][layer])
        if(height)d+=`M${x+2*i} ${y-height}h2v${height}h-2Z`
      }
      path(d,colors[layer])
    }
    for(let i=0;i<9;i++)box(x+int(-10,w-5),y+int(0,4),int(4,23),1,pick(colors.slice(2)))
  }
  group('cloud',()=>{cloud(-36,44,144,32);cloud(387,30,138,32);cloud(55,64,68,7)})
  group('cloud',()=>{cloud(-19,81,107,14);cloud(328,72,157,14);cloud(210,81,75,5);cloud(123,84,57,4)},'style="animation-delay:-10s"')
  for(let i=0;i<24;i++)box(int(0,W),int(85,96),int(4,27),1,color('ffdc96','e7a7d3'))

  // Distant headlands.
  function ridge(points,c,roughness=2) {
    let d=''
    for(let j=1;j<points.length;j++){
      const [x,y]=points[j-1], [u,v]=points[j]
      for(let i=x;i<u;i+=2) {
        const top = Math.round(y+(v-y)*(i-x)/(u-x))+int(0,roughness)
        d+=`M${i} ${top}h2V99h-2Z`
      }
    }
    path(d,c)
  }
  ridge([[0,62],[31,72],[48,68],[80,84],[112,76],[124,83],[144,87],[157,84],[187,96],[212,98]],color('cf7490','7066ad'))
  ridge([[310,98],[343,87],[351,89],[379,79],[414,87],[455,65],[480,72]],color('d67085','6665b0'))
  ridge([[0,77],[40,80],[66,88],[94,85],[128,95],[144,98]],color('965587','404e91'))
  ridge([[344,98],[374,89],[418,93],[451,81],[462,80],[480,71]],color('ae5780','454581'))
  add('<path d="M0 98H480V160H0Z" fill="url(#sea)"/>')
  for(let i=0;i<580;i++){
    const y=int(horizon,159),x=int(-10,478)
    const water = y<108 ? color(['ed9392','fbb18d','bd7796'],['5882bc','869adb','4465ac']) :
      y<130 ? color(['855390','d47998','8a598f'],['2e5394','4469ad','203d7c']) :
      color(['52397a','483373','88548e'],['273e77','131e4b','315299'])
    box(x,y,int(2,17),1,pick(water))
  }
  for(let i=0;i<124;i++){
    const k=int(0,58)
    const x=sunX+Math.round((random()-random())*(18+k*.8))
    box(x-int(3,9),horizon+k,int(2,15),1,k<5?cream:pick([gold,color('ff9381','548bd8'),color('ffdc91','87cffe')]))
  }
  for(let j=0;j<12;j++)group('wave',()=>{
    for(let i=0;i<18;i++){
      const y=int(99,157)
      const x=i<5?sunX+int(-27,22):int(-16,474)
      box(x,y,int(2,11),1,i<5?cream:pick(color(['ffbc95','fc9392','eb8b9d'],['8ae1fa','59aade','778bda'])))
      if(i===1)star(x,y,cream,2)
    }
  },`style="animation-delay:-${(j*.3).toFixed(1)}s"`)
  const cliff = color('502e60','181e49')
  const mid = color('79406b','2d3371')
  const edge = color('b55875','525692')
  function pine(x,y,h,c) {
    box(x,y-h,1,h,c)
    for(let i=2;i<h-1;i+=2){
      const r=Math.ceil(i*.19+random())
      box(x-r,y-h+i,r*2+1,2,c)
      box(x-r+1,y-h+i-1,2*r-1,1,c)
    }
  }
  // Rocky island, service cottage and striped lighthouse.
  for(let i=0;i<70;i++)box(int(361,479),int(107,120),int(2,18),1,pick([mid,cliff,edge]))
  path('M344 111v-2h8v-3h6v-3h3v-7h4v-3h9v-4h8v-3h20v2h26v3h6v2h9v-5h10v-3h9v-4h18v30Z',cliff)
  for(let i=0;i<62;i++){
    let x=int(363,478), y=int(96,109)
    box(x,y,int(1,6),int(1,3),pick([ink,mid]))
  }
  for(const [x,y,h] of [[358,105,5],[365,94,10],[373,91,6],[380,89,11],[396,87,8],[416,89,16],[430,93,11],[456,87,9],[472,84,9]]){
    box(x,y,3,h,mid)
    box(x,y,1,h,edge)
    box(x,y,int(3,9),1,edge)
  }
  for(let i=0;i<20;i++){
    const x=int(434,480)
    pine(x,97-Math.floor((x-430)*.23),int(9,24),pick([mid,cliff,ink]))
  }
  for(const [x,y,h] of [[369,96,12],[376,93,17],[381,91,11],[422,93,16]])
    pine(x,y,h,cliff)
  box(411,81,22,11,ink)
  box(412,82,11,9,color('ffbe94','8585b8'))
  box(423,82,9,9,mid)
  box(427,74,3,6,ink)
  for(let j=0;j<7;j++) {
    box(416-j,75+j,14+2*j,1,ink)
    if(j>0)box(417-j,75+j,11+2*j,1,color('bc4057','913c68'))
    if(j>0)box(417-j,75+j,j*2,1,color('ffe2ae','a0a4cf'))
  }
  for(const x of [414,419,426,430])box(x,85,2,3,'ffdc76')
  const red = color('e34343','cd4261')
  for(let i=0;i<38;i++){
    const w=6+Math.floor(i/8), y=52+i
    const stripe=i<3 || (i>10 && i<18) || (i>25 && i<33)
    box(399-w,y,2*w+1,1,ink)
    box(400-w,y,2*w-1,1,stripe?'862f54':color('aa7191','565886'))
    box(400-w,y,w+1,1,stripe?red:color('ffcf9c','a0add9'))
    box(400-w,y,3,1,stripe?'ff7660':cream)
  }
  box(387,89,25,3,ink)
  for(const y of [58,73,84])box(397,y,2,4,ink)
  box(390,40,19,2,ink)
  box(392,42,15,9,ink)
  box(393,42,12,9,'ffac48')
  box(396,42,6,9,'ffefa4')
  for(const x of [394,403])box(x,42,1,8,cliff)
  box(388,51,23,3,ink)
  box(388,48,23,1,ink)
  for(const x of [388,391,407,410])box(x,48,1,4,ink)
  for(let j=0;j<6;j++){
    box(398-j,34+j,3+2*j,1,ink)
    box(398-j,35+j,1+j,1,red)
  }
  box(399,28,1,7,ink)
  box(398,30,3,2,ink)
  group('light',()=>add('<path d="M398 44L328 32V61L398 47Z" fill="url(#beam)"/>'))
  group('star',()=>glow(398,45,20))
  star(398,45,'fffadc',3)

  group('boat',()=>{
    box(237,89,1,14,ink)
    for(let j=0;j<10;j++){
      const w=Math.floor(1+j*.68)
      box(237-w,91+j,w,1,cream)
      box(239,94+j,Math.ceil(j*.48)+1,1,color('ff9375','88aaf8'))
    }
    box(228,102,18,1,ink)
    box(230,103,14,2,cliff)
    box(231,105,11,1,cream)
  })
  group('gulls',()=>{
    for(const [x,y,r] of [[125,70,3],[112,66,4],[118,75,2],[144,72,2]]){
      line(x-r-1,y-2,x-1,y-1,ink)
      box(x,y,1,1,ink)
      line(x+1,y-1,x+r+1,y-3,ink)
    }
  })

  // Hand-lettered lowercase wordmark, including its shadow and outline.
  const letters = {
    k:['1100000','1100000','1100011','1100110','1101100','1111000','1101100','1100110','1100011'],
    o:['0111110','1100011','1100011','1100011','1100011','1100011','0111110'],
    r:['110111','111011','110000','110000','110000','110000','110000'],
    w:['110000011','110000011','110000011','110010011','110111011','111101111','011000110'],
    a:['0111110','0000011','0111111','1100011','1100011','1100111','0111011'],
    v:['1100011','1100011','1100011','1100011','0110110','0110110','0011100'],
    e:['0111110','1100011','1100011','1111111','1100000','1100000','0111110']
  }
  for(const [pad,dy,c] of [[1,2,cliff],[1,0,cliff],[0,0,cream]]){
    let x=117, d=''
    for (const ch of 'korwave') {
      const rows=letters[ch]
      rows.forEach((row,j)=>{
        for(const m of row.matchAll(/1+/g)){
          const w=m[0].length*3+2*pad, h=3+2*pad
          d+=`M${x+m.index*3-pad} ${57+(j-rows.length)*3-pad+dy}h${w}v${h}h-${w}Z`
        }
      })
      x+=rows[0].length*3+4
    }
    path(d,c)
  }
  group('star',()=>{star(107,34,cream,3);star(302,29,cream,3);star(310,24,cream)})
  // Foreground grass and wildflowers.
  const grass = color(['342642','56324e','94435b','db6458','ffab62'],['0c1934','102953','17446a','227588','49b8b2'])
  function bank(x0,x1,height) {
    for(let x=x0;x<=x1;x++){
      const y=height(x)+int(0,2)
      box(x,y,1,162-y,ink)
      box(x,y,1,int(3,8),pick(grass.slice(0,3)))
      box(x,y,1,2,pick(grass.slice(2)))
      if(random()<.7) line(x,y,x+int(-2,3),y-int(1,5),pick(grass.slice(1,4)))
    }
    for(let j=0;j<(x1-x0)*1.6;j++) {
      const x=int(x0,x1),y=height(x)+int(4,28)
      line(x,y,x+int(0,4),y-int(0,4),pick(grass.slice(0,3)))
    }
  }
  bank(0,201,x=>Math.floor(122+x*.15+Math.max(0,x-165)*.37+2*Math.sin(x*.11)))
  bank(376,479,x=>Math.floor(164-(x-376)*.31+2*Math.cos(x*.17)))
  function flowers(x,y,n) {
    for(let i=0;i<n;i++){
      const u=x+int(-11,11), v=y-int(2,14)
      line(u-3,y+1,u,v,grass[2])
      box(u-1,v,3,1,pick([cream,gold,'ff8793']))
      box(u,v-1,1,3,pick([cream,gold,'ffb485']))
    }
  }
  for(const [x,y,n] of [[17,132,12],[43,147,9],[121,143,6],[157,151,7],[427,155,6],[466,147,11]])
    flowers(x,y,n)
  for(let j=0;j<7;j++)group('star',()=>{
    const x=pick([int(4,64),int(122,164),int(427,475)]), y=int(106,137)
    glow(x,y,4)
    box(x,y,1,1,cream)
  },`style="animation-delay:-${j*.5}s"`)

  // Cat seen from behind. The tail has a fixed base and a moving tip.
  const fur=color('fff1c7','e1e6ff'), shade=color('df9c87','9296c3')
  const patch=color('ee8c45','e68652')
  oval(83,137,26,3,ink)
  const outline=(x,y,w,h,c)=>{box(x-1,y-1,w+2,h+2,ink);box(x,y,w,h,c)}
  for(let f=0;f<8;f++) {
    group(f===0?'frame still':'frame',()=>{
      let pts=[]
      for(let j=0;j<30;j++){
        let t=j/29
        const x=Math.round(80-j+Math.sin(Math.PI*f/2)*5*t*t)
        const y=Math.round(130+6*Math.sin(t*Math.PI)-t**4*(6+Math.cos(Math.PI*f/2)*6))
        pts.push([x,y])
      }
      for(const r of [4,3])pts.forEach(([x,y],j)=>{
        box(x-r,y-r,2*r,2*r,r===4?ink:j>23?fur:j>18||j<13?patch:cliff)
      })
    },`style="animation-delay:-${((8-f)%8*.4).toFixed(1)}s"`)
  }
  // Rounded haunches, shoulder patches and paws.
  for(let j=0;j<28;j++){
    const w=10+Math.round(Math.sin(Math.PI*j/36)*5)-Math.max(0,j-24)
    const y=108+j
    box(85-w,y,2*w+2,1,ink)
    box(86-w,y,w*2,1,shade)
    box(90-w,y,w*2-4,1,fur)
    if(j<19)box(86-w,y,Math.min(w,19-j),1,cliff)
    if(j>12 && j<25)box(85+w-Math.floor((j-12)/2),y,Math.floor((j-12)/2)+1,1,patch)
  }
  oval(97,134,5,2,ink)
  oval(97,134,4,1,fur)
  oval(75,134,5,2,ink)
  oval(75,134,4,1,shade)
  // Ears and head.
  for(let j=0;j<11;j++){
    box(71,84+j,j+2,1,ink)
    box(102-j,84+j,j+2,1,ink)
    if(j>1){
      box(72,84+j,j-1,1,cliff)
      box(104-j,84+j,j-1,1,patch)
    }
  }
  for(let j=0;j<21;j++) {
    const y=90+j, w=[10,13,15,16,16,17,17,17,18,18,18,18,18,17,17,16,15,14,13,11,8][j]
    box(87-w,y,2*w,1,ink)
    box(88-w,y,2*w-2,1,fur)
    const left = Math.min(w*2-2,Math.max(0, w+4-Math.floor(j*j/13)))
    const right = Math.max(0,Math.min(2*w-2-left,w-5-Math.floor(j*j/16)))
    if(left)box(88-w,y,left,1,cliff)
    if(right)box(86+w-right,y,right,1,patch)
    if(j<12)box(85+w,y,1,1,gold)
  }
  for(const [x,y,u] of [[71,102,65],[72,104,66],[103,102,109],[102,104,108]])line(x,y,u,y+1,ink)
  outline(73,108,27,4,'bb2d51')
  box(74,108,25,2,'ff6349')
  box(96,109,4,1,'ffb96d')
  for(let f=0;f<8;f++)group(f===0?'frame still':'frame',()=>{
    for(let i=0;i<25;i++) {
      const y=111+Math.round(i*.21+Math.sin(i*.28+f*Math.PI/4)*i*.12)
      box(75-i,y,1,5,ink)
      box(75-i,y+1,1,3,i===19||i===20?'ffc056':'ee4546')
    }
    box(72,109,5,5,'fb4a3f')
  },`style="animation-duration:1.2s;animation-delay:-${((8-f)%8*.15).toFixed(2)}s"`)

  add('</svg>')
  // Combine consecutive pixel strokes without changing layer order.
  return svg.join('\n').replace(/(?:<path fill="#([0-9a-f]+)" d="[^"]+"\/>\n)(?:<path fill="#\1" d="[^"]+"\/>\n)+/g,
    (run, fill) => `<path fill="#${fill}" d="${[...run.matchAll(/ d="([^"]+)"/g)].map(m=>m[1]).join('')}"/>\n`)
}
for (const night of [false,true]) {
  const name = night ? 'moon' : 'sunset'
  const scene = render(night)
  writeFileSync(new URL(name+'.svg',assets), scene)
  // Some browsers don't forward the document's motion preference to embedded SVG.
  const still = scene.replace(/<style>[\s\S]*?<\/style>/,'')
    .replace(/<g class="frame"[^>]*>[\s\S]*?<\/g>/g,'')
    .replace(/ style="animation-[^"]+"/g,'')
  writeFileSync(new URL(name+'-still.svg',assets),still)
}
