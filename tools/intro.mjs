// Run with node tools/intro.mjs. Pixel icons drawn on an 11 × 11 grid.
import { writeFileSync } from 'node:fs'
const save=(name,svg)=>writeFileSync(new URL('../assets/'+name+'.svg',import.meta.url),svg+'\n')
const svg=(w,h,title,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${title}</title>${body}</svg>`
const cat=`<g transform="translate(0 4) scale(2)" shape-rendering="crispEdges">
<path fill="#433766" d="M1 1h2v1h2v1h5V2h2V1h2v4h1v6h-1v1h-2v1H3v-1H1v-1H0V5h1z"/>
<path fill="#fff0c8" d="M2 5h11v1h1v5h-2v1H3v-1H1V6h1z"/>
<path fill="#ee9551" d="M13 3v3h1v2h-4V7H9V4h2V3z"/>
<path fill="#433766" d="M1 5h5v2H5v1H1z"/>
<path fill="#28213d" d="M3 7h2v2H3zM10 7h2v2h-2zM7 9h1v1H7z"/>
<path fill="#fc8373" d="M2 9h2v1H2zM11 9h2v1h-2z"/>
<path fill="#e85652" d="M4 13h7v1H4zM10 14h3v1h-3z"/></g>`
const lines=["Hi, I'm korwave!",'Welcome to my pixel coast.']
for (const dark of [false,true]) {
  const color=dark?'#93dafe':'#6551ad'
  const name='hello'+(dark?'-dark':'')
  const label=(text,attrs='')=>`<text x="43" y="26" font-family="Consolas,monospace" font-weight="bold" font-size="19" fill="${color}" ${attrs}>${text}</text>`
  const styles=['@keyframes blink{50%{opacity:0}}.cursor{animation:blink 1.2s steps(1) infinite}']
  const frames=lines.map((s,i)=>{
    const n=s.length
    styles.push(`@keyframes type${i}{0%{transform:translateX(0)}14%,43%{transform:translateX(${n*12}px)}50%,100%{transform:translateX(0)}}
    .t${i}{animation:type${i} 10s steps(${n}) ${-i*5-1.6}s infinite}`)
    return `<clipPath id="clip${i}"><rect class="t${i}" x="-307" y="0" width="350" height="38"/></clipPath>
    ${label(s,`clip-path="url(#clip${i})" textLength="${n*12}" lengthAdjust="spacingAndGlyphs"`)}
    <g clip-path="url(#cursorBox)" class="cursor"><rect class="t${i}" x="33" y="30" width="10" height="3" fill="${color}"/></g>`
  })
  save(name,svg(360,38,lines.join(' '),`<style>${styles.join('\n')}</style>${cat}<clipPath id="cursorBox"><rect x="43" width="317" height="38"/></clipPath>${frames.join('\n')}`))
  save(name+'-still',svg(360,38,lines[0],cat+label(lines[0])))
}
const tools=[
  ['Python',94,'504285','M4 0h4v1h1v4H4v1H2v2H1V7H0V3h5V2H3V1h1zM10 3h1v5H6v1h2v1H7v1H3V7h1V6h6z'],
  ['JavaScript',118,'99502c','M3 1h2v8H4v1H1V9H0V7h2v1h1zM7 1h4v2H8v2h2v1h1v3h-1v1H6V8h3V7H7V6H6V2h1z'],
  ['PowerShell',124,'365a91','M1 1h2v1h1v1h1v1h1v2H5v1H4v1H3v1H1V7h1V6h1V5H2V4H1zM6 8h5v2H6z'],
  ['SQLite',88,'196a77','M2 0h7v1h1v2H1V1h1zM1 4h9v3H1zM1 8h9v2H9v1H2v-1H1z'],
  ['Playwright',122,'336853','M0 1h4v1h3v4H6v1H5V6H2v1h2v2H2V8H1V6H0zM8 3h3v5h-1v1H9v1H8v1H6V9h1V8h1z'],
  ['MCP',76,'883f66','M0 1h4v1h3V1h4v4H7V3H4v2H3v2h1v1h3V7h4v4H7v-2H3V8H2V5H0z']
]
for(const [title,w,bg,icon] of tools){
  save(title.toLowerCase(),svg(w,28,title,`<rect width="${w}" height="28" rx="6" fill="#${bg}"/>
  <path d="${icon}" transform="translate(9 6) scale(1.5)" fill="#fff3d9"/>
  <text x="32" y="19" font-family="system-ui,Segoe UI,Arial,sans-serif" font-size="14" font-weight="600" fill="white">${title}</text>`).replace(`width="${w}" height="28"`,`width="${Math.round(w*24/28)}" height="24"`))
}
