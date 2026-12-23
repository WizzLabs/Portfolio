import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {ground} from './navigation.js'
import {createWalker} from './walker.js'
import {beginIntro,wakeProgress,onEnter} from './experience.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {museum,stations,labZ,aisleZ,deskX,archiveX} from './museum.js'
import {catalog,projectIndex,dialogue,contact,projects,diagram,sideProjects,specs} from './portfolio.js'

const $=s=>document.querySelector(s)
const {smoothstep}=T.MathUtils
const desk=3+stations.length,lastStation=desk-1
const rooms=['The Arrival','Entrance Hall','The Showcase',...stations.map(()=>'The Showcase'),'The Lab']
const numbers=['00 / Exterior','01 / About me','02 / Panorama',...stations.map((_,i)=>'02 / Exhibit 0'+(i+1)),'03 / Contact']
const actions=['Enter Museum','Explore the Showcase','Start with Nocturnal AI',...projects.map(p=>'Inspect '+p.name),'Get in touch']
const stopNames=['Arrival','Entrance','Panorama',...projects.map(p=>p.name),'Lab']
const forward=stopNames.map((_,i)=>i>=3?stopNames[i+1]:'')

export function createViewer(){
  const canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  const scene=new T.Scene(),labels=new T.Scene()
  const environment=new RoomEnvironment()
  const pmrem=new T.PMREMGenerator(renderer)
  scene.environment=pmrem.fromScene(environment,.045).texture
  scene.environmentIntensity=.23
  environment.dispose()
  pmrem.dispose()
  const camera=new T.PerspectiveCamera(56,1,.045,120)
  scene.background=new T.Color(0x8291a1)
  labels.fog=scene.fog=new T.FogExp2(0x8395a6,.033)
  const {artifacts,sideArt,doors,monitor,wizz,atmosphere,updateLab}=museum(scene,labels,camera)
  const composer=new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene,camera))
  const bloom=new UnrealBloomPass(new T.Vector2(1,1),.105,.22,.48)
  composer.addPass(bloom)
  // Bloom writes into the original scene buffer. Preserve its depth for occluded signs.
  const lettering=new RenderPass(labels,camera)
  lettering.clear=false
  composer.addPass(lettering)
  composer.addPass(new OutputPass())
  const walker=createWalker(stations)
  const {pos,keys}=walker
  const dialog=$('dialog'),nav=[...document.querySelectorAll('nav button')]
  let floorWalk=false,room=0,drag,previous=0,animation,active=false,archiveView=false
  function recenter(){
    walker.center(room,archiveView)
    drag=null
    $('#recenter').hidden=true
  }
  $('#recenter').onclick=recenter
  showRoom(0)
  let audio,enabled=false
  // Scale the 3D buffer only. Keep HUD and dialogue at full display resolution.
  let scale=1,elapsed=0,frames=0,slowFrames=0,fastWindows=0,redraw=false
  function adapt(dt){
    if(!dt||document.hidden)return
    elapsed+=dt
    frames++
    if(dt>.022)slowFrames++
    if(elapsed<1.5)return
    const fps=frames/elapsed
    fastWindows=fps>58&&slowFrames<3?fastWindows+1:0
    let next=scale
    if(fps<53&&slowFrames>4)next=Math.max(.72,scale-.14)
    else if(fastWindows>=5)next=Math.min(1,scale+.14)
    frames=elapsed=slowFrames=0
    if(next===scale)return
    scale=next
    fastWindows=0
    resize()
  }
  function resize(){
    if(!active) return
    camera.aspect=innerWidth/innerHeight
    camera.fov=Math.max(55,68/camera.aspect)
    camera.updateProjectionMatrix()
    redraw=true
    const ratio=scale*Math.min(devicePixelRatio,1.6,Math.sqrt(2100000/(innerWidth*innerHeight)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth,innerHeight,false)
    composer.setPixelRatio(ratio)
    composer.setSize(innerWidth,innerHeight)
    bloom.setSize(innerWidth*ratio*.6,innerHeight*ratio*.6)
  }
  addEventListener('resize',resize)
  function jump(index,researchView=false){
    if(index<0||index>desk)return
    floorWalk=false
    archiveView=researchView
    drag=null
    $('#recenter').hidden=true
    walker.jump(index,researchView)
    showRoom(index)
  }
  $('#home').onclick=()=>jump(0)
  nav.forEach((button,i)=>button.onclick=()=>jump([1,2,desk][i]))
  $('#prev').onclick=()=>jump(archiveView?3:room-1)
  $('#next').onclick=()=>archiveView?inspect(sideProjects[2]):jump(room+1)
  $('#race').onclick=()=>inspect(sideProjects[1])
  $('#archive').onclick=()=>jump(3,true)
  function openPanel(html){
    unlock()
    clearHover()
    $('dialog article').innerHTML=html
    walker.reset();drag=null
    if(!dialog.open)dialog.showModal()
    else $('#close').focus()
    dialog.scrollTop=0
  }
  const directory=$('#directory')
  directory.disabled=false
  directory.textContent='Projects · '+String(catalog.length).padStart(2,'0')
  directory.onclick=showIndex
  function showIndex(){
    openPanel(`<small>WizzLabs / Index</small><h2 id="title">Projects</h2><div class="project-index">${projectIndex()}</div>`)
    dialog.querySelectorAll('[data-item]').forEach(button=>button.onclick=()=>{
      const {project,art,category}=catalog[button.dataset.item]
      openPanel(`<button class="back-index">← All projects</button>${art===undefined?'':diagram(art)}
        <small>${category}</small><h2 id="title">${project.name}</h2>${specs(project)}`)
      $('.back-index').onclick=showIndex
    })
  }
  function inspect(p){
    if(!p)return openPanel(contact(true))
    const index=projects.indexOf(p)
    const tag=index>=0?'Showcase / Exhibit 0'+(index+1):'Showcase / Music & Games'
    const art=catalog.find(item=>item.project===p)?.art
    openPanel(`${art===undefined?'':diagram(art)}<small>${tag}</small><h2 id="title">${p.name}</h2>
      ${specs(p)}
      ${index>=0?`<button class="advance">${forward[index+3]} →</button>`:''}`)
    const advance=$('.advance')
    if(advance)advance.onclick=()=>{dialog.close();jump(index+4)}
  }
  function wallProject(z){
    return sideProjects[T.MathUtils.clamp(Math.round((aisleZ-z)/3.48)+1,0,2)]
  }
  function interact(){
    if(archiveView){
      aimAt(hover?.x??innerWidth/2,hover?.y??innerHeight/2)
      const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(1,0,0),-archiveX),new T.Vector3())
      inspect(wallProject(point?.z??aisleZ))
      return
    }
    if(room<3){jump(room+1);return}
    inspect(projects[room-3])
  }
  $('#action').onclick=()=>{
    if(archiveView)return inspect(sideProjects[0])
    if(room===0)onEnter()
    interact()
  }
  $('#close').onclick=()=>dialog.close()
  function talk(){
    openPanel(dialogue())
    const choices=dialog.querySelectorAll('.choices button')
    const answers=dialog.querySelectorAll('.answers>div')
    choices.forEach((choice,index)=>choice.onclick=()=>{
      choices.forEach((button,i)=>{
        button.setAttribute('aria-pressed',String(index===i))
        answers[i].hidden=index!==i
      })
    })
  }

  const locked=()=>document.pointerLockElement===canvas
  const status=$('#lock-status')
  let noticeTimer
  function unlock(){
    if(locked())document.exitPointerLock()
  }
  function lockFailed(){
    if(!active||dialog.open||locked())return
    status.textContent='Mouse lock unavailable · Drag to look'
    status.hidden=false
    clearTimeout(noticeTimer)
    noticeTimer=setTimeout(()=>status.hidden=true,2800)
  }
  if(!canvas.requestPointerLock)$('#lock-key').hidden=true
  document.addEventListener('pointerlockerror',lockFailed)
  document.addEventListener('pointerlockchange',()=>{
    const on=locked()
    if(on&&(!active||dialog.open)){unlock();return}
    clearTimeout(noticeTimer)
    drag=null
    clearHover()
    $('#reticle').hidden=!on
    $('#lock-key').hidden=on
    $('#recenter').hidden=true
    status.textContent=on?'Q Unlock':''
    status.hidden=!on
  })
  document.addEventListener('mousemove',e=>{
    if(locked()&&!dialog.open&&(e.movementX||e.movementY)){
      walker.look(e.movementX*.0024,e.movementY*.0024)
    }
  })
  addEventListener('keydown',e=>{
    if(!active||dialog.open||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.code==='Escape'){unlock();return}
    if(e.code==='KeyQ'){
      if(e.repeat)return
      if(locked())unlock()
      else {
        try{canvas.requestPointerLock()?.catch(lockFailed)}catch{lockFailed()}
      }
      return
    }
    if(e.code==='Space'){
      e.preventDefault()
      if(!e.repeat)walker.leap()
      return
    }
    if(e.code==='KeyR'){recenter();return}
    if(e.code==='KeyE'){
      if(e.repeat)return
      if(pos.x>22){
        aimAt(hover?.x??innerWidth/2,hover?.y??innerHeight/2)
        if(labTarget()==='wizz'){talk();return}
      }
      interact()
      return
    }
    keys.add(e.code)
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  const pad=$('#stick'),knob=$('#stick span')
  let finger=null
  function steer(e){
    if(finger!==e.pointerId)return
    const rect=pad.getBoundingClientRect()
    const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2
    const length=Math.max(rect.width*.32,Math.hypot(dx,dy))
    walker.stick.x=dx/length
    walker.stick.z=dy/length
    knob.style.transform='translate('+dx/length*27+'px,'+dy/length*27+'px)'
  }
  function releasePad(){
    finger=null;walker.stick.x=walker.stick.z=0
    knob.style.transform=''
  }
  pad.onpointerdown=e=>{finger=e.pointerId;pad.setPointerCapture(finger);steer(e)}
  pad.onpointermove=steer
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=releasePad
  addEventListener('blur',()=>{unlock();walker.reset();releasePad();drag=null})
  let lastScroll=-Infinity
  canvas.onwheel=e=>{
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
    if(Math.abs(delta)>3&&performance.now()-lastScroll>620){
      lastScroll=performance.now()
      jump(room+Math.sign(delta))
    }
  }
  const hint=$('#hint'),ray=new T.Raycaster()
  const prompts={contact:'Contact & links',wizz:'Talk to Wizz'}
  let hover=null
  function clearHover(){
    hover=null
    hint.hidden=true
    canvas.style.cursor=''
  }
  function aimAt(x,y){
    ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
  }
  function labTarget(){
    if(pos.x<=22)return
    // Respect depth where Wizz overlaps the display, including during rotation.
    const hit=ray.intersectObjects([wizz.body,monitor],true)[0]
    if(hit)return hit.object===monitor||hit.object.parent===monitor?'contact':'wizz'
  }
  let lastHoverCheck=-Infinity
  function updateHover(now){
    const center=locked()
    if(!hover&&!center)return
    const x=center?innerWidth/2:hover.x,y=center?innerHeight/2:hover.y
    // Do not raycast the high-detail hood mesh on every animation frame.
    // Click and keyboard interactions always use a fresh ray.
    if(now-lastHoverCheck<50)return
    lastHoverCheck=now
    aimAt(x,y)
    const text=prompts[labTarget()]
    hint.hidden=!text
    canvas.style.cursor=text?'pointer':''
    if(!text)return
    if(hint.textContent!==text)hint.textContent=text
    hint.style.left=(center?x-hint.offsetWidth/2:Math.min(x+15,innerWidth-hint.offsetWidth-12))+'px'
    hint.style.top=(center?y+17:Math.max(12,y-50))+'px'
  }
  canvas.onpointerleave=clearHover
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    if(locked()){
      aimAt(innerWidth/2,innerHeight/2)
      const target=labTarget()
      if(target==='wizz')talk()
      else if(target==='contact')openPanel(contact(true))
      else if(pos.x<=22)interact()
      return
    }
    if(drag)return
    clearHover()
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
  }
  canvas.onpointermove=e=>{
    if(locked())return
    if(!drag&&e.pointerType==='mouse'&&pos.x>22)hover={x:e.clientX,y:e.clientY}
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<6)return
    drag.moved=true
    // Incremental deltas let the user reverse immediately at a clamp.
    const gain=Math.min(.006,2.7/Math.min(innerWidth,innerHeight))
    walker.look(dx*gain,dy*gain)
    $('#recenter').hidden=false
    drag.x=e.clientX
    drag.y=e.clientY
  }
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(drag?.id===e.pointerId)drag=null
  }
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6){
      aimAt(e.clientX,e.clientY)
      const target=labTarget()
      const hit=new T.Vector3()
      const groundHit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-ground(pos.z)),new T.Vector3())
      if(target){
        if(target==='contact')openPanel(contact(true))
        else talk()
      }else if(pos.z<-13&&ray.ray.intersectPlane(new T.Plane(new T.Vector3(1,0,0),-archiveX),hit)
        &&Math.abs(hit.z-aisleZ)<5.2&&hit.y>=.4&&hit.y<4.55){
        if(archiveView||pos.x< -12)inspect(wallProject(hit.z))
        else jump(3,true)
      }else if(pos.x<21.7&&pos.z<-12&&ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),-labZ),hit)&&hit.y>=0&&hit.y<=6.8){
        const i=stations.findIndex(x=>Math.abs(hit.x-x)<4.8)
        if(i>=0){
          if(room===i+3&&!archiveView)inspect(projects[i])
          else jump(i+3)
        }else if(hit.x>19)jump(desk)
        else if(hit.x< -19)jump(3,true)
      }else if(groundHit&&groundHit.distanceTo(camera.position)<22&&walker.walkTo(groundHit.x,groundHit.z)){
        floorWalk=true
        archiveView=false
        showRoom(walker.nearest())
      }else if(room<2){
        if(room===0)onEnter()
        jump(room+1)
      }
    }
    drag=null
  }
  $('#sound').onclick=async()=>{
    if(!audio){
      audio=new AudioContext()
      const gain=audio.createGain();gain.gain.value=.025;gain.connect(audio.destination)
      for(const f of [73.42,110,146.6]){
        const tone=audio.createOscillator();tone.frequency.value=f;tone.connect(gain);tone.start()
      }
    }
    enabled=!enabled
    if(enabled)await audio.resume()
    else await audio.suspend()
    $('#sound').setAttribute('aria-pressed',String(enabled))
  }

  function showRoom(index){
    room=index
    $('footer h1').textContent=archiveView?'Music & Games':rooms[room]
    $('#number').textContent=archiveView?'02 / Showcase':numbers[room]
    $('#action').textContent=archiveView?'Resonance':actions[room]
    $('#action').disabled=false
    $('#prev').hidden=room<2
    $('#prev').setAttribute('aria-label','Back to '+(archiveView?'Nocturnal AI':stopNames[room-1]))
    $('#next').hidden=!archiveView&&!forward[room]
    $('#next').textContent=archiveView?'Neural Reflex ↗':forward[room]?forward[room]+' →':''
    $('#race').hidden=!archiveView
    $('#archive').hidden=archiveView||room<2||room>lastStation
    nav.forEach((button,i)=>button.classList.toggle('active',i+1===Math.min(room===desk?3:2,room)))
  }
  function frame(now){
    if(!active)return
    const dt=Math.min(.15,Math.max(0,(now-previous)/1000))
    previous=now
    if(dialog.open&&!redraw){
      animation=requestAnimationFrame(frame)
      return
    }
    if(!dialog.open){
      walker.update(dt)
      if(!$('#museum').classList.contains('waking'))adapt(dt)
    }
    redraw=false
    const {x,z}=pos
    if(walker.manual||!walker.walking&&floorWalk){
      const index=walker.nearest(),preview=walker.facingArchive()
      if(room!==index||preview!==archiveView){
        archiveView=preview
        showRoom(index)
      }
      floorWalk=false
    }
    const doorOpen=1-smoothstep(Math.abs(z-.61),1.9,6.7)
    doors.forEach((door,i)=>door.position.x=(i?1:-1)*(1.15+2.31*doorOpen))
    const outside=smoothstep(z,0,13)
    scene.fog.density=.019-.0025*outside
    scene.fog.color.set(0x121316).lerp(scene.background,outside)
    const studio=smoothstep(x,22,25)
    const baseFov=Math.max(55+studio*4,2*Math.atan((.74+.19*studio)/camera.aspect)*180/Math.PI)
    const wideFov=Math.max(baseFov,2*Math.atan(1.23/camera.aspect)*180/Math.PI)
    const panorama=(1-smoothstep(Math.abs(z+16),0,9))*(1-smoothstep(Math.abs(x),0,16))
    camera.fov=baseFov+(wideFov-baseFov)*panorama
    camera.updateProjectionMatrix()
    const awake=wakeProgress(now)
    camera.position.set(x,pos.height-(1-awake)*.79,z)
    camera.rotation.set(pos.pitch-(1-awake)*.19,pos.yaw,pos.roll+.042*(1-awake),'YXZ')
    atmosphere(now,outside)
    if(x>13)updateLab(now)
    // The lab's local +Z points back along the corridor.
    if(z< -10||x>17)wizz.update(now,dt,room===desk&&x>17,{x:z-aisleZ,z:deskX-x})
    artifacts[0].rotation.set(now*.00018,now*.00041,0)
    artifacts[1].rotation.y=Math.sin(now*.00069)*.52
    artifacts[3].userData.tick(now)
    artifacts[2].userData.tick(now)
    sideArt.forEach(art=>art.userData.tick(now))
    artifacts.forEach((artifact,i)=>artifact.position.y=2.14+.055*Math.sin(now*.002+i))
    composer.render(dt)
    updateHover(now)
    beginIntro()
    animation=requestAnimationFrame(frame)
  }
  return {
    pause(){
      active=false
      unlock()
      clearHover()
      cancelAnimationFrame(animation)
      releasePad()
      walker.reset()
      recenter()
      if(enabled)audio.suspend()
    },
    resume(){
      if(active)return
      active=true
      if(enabled)audio.resume()
      resize()
      previous=performance.now()
      frame(previous)
    }
  }
}
