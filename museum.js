import * as T from 'three'
import {materials, texture} from './materials.js'
import {atmosphere as createAtmosphere} from './atmosphere.js'
import {deskbot, nocturnal, reflex, equalizer, racer, xenoxOrb, organizer} from './artifacts.js'
import {projects,sideProjects,introduction,philosophy,processLine} from './portfolio.js'
import {lab} from './lab.js'

export const stations=projects.map((_,i)=>(i-(projects.length-1)/2)*10)
import {arrival} from './arrival.js'
import {labZ,aisleZ,deskX,archiveX} from './navigation.js'
export {labZ,aisleZ,deskX,archiveX}
export function museum(scene,labels,camera){
  const box=new T.BoxGeometry(),plane=new T.PlaneGeometry()
  const m=materials()
  const {black,concrete,side,brass,floor,slate,light,glass}=m
  const batches=new Map()
  function block(material,x,y,z,w,h,d){
    if(!batches.has(material)) batches.set(material,[])
    batches.get(material).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  }
  function mesh(geometry,material,x,y,z,parent=scene){
    const obj=new T.Mesh(geometry,material)
    parent.add(obj)
    obj.position.set(x,y,z)
    return obj
  }
  const halo=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#ffb556');g.addColorStop(.28,'#ff841972');g.addColorStop(1,'#ff850000')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const glowMaterial=new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.46})
  function glow(x,y,z,w,h,flat=false){
    const a=mesh(plane,glowMaterial,x,y,z)
    a.scale.set(w,h,1)
    if(flat) a.rotation.x=-Math.PI/2
    return a
  }
  function sign(txt,x,y,z,w,h,color='#ffe0ac',font='Arial'){
    const width=w>4?1536:768
    const map=texture(width,width*h/w,(c,W,H)=>{
      c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font=H*.76+'px '+font
      c.fillText(txt,W/2,H*.54,W*.96)
    })
    const a=mesh(plane,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z,labels)
    a.scale.set(w,h,1)
    return a
  }

  scene.add(new T.HemisphereLight(0xe3edff,0x68594b,1.42))
  const sun=new T.DirectionalLight(0xfff3de,1.5)
  sun.position.set(-14,14,5)
  scene.add(sun)
  function lamp(z,y,power,x=0,range=10){
    const l=new T.PointLight(0xffae65,power,range)
    l.position.set(x,y,z)
    scene.add(l)
    return l
  }

  const doors=arrival({scene,block,mesh,sign,lamp,glow,m})
  for(const s of [-1,1])block(black,s*5.55,2.97,-.12,6.35,5.94,.16)

  // The narrow entrance opens onto a single wide exhibition floor.
  block(black,0,7,-7,18,.4,14)
  block(black,0,7,-25,46,.4,22)
  for(let i=0;i<18;i++){
    const edge=i<7?4:11
    for(let j=-edge;j<=edge;j++)block(slate,j*2,-.11,-1-i*2,1.996,.22,1.996)
  }
  for(const s of [-1,1]){
    block(black,s*8.8,3,-7,.3,8,14)
    block(black,s*15.5,3.4,-14,14,6.8,.3)
    block(brass,s*2,.006,-12,.04,.01,24)
    for(let z=-2;z>-14;z-=4){
      block(side,s*5,3.4,z,1,6.8,1)
      block(light,s*4.48,3,z,.04,6,.08)
      block(light,s*3,6.76,z,.1,.05,3.6)
    }
    // The gallery retains its suspended smoked-glass markers and workbenches.
    const x=s*20.64
    block(glass,x,3.63,-33,1.9,.72,.045)
    for(const dx of [-.72,.72])block(brass,x+dx,5.38,-33,.022,2.84,.022)
    block(brass,x,3.27,-33,1.9,.038,.065)
    sign(s<0?'← PLAY':'LAB →',x,3.62,-32.96,1.65,.21)
    block(black,x,.95,-33,1.6,.16,3.2)
    for(const dz of [-1,1])block(side,x,.44,-33+dz,1.24,.88,.14)
    block(light,x,.86,-33,1.51,.03,3.1)
    for(let j=0;j<4;j++)block(side,x,1.13,-33+.23*j,.55,.2,.18)
  }
  block(black,0,3.4,-35.8,45,7,.4)
  block(brass,0,.006,-24,42,.01,.04)
  for(const x of [-20,-10,0,10,20]){
    block(side,x,3.4,-34.7,.64,6.8,1)
    block(light,x,3.36,-34.18,.063,6.1,.03)
    block(light,x,6.78,-25,.055,.035,18)
  }
  block(black,0,4.45,-13,9,4.6,.45)
  block(light,0,2.16,-12.75,9,.035,.03)
  sign('01     /     ABOUT ME',0,5.98,-12.73,4,.31)
  sign('Jithin Rishi',0,5.12,-12.73,8,1.24,'#eae6df','Georgia')
  introduction.forEach((line,i)=>sign(line,0,4.23-i*.416,-12.72,8.1,.405,'#eae6df'))
  block(brass,0,2.882,-12.73,8.39,1.047,.05)
  block(black,0,2.882,-12.69,8.33,.993,.04)
  sign(philosophy,0,3.065,-12.64,8.22,.292,'#ffe4bf','Georgia')
  sign('—  '+processLine,0,2.658,-12.64,7.96,.234,'#ffc376')
  lamp(-11,2,28)

  // Concrete ceiling bays with recessed reveals and suspended spot housings.
  for(let z=-15;z>=-35;z-=5){
    block(side,0,6.63,z,44,.3,.33)
    block(black,0,6.45,z,44,.065,.39)
  }
  for(let x=-20;x<=20;x+=5){
    block(side,x,6.64,-25,.26,.29,22)
    block(brass,x,6.47,-25,.035,.055,22)
  }
  for(let z=-1;z>=-13;z-=3)block(side,0,6.56,z,9,.46,.36)
  const artifacts=[nocturnal(),deskbot(),xenoxOrb(),organizer()]
  stations.forEach((center,index)=>{
    const p=projects[index],z=labZ
    mesh(new T.CylinderGeometry(.24,.205,.34,24),black,center,6.65,z)
    mesh(new T.CylinderGeometry(.15,.15,.04,24),light,center,6.47,z)
    block(black,center,3.4,z-1.3,9,6.8,.36)
    sign('02    /    SHOWCASE',center,5.07,z-1.08,4,.26)
    sign(p.name,center,4.39,z-1.08,7,.86,'#eae6df','Georgia')
    sign(p.status,center,3.73,z-1.08,5.2,.25)
    for(const s of [-1,1]){
      const x=center+s*3
      block(black,x,1.95,z,2.86,3.1,.18)
      block(brass,x,3.5,z+.09,2.86,.04,.04)
      block(light,x,3.5,z+.12,2.86,.012,.01)
      sign(s<0?'THE PROJECT':'SKILLS & TOOLS',x,3.05,z+.11,2.42,.255)
      const lines=s<0?p.lines:p.tools
      lines.forEach((line,i)=>sign(line,x,2.57-i*.336,z+.11,2.58,.216,'#eae6df'))
    }
    block(black,center,.48,z,2,.96,2)
    block(brass,center,.97,z,2,.04,2)
    mesh(new T.CylinderGeometry(.83,.83,.04,64),light,center,1,z)
    sign('0'+(index+1),center,.54,z+1.02,1.6,.37,'#ffd8a8','Georgia')
    lamp(z+.65,2.35,14,center)
    glow(center,2,z-1,4,4)
    artifacts[index].position.set(center,2.12,z)
    scene.add(artifacts[index])
  })

  // Facing west, screen-right points toward negative Z.
  block(black,archiveX-.32,3.4,-25,.4,7,22)
  const sideArt=[equalizer(),racer(),reflex()]
  sideProjects.forEach((project,i)=>{
    const z=aisleZ+(1-i)*3.48
    function label(txt,y,w,h,font){
      sign(txt,archiveX+.19,y,z,w,h,'#ffe0ac',font).rotation.y=Math.PI/2
    }
    block(side,archiveX,2.48,z,.3,4.1,3.31)
    for(const y of [.46,4.5])block(brass,archiveX+.16,y,z,.04,.06,5.02)
    block(light,archiveX+.17,4.44,z,.04,.025,3.3)
    label(project.status,4.05,3,.23)
    if(i===1){
      label('Maltipilaer',3.64,2.8,.44,'Georgia')
      label('Kar Gaim',3.22,2.6,.44,'Georgia')
    }else label(project.name,3.48,3,.53,'Georgia')
    label(['Spatial sound lab','3D racing · 1–6 players','Reaction game'][i],1.27,3,.24)
    label('INSPECT   ↗',.81,2,.21)
    const mount=new T.Group()
    mount.rotation.y=Math.PI/2
    mount.position.set(archiveX+.47,2.28,z)
    mount.scale.setScalar(i===1?.63:.73)
    mount.add(sideArt[i])
    scene.add(mount)
    lamp(z,3.9,9,archiveX+2)
  })

  // Right wing. Rotate the lab's local -Z viewing direction onto world +X.
  for(const z of [-18.5,-33.5])block(side,22,3.4,z,.56,6.8,9)
  block(black,22,5.65,aisleZ,.56,2.3,6)
  sign('03   /   THE LAB',21.69,5.05,aisleZ,4,.36).rotation.y=-Math.PI/2
  for(const s of [-1,1]){
    block(light,21.69,2.26,aisleZ+s*3,.045,4.52,.055)
    block(black,23.75,2.4,aisleZ+s*3.16,3.5,4.9,.32)
    block(brass,23.75,.01,aisleZ+s*2,3.5,.012,.04)
    block(black,25.49,2.7,aisleZ+s*4.45,.18,5.4,2.98)
  }
  block(black,23.75,4.68,aisleZ,3.5,.35,6.32)
  for(let i=0;i<7;i++)for(let j=-4;j<=4;j++)block(slate,24+2*i,-.11,aisleZ+j*2,1.996,.22,1.996)
  const wing=new T.Group(),wingLabels=new T.Group()
  for(const group of [wing,wingLabels]){
    group.rotation.y=-Math.PI/2
    group.position.set(deskX,0,aisleZ)
  }
  scene.add(wing)
  labels.add(wingLabels)
  const {monitor,wizz,updateLab}=lab({
    wing,wingLabels,
    m,
    block:(mat,x,y,z,w,h,d)=>block(mat,deskX-z,y,aisleZ+x,d,h,w),
    mesh:(g,mat,x,y,z)=>mesh(g,mat,x,y,z,wing),
    lamp:(z,y,power,x,range)=>lamp(aisleZ+x,y,power,deskX-z,range),
    sign:(...args)=>{const label=sign(...args);wingLabels.add(label);return label},
    glow:(...args)=>{const halo=glow(...args);wing.add(halo);return halo}
  })
  // Draw solid foreground meshes before the lit slats and concrete behind them.
  wing.traverse(part=>{
    if(part.isMesh&&!part.material.transparent)part.renderOrder=-1
  })
  for(const [material,list] of batches){
    const a=new T.InstancedMesh(box,material,list.length)
    list.forEach((v,i)=>a.setMatrixAt(i,v))
    if(material===black)a.renderOrder=1
    scene.add(a)
  }
  const atmosphere=createAtmosphere(scene,camera,stations,labZ,deskX,aisleZ,slate.roughnessMap)
  return {artifacts,sideArt,doors,monitor,wizz,atmosphere,updateLab}
}
