const root=document.querySelector('#museum')
const toggle=document.querySelector('#fullscreen')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const landscape=matchMedia('(orientation: landscape)')
let began=0,timeout

function clearIntro(){
  root.classList.remove('waking','play')
  clearTimeout(timeout)
  removeEventListener('pointerdown',skip,true)
  removeEventListener('keydown',skip,true)
  removeEventListener('click',skip,true)
}
function skip(e){
  if(root.hidden)return
  clearIntro()
  if(e.type==='keydown'||e.type==='pointerdown'){
    e.stopImmediatePropagation()
    if(e.type==='keydown')e.preventDefault()
  }
}
if(reduced.matches)clearIntro()
else{
  addEventListener('pointerdown',skip,true)
  addEventListener('keydown',skip,true)
  addEventListener('click',skip,true)
}
export function beginIntro(){
  if(!root.classList.contains('waking')||began)return
  began=performance.now()
  root.classList.add('play')
  timeout=setTimeout(clearIntro,2500)
}
export function wakeProgress(now){
  if(!root.classList.contains('waking'))return 1
  const t=began?Math.max(0,Math.min(1,(now-began)/2500)):0
  return t*t*(3-2*t)
}

const current=()=>document.fullscreenElement||document.webkitFullscreenElement
const supported=document.fullscreenEnabled||document.webkitFullscreenEnabled
const isTouch=()=>navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches
toggle.hidden=!supported
let locked=false
function sync(){
  const on=current()===root
  toggle.setAttribute('aria-pressed',String(on))
  toggle.setAttribute('aria-label',on?'Exit fullscreen':'Enter fullscreen')
  if(!on&&locked){
    screen.orientation?.unlock?.()
    locked=false
  }
}
export async function exitFullscreen(){
  if(current()!==root)return
  try{await (document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch{}
}
async function fullscreen(){
  if(!supported||current()||root.hidden)return
  try{
    if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'})
    else await root.webkitRequestFullscreen()
    if(landscape.matches&&isTouch()&&screen.orientation?.lock){
      await screen.orientation.lock('landscape')
      locked=true
    }
  }catch{
    // Browser or embedded preview can deny either capability independently.
    // The responsive canvas stays usable in the normal viewport.
  }
  sync()
}
toggle.onclick=()=>current()===root?exitFullscreen():fullscreen()
document.addEventListener('fullscreenchange',sync)
document.addEventListener('webkitfullscreenchange',sync)
export function onEnter(){
  if(isTouch()&&landscape.matches)fullscreen()
}
