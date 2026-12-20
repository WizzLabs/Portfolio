import {catalog,projectIndex,editorial,contact,diagram,specs,introduction,philosophy,processLine} from './portfolio.js'
import {exitFullscreen} from './experience.js'

const $ = selector => document.querySelector(selector)
$('#intro-copy').textContent=introduction.join(' ')
$('.intro blockquote').textContent=philosophy
$('.intro .process').textContent=processLine
$('.project-index').innerHTML=projectIndex(true)
$('#projects').innerHTML = editorial.map((p,i)=>{
  const illustration=i===catalog.length?1:catalog[i].art
  return `${i===catalog.length?'<small class="archive-label">In production</small>':''}
    <article id="${catalog[i]?.id??'wizzbot-v3'}">
      <div class="heading"><h2>${p.name}</h2>${illustration===undefined?'':diagram(illustration)}</div>
      ${specs(p)}
    </article>`
}).join('')
$('#contact').innerHTML = contact()

document.addEventListener('click', async e=>{
  const copy = e.target.closest('.copy')
  if(!copy) return
  const label = copy.querySelector('strong')
  try {
    await navigator.clipboard.writeText(copy.querySelector('span').textContent)
    label.textContent = 'Copied ✓'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(copy.querySelector('span'))
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    label.textContent = 'Select & copy'
  }
  setTimeout(()=>label.textContent='Copy',2200)
})

// Keep the portrait entry point free of WebGL downloads and GPU work.
const portrait = matchMedia('(orientation: portrait) and (max-width: 1024px), (orientation: portrait) and (pointer: coarse)')
let viewer, loading, fallback = false
async function switchMode(){
  const editorial = portrait.matches || fallback
  $('#museum').hidden = editorial
  $('main').hidden = !editorial
  document.documentElement.classList.toggle('editorial', editorial)
  if(editorial){
    exitFullscreen()
    $('dialog').close()
    viewer?.pause()
    return
  }
  if(!viewer){
    loading ??= import('./viewer.js')
    try {
      const module = await loading
      if(portrait.matches) return
      viewer ??= module.createViewer()
    } catch(error) {
      console.error(error)
      fallback = true
      $('#rotate').textContent = '3D unavailable · Portfolio view'
      return switchMode()
    }
  }
  viewer.resume()
}
portrait.addEventListener('change',switchMode)
switchMode()
