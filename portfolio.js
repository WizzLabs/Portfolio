export const profile = {
  email: 'wizzbot.offi@gmail.com',
  discord: 'wizz_bot',
  links: { GitHub: 'https://github.com/WizzLabs', Reddit: 'https://www.reddit.com/user/Extra_Zone3810/' }
}
const github=profile.links.GitHub+'/'
const v2={
  name:'WizzBot V2', status:'SHIPPED',
  intro:'The completed V2 desk robot uses an ESP8266 and Arduino with Adafruit IO for real-time control from the web.',
  stack:'ESP8266 · Arduino · Adafruit IO',
  links:{'GitHub (V2)':github+'WizzBotv2'}
}
const v3={
  name:'WizzBot V3', status:'IN PRODUCTION',
  intro:'A battery-powered, 3D-printed edge robot built around an ESP32-S3 with 16 MB flash and 8 MB PSRAM. The design includes I2S audio, time-of-flight ranging and a 6-axis IMU. On-device voice and text-to-speech are planned.',
  stack:'ESP32-S3 (N16R8) · C · Arduino · I2S · INMP441 · MAX98357A · VL53L0X · MPU6050'
}
const [nocturnal,deskbot,reflex,organizer]=[
  {
    name:'Nocturnal AI', status:'SHIPPED · LIVE',
    intro:'A full-stack AI assistant routes requests to CHAT, SEARCH or CLARIFY. Flash, Insight, Abyss and Auto modes control inference. It supports cached Tavily live search, vision and client-side voice input and output. Supabase row-level security isolates user data, and AES-256-GCM encrypts user-supplied API keys (BYOK).',
    stack:'Node.js · Express 5 · NVIDIA NIM · Tavily · Supabase · AES-256-GCM',
    lines:['Full-stack AI assistant','CHAT · SEARCH · CLARIFY','Flash · Insight · Abyss · Auto','Cached Tavily search','Vision · Voice I/O','Supabase RLS · BYOK'],
    tools:['Node.js · Express 5','NVIDIA NIM','Tavily','Supabase','AES-256-GCM'],
    links:{'Live Landing':'https://nocturnal-app.vercel.app/','Live App':'https://nocturnal-app.onrender.com/',GitHub:github+'nocturnal-app'}
  },
  {
    name:'WizzBot', status:'V2 SHIPPED · V3 IN PRODUCTION',
    versions:[v2,v3],
    stack:'ESP32-S3 (N16R8) · ESP8266 · C · Arduino · I2S · INMP441 · MAX98357A · VL53L0X · MPU6050 · Adafruit IO',
    lines:['V2 · Web control','ESP8266 · Adafruit IO','V3 · 3D-printed deskbot','16 MB flash · 8 MB PSRAM','I2S · ToF · 6-axis IMU','Voice & TTS planned'],
    tools:['ESP32-S3 (N16R8)','ESP8266 · C · Arduino','I2S · INMP441','MAX98357A','VL53L0X · MPU6050','Adafruit IO'],
    links:v2.links
  },
  {
    name:'Neural Reflex',status:'SHIPPED · LIVE',
    intro:'A minimalist browser game that measures reaction time to the millisecond. It automatically tracks personal bests and treats names on the global leaderboard as case-insensitive.',
    stack:'JavaScript · HTML5 · CSS · Supabase',
    lines:['Browser reaction game','Millisecond timing','Automatic personal bests','Global leaderboard','Case-insensitive names'],
    tools:['JavaScript','HTML5','CSS','Supabase'],
    links:{'Play Live':'https://neuralreflex.vercel.app/',GitHub:github+'Neural-Reflex'}
  },
  {
    name:'File Organizer',status:'SHIPPED',
    intro:'A dependency-free Windows desktop utility that scans files on multiple threads, sorts extensions into 13 categories and previews moves without changing any files.',
    stack:'C++17 · Win32 API · Multi-threaded',tools:['C++17','Win32 API','Multi-threaded'],links:{GitHub:github+'File-Organizer'},
    lines:['Desktop file utility','Dependency-free','13 extension categories','Preview before moving']
  }
]
const xenox={
  name:'XenoX',status:'PUBLIC PRE-RELEASE · v0.1.0',
  intro:'Talk or type with Gemini Live to ask about a document, understand what’s on screen or automate desktop tasks. Review permissions on your computer and pair a phone over local Wi-Fi without an account.',
  platforms:'Windows · macOS · Linux',
  lines:['Personal desktop AI','Voice and text','Screen and document Q&A','Permission-based actions','Local phone pairing'],
  tools:['Gemini Live','Desktop automation','Local network','Windows · macOS · Linux'],
  links:{Downloads:'https://xenox-desktop.pages.dev/', 'GitHub Releases':github+'XenoX-Desktop-Assistant/releases', 'Source':github+'XenoX-Desktop-Assistant'}
}
const resonance={
  name:'Resonance',status:'SHIPPED · LIVE',
  intro:'Step onto a 3D dance floor with a hooded DJ and 16 guests. Shape the music with spatial audio, bass and hall reverb, then switch between first and third person to dance.',
  stack:'Three.js · Web Audio · AudioWorklet · Vite',
  links:{'Enter Resonance':'https://resonance3d.pages.dev/'}
}
export const projects=[nocturnal,deskbot,xenox,organizer]
const racing={
  name:'Maltipilaer Kar Gaim',status:'SHIPPED · LIVE',
  intro:'Race with up to six players on a fresh procedural circuit every round. Drift through monsoon mountains, cherry blossom forests and snowy passes. Arcade handling, dynamic weather, stunt ramps and nitro boosts shape each race. Serverless multiplayer brings everyone together for a cinematic victory sequence.',
  stack:'TypeScript · Three.js · WebGPU · WebGL · Rapier · Trystero · WebRTC · Vite · Cloudflare Pages',
  links:{'Play live':'https://kar-gaim.pages.dev/'}
}
export const sideProjects=[resonance,racing,reflex]
// Index order is independent of the physical pedestal positions.
export const catalog=[
  [racing,'3D racing game','kar-gaim',5],
  [resonance,'Spatial sound lab','resonance',4],
  [xenox,'Desktop assistant','xenox'],
  [projects[0],'AI assistant','nocturnal',0],
  [projects[1],'Desk robot','wizzbot',1],
  [reflex,'Reaction game','reflex',2],
  [projects[3],'Windows utility','organizer',3]
].map(([project,category,id,art])=>({project,category,id,art}))
export const editorial=[...catalog.map(({project})=>project===projects[1]?v2:project),v3]
export function projectIndex(mobile=false){
  return catalog.map(({project,category,id},i)=>{
    const tag=mobile?'a':'button'
    const target=mobile?'href="#'+id+'"':'data-item="'+i+'"'
    return `<${tag} ${target}><i>${String(i+1).padStart(2,'0')}</i><b>${project.name}</b><span>${category}</span>→</${tag}>`
  }).join('')
}
export function specs(p){
  const description=p.versions?p.versions.map(v=>`<p><b>${v.name}</b> — ${v.intro}</p>`).join(''):`<p>${p.intro}</p>`
  const links=Object.entries(p.links||{}).map(([label,url])=>
    `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`).join('')
  return `<div class="status">${p.status}</div>${description}
    <p class="stack"><b>${p.stack?'Skills &amp; tools':'Platforms'}</b> ${p.stack||p.platforms}</p>
    <div class="project-links">${links}</div>`
}
export const introduction=[
  'The creator behind Wizz — engineering AI systems,',
  'embedded hardware, and interactive web worlds.'
]
export const philosophy='I build things to understand them, and break them to understand them better.'
export const processLine='IDEA → BUILD → BREAK → DEBUG → LEARN → BUILD AGAIN'

