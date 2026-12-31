// node tools/activity.mjs [destination] — public data only, no API key required.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const user = 'korwave'
const destination = process.argv[2] ?? 'output/activity'
const api = 'https://api.github.com'
const number = n => n.toLocaleString('en-US')
const safe = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const font = 'system-ui,Segoe UI,Arial,sans-serif'

async function get(url) {
  const options = { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'korwave-profile' } }
  if (url.startsWith(api + '/') && process.env.GITHUB_TOKEN)
    options.headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN
  const r = await fetch(url, options)
  if (!r.ok) throw new Error(`${url} returned ${r.status}`)
  return url.startsWith(api + '/') ? r.json() : r.text()
}

async function languages() {
  const totals = new Map()
  for (let page=1; ; page++) {
    const repos = await get(`${api}/users/${user}/repos?type=owner&per_page=100&page=${page}`)
    for (const repo of repos) {
      if (repo.private || repo.fork || repo.owner.login !== user) continue
      const sizes = await get(`${api}/repos/${user}/${encodeURIComponent(repo.name)}/languages`)
      for (const [key,bytes] of Object.entries(sizes))
        totals.set(key,(totals.get(key) ?? 0) + bytes)
    }
    if (repos.length < 100) break
  }
  const data = [...totals].sort((a,b)=>b[1]-a[1])
  assert(data.length, 'No public language data')
  if (data.length > 4) data.push(['Other',data.splice(3).reduce((sum,[,n])=>sum+n,0)])
  const total = data.reduce((sum,[,n])=>sum+n,0)
  return data.map(([key,n])=>[key,n/total])
}

async function calendar() {
  const html = await get(`https://github.com/users/${user}/contributions`)
  const counts = new Map()
  for (const [,id,count] of html.matchAll(/<tool-tip [^>]*for="([^"]+)"[^>]*>(No|[\d,]+) contributions? on/g))
    counts.set(id,count==='No'?0:Number(count.replaceAll(',','')))
  const days = []
  for (const [tag] of html.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const attr = name => tag.match(new RegExp(' '+name+'="([^"]+)"'))[1]
    const date=attr('data-date'), count=counts.get(attr('id')), level=Number(attr('data-level'))
    assert(Number.isInteger(count) && level>=0 && level<=4 && !!count===!!level)
    days.push({date,count,level})
  }
  days.sort((a,b)=>a.date.localeCompare(b.date))
  assert(days.length>=365 && days.length<=372,'Unexpected calendar size')
  for(let i=1;i<days.length;i++)
    assert.equal(Date.parse(days[i].date)-Date.parse(days[i-1].date),86400000)
  let streak=0, longest=0, active=0, total=0
  for (const day of days) {
    total += day.count
    if(day.count) active++
    streak = day.count ? streak+1 : 0
    longest = Math.max(streak,longest)
  }
  const headline = html.match(/([\d,]+)\s+contributions?\s+in the last year/)
  if(headline) assert.equal(total,Number(headline[1].replaceAll(',','')))
  return {days,active,longest,total}
}

const light = {bg:'#f7f8ff',border:'#dce1f4',text:'#282952',muted:'#585d7d',accent:'#654cb5',
  colors:['#6653ba','#de6259','#297e8f','#c2862f'],cells:['#e8ebf6','#bdb3ee','#9081dd','#6656ba','#433690'],snake:'#f9684c'}
const dark = {bg:'#111b33',border:'#253757',text:'#eff5ff',muted:'#acbbd8',accent:'#88dcff',
  colors:['#6dd8f5','#ff9380','#a39af5','#ffc769'],cells:['#1c2942','#284c83','#326eb1','#429ed4','#86e6fa'],snake:'#ff9369'}