const questions=[
  ['Who is behind the mask?', "I'm Jithin Rishi—the creator behind Wizz and WizzLabs. I prefer staying low-key online and letting the builds speak first, so this hooded bot is how I show up."],
  ['What drives you to build?', 'Pure curiosity. I love taking ideas apart just to see how software, intelligence, and physical hardware actually work underneath—and putting them back together in cooler ways.'],
  ['What are you exploring right now?', "I've published XenoX for Windows, macOS and Linux. Now I'm pushing edge hardware on WizzBot V3 and experimenting with interactive 3D worlds like this one."],
  ['How can we connect?', `Always down to talk engineering, wild ideas, or collaborations. You can reach me directly at ${profile.email} or check my repos on GitHub.`]
]
function copyButton(label,value){
  return `<button class="copy" aria-label="Copy ${label}">${label==='Discord'?'Discord ':''}<span>${value}</span><strong aria-live="polite">Copy</strong></button>`
}
const contactLinks=`<div class="links">
  ${copyButton('email',profile.email)}
  ${copyButton('Discord',profile.discord)}
  ${Object.entries(profile.links).map(([label,url])=>
    `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}<span>↗</span></a>`).join('')}
</div>`

export function dialogue(){
  return `<div class="dialogue">
    <h2 id="title"><img src="/wizz.svg" alt="">Jithin Rishi <span>· The human behind Wizz</span></h2>
    <div class="conversation">
      <div class="answers" aria-live="polite">
        ${questions.map(([,answer],i)=>`<div ${i?'hidden':''}><p>${answer}</p>
          ${i===3?contactLinks:''}
        </div>`).join('')}
      </div>
      <div class="choices" role="group" aria-label="Ask Wizz">
        ${questions.map(([text],i)=>`<button aria-pressed="${i===0}"><i aria-hidden="true">0${i+1}</i>${text}</button>`).join('')}
      </div>
    </div>
  </div>`
}
export function contact(modal=false){
  return `<small>03 / The Lab${modal?' · Contact &amp; links':''}</small><h2${modal?' id="title"':''}>Jithin Rishi</h2>
    <p>Creator of Wizz &amp; WizzLabs</p>
    ${contactLinks}`
}
export function diagram(index){
  if(index===5)return '<svg class="diagram" viewBox="0 0 140 140" fill="none" stroke="currentColor" aria-hidden="true"><path d="M17 84Q9 58 33 42L84 16C112 5 137 41 114 61L93 78Q83 85 90 101C97 132 56 139 42 119Z" stroke-width="15" opacity=".25"/><path d="M17 84Q9 58 33 42L84 16C112 5 137 41 114 61L93 78Q83 85 90 101C97 132 56 139 42 119Z" stroke-dasharray="6 4" stroke-width="2"/><path d="M45 87V52L74 44V65L45 73M45 62L74 54M55 49V70M65 46V68" stroke-width="2"/></svg>'
  if(index===4)return '<svg class="diagram" viewBox="0 0 140 140" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="70" cy="70" r="61" opacity=".4"/><circle cx="70" cy="70" r="51" stroke-dasharray="1 4"/><path stroke-width="4" stroke-linecap="round" d="M22 66v8M30 60v20M38 50v40M46 61v18M54 39v62M62 25v90M70 48v44M78 60v20M86 39v62M94 52v36M102 57v26M110 64v12M118 68v4"/></svg>'
  const orbits = Array.from({length:9},(_,i)=>`<ellipse cx="70" cy="70" rx="59" ry="26" transform="rotate(${i*20} 70 70)"/>`).join('')
  return `<svg class="diagram" viewBox="0 0 140 140" fill="none" stroke="currentColor" aria-hidden="true">
    <path stroke-dasharray="2 5" opacity=".45" d="M0 70H140M70 0V140"/>
    ${index===3 ? '<path d="M13 111V33H53L66 48H126V111ZM13 111L24 59H136L126 111M37 72H52V84H37ZM61 72H76V84H61ZM85 72H100V84H85ZM37 91H52V103H37ZM61 91H76V103H61ZM85 91H100V103H85Z"/>' : index===2 ? '<circle cx="70" cy="70" r="55"/><circle cx="70" cy="70" r="42"/><circle cx="70" cy="70" r="24"/><path stroke-width="3" d="M1 70H42L51 56L63 100L74 27L87 81L96 70H139"/>' : index===0 ? orbits+'<path d="M70 45L95 70 70 95 45 70zM70 45V95M45 70H95"/>' :
    `<g transform="rotate(-7 70 70)">
      <rect x="20" y="24" width="100" height="69" rx="20"/>
      <rect x="25" y="29" width="90" height="59" rx="16"/>
      <rect x="30" y="34" width="80" height="49" rx="13"/>
      <path d="M54 53V64M86 53V64" stroke-width="6" stroke-linecap="round"/>
      <path d="M60 70Q70 78 80 70"/></g>
      <path d="M60 95V107H80V93M37 112V120Q70 134 103 120V112"/>
      <ellipse cx="70" cy="112" rx="33" ry="6"/>`}
  </svg>`
}