function panel(p,title,description,content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="398" height="156" viewBox="0 0 398 156">
<title>${safe(title)}</title><desc>${safe(description)}</desc>
<rect x=".5" y=".5" width="397" height="155" rx="12" fill="${p.bg}" stroke="${p.border}"/>
<g font-family="${font}" fill="${p.text}">
<text x="20" y="32" font-size="17" font-weight="700">${title}</text>
<text x="377" y="31" text-anchor="end" font-size="12" fill="${p.muted}">${description}</text>
${content}
</g></svg>\n`
}

function stats(p,{total,active,longest}) {
  const metrics = [[total,'Contributions'],[active,'Active days'],[longest,'Best streak']]
  return panel(p,'GitHub activity','Past year',metrics.map(([n,label],i)=>{
    const x = [20,156,279][i]
    return `<text x="${x}" y="92" font-weight="700" font-size="32" fill="${p.accent}">${number(n)}</text>
<text x="${x}" y="121" font-size="14" fill="${p.muted}">${label}</text>`
  }).join('\n'))
}

function breakdown(p,data) {
  let x=20
  const bar = [], labels=[]
  data.forEach(([lang,share],i)=>{
    const width = share*358
    bar.push(`<rect x="${x.toFixed(2)}" y="56" width="${width.toFixed(2)}" height="12" fill="${p.colors[i]}"/>`)
    x+=width
    const cx=26+184*(i%2), cy=96+29*Math.floor(i/2)
    labels.push(`<circle cx="${cx}" cy="${cy}" r="5" fill="${p.colors[i]}"/>
<text x="${cx+11}" y="${cy+5}" font-size="14">${safe(lang)}</text>
<text x="${cx+167}" y="${cy+5}" font-size="14" text-anchor="end" fill="${p.muted}">${(100*share).toFixed(1)}%</text>`)
  })
  return panel(p,'Languages','Public code · excl. forks',
    '<clipPath id="bar"><rect x="20" y="56" width="358" height="12" rx="6"/></clipPath>\n<g clip-path="url(#bar)">'+bar.join('')+'</g>\n'+labels.join('\n'))
}

// Move from newest to oldest. Complete each occupied column in one pass,
// so a long snake never backtracks through its own body.
function route(days) {
  const offset = new Date(days[0].date).getUTCDay()
  const columns = Math.ceil((days.length+offset)/7)
  const cells = days.map(({level},i)=>({x:Math.floor((i+offset)/7),y:(i+offset)%7,level}))
  const path = []
  let y=3
  for(let x=columns+6;x>=-8;x--) {
    path.push([x,y])
    const rows=cells.filter(d=>d.level && d.x===x).map(d=>d.y)
    const next=cells.filter(d=>d.level && d.x===x-1).map(d=>d.y)
    // Visit all active rows in the current column; align the exit
    // with the upcoming column when it spans both sides of the head.
    let end=y
    if(rows.length) end = y<=rows[0] ? rows.at(-1) : rows[0]
    else if(x>=0 && x<columns && !next.length && x%4===0) end=x%8===0?1:5
    if(next.length && end>next[0] && end<next.at(-1))
      end=end<y ? next[0] : next.at(-1)
    assert(!rows.length || (Math.min(y,end)<=rows[0] && Math.max(y,end)>=rows.at(-1)))
    while(y!==end) {y+=Math.sign(end-y);path.push([x,y])}
  }
  return {path,cells,columns}
}

function snake(p,{path,cells,columns},still) {
  const step=16, width=step*columns, length=7
  const duration=path.length+length+12
  const pct=t=>(100*t/duration).toFixed(3)+'%'
  const start=path.findIndex(([x])=>x===columns-1)
  const pos=([x,y])=>`translate(${x*step+8}px,${y*step+8}px)`
  const track=path.map((point,i)=>`${pct(i)}{transform:${pos(point)}}`).join('')
  const rules=[`@keyframes crawl{${track}100%{transform:${pos(path.at(-1))}}}`,
    `.s{transform:translate(-40px,-40px);animation:crawl ${(duration*.14).toFixed(2)}s linear infinite}`]
  const paint=[]
  for(const {x,y,level} of cells) {
    const square=`<rect x="${x*step+1}" y="${y*step+1}" width="13" height="13" rx="3"`
    paint.push(`${square} fill="${p.cells[0]}"/>`)
    if(!level) continue
    const t=path.findIndex(([u,v])=>x===u && y===v)
    assert(t>=0,'Snake missed a contribution')
    rules.push(`@keyframes bite${t}{0%,${pct(t-.5)},100%{opacity:1}${pct(t)},${pct(duration-7)}{opacity:0}}`)
    const animation=still?'':` style="animation:bite${t} ${(duration*.14).toFixed(2)}s linear ${(-(start+1)*.14).toFixed(2)}s infinite"`
    paint.push(`${square} fill="${p.cells[level]}"${animation}/>`)
  }
  for(let i=length-1;i>=0;i--) {
    const r=7-Math.floor(i/2)
    const style=still?`transform:translate(${(columns-7+i)*16+8}px,8px)`:`animation-delay:${((i-start-1)*.14).toFixed(2)}s`
    paint.push(`<g class="s" style="${style}">
<rect x="-${r}" y="-${r}" width="${2*r}" height="${2*r}" rx="4" fill="${p.snake}" opacity="${(1-i*.075).toFixed(2)}"/>
${i===0?'<path d="M-5-4h3v3h-3zM-5 2h3v3h-3z" fill="#331b3c"/>':''}</g>`)
  }
  // All cells share the same time origin as the head.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="112" viewBox="0 0 ${width} 112">
<title>korwave · contribution snake</title>
${still?'':'<style>'+rules.join('\n')+'</style>'}
${paint.join('\n')}
</svg>\n`
}

const [activity,langs] = await Promise.all([calendar(),languages()])
const trail = route(activity.days)
mkdirSync(destination,{recursive:true})
for (const theme of [light,dark]) {
  const save=(name,body)=>writeFileSync(join(destination,name+(theme===dark?'-dark':'')+'.svg'),body)
  save('activity',stats(theme,activity))
  save('languages',breakdown(theme,langs))
  save('snake',snake(theme,trail,false))
  save('snake-still',snake(theme,trail,true))
}
console.log({contributions:activity.total,activeDays:activity.active,longest:activity.longest,langs,steps:trail.path.length})
