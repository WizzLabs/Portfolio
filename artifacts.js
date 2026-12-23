import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const amber = new T.Color(0xffab3c).multiplyScalar(2.15)
const luminous = new T.MeshBasicMaterial({color:amber})
const contour = new T.LineBasicMaterial({color:amber,transparent:true,opacity:.85})
const wire = new T.MeshBasicMaterial({color:amber,wireframe:true,transparent:true,opacity:.28,depthWrite:false})
const tinted = new T.MeshBasicMaterial({color:0xff890b,transparent:true,opacity:.22,depthWrite:false})

function part(parent,geometry,material,x=0,y=0,z=0){
  const obj=new T.Mesh(geometry,material)
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}

export function deskbot(){
  const bot=new T.Group()
  function shell(geometry,y){
    const body=part(bot,geometry,tinted,0,y)
    body.add(new T.LineSegments(new T.EdgesGeometry(geometry,10),contour))
    return body
  }
  shell(new RoundedBoxGeometry(1.65,1.1,.86,3,.22),.24)
  const face=part(bot,new RoundedBoxGeometry(1.42,.86,.06,3,.18),
    new T.MeshBasicMaterial({color:0x281505}),0,.24,.436)
  face.add(new T.LineSegments(new T.EdgesGeometry(face.geometry,9),contour))
  for(const s of [-1,1]){
    part(bot,new T.CapsuleGeometry(.064,.125,4,12),luminous,s*.29,.3,.48)
    part(bot,new T.CylinderGeometry(.2,.2,.11,20),wire,s*.84,.19).rotation.z=Math.PI/2
  }
  const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.15,.11,.48),new T.Vector3(0,-.04,.48),new T.Vector3(.15,.11,.48))
  part(bot,new T.TubeGeometry(smile,12,.014,6),luminous)
  shell(new T.CylinderGeometry(.18,.23,.3,12),-.46)
  shell(new T.CylinderGeometry(.48,.63,.24,16),-.72)
  part(bot,new T.TorusGeometry(.61,.014,6,48),luminous,0,-.83).rotation.x=Math.PI/2
  return bot
}

export function nocturnal(){
  const group=new T.Group()
  const core=part(group,new T.IcosahedronGeometry(.47),tinted)
  core.add(new T.LineSegments(new T.EdgesGeometry(core.geometry),contour))
  part(group,new T.OctahedronGeometry(.25,1),wire)
  for(let i=0;i<6;i++){
    const ring=part(group,new T.TorusGeometry(.93,.008,5,96),luminous)
    ring.rotation.set(.35*i,.47*i,.2*i)
    part(ring,new T.SphereGeometry(.041,10,8),luminous,.93)
  }
  return group
}

export function reflex(){
  const target=new T.Group()
  for(const radius of [.33,.7,.94]){
    part(target,new T.TorusGeometry(radius,.012,6,96),luminous)
  }
  const points=[[-1.18,0],[-.52,0],[-.33,.23],[-.15,-.45],[.05,.67],[.27,-.16],[.43,0],[1.18,0]]
  const trace=new T.CurvePath()
  for(let i=1;i<points.length;i++){
    trace.add(new T.LineCurve3(new T.Vector3(...points[i-1],.08),new T.Vector3(...points[i],.08)))
  }
  part(target,new T.TubeGeometry(trace,160,.024,6),luminous)
  const dot=part(target,new T.SphereGeometry(.07,12,8),luminous)
  target.userData.tick=time=>{
    const phase=time%1600/1600
    dot.position.copy(trace.getPoint(phase))
    target.children[0].scale.setScalar(1+1.7*phase)
    target.rotation.y=.24*Math.sin(time*.001)
  }
  return target
}

export function organizer(){
  const folder=new T.Group()
  const back=new T.Shape()
  back.moveTo(-.98,-.71)
  for(const [x,y] of [[-.98,.7],[-.32,.7],[-.12,.49],[.98,.49],[.98,-.71]])back.lineTo(x,y)
  const geometry=new T.ExtrudeGeometry(back,{depth:.055,bevelEnabled:false})
  const cover=part(folder,geometry,tinted,0,0,-.32)
  cover.add(new T.LineSegments(new T.EdgesGeometry(geometry),contour))
  const flap=part(folder,new T.BoxGeometry(1.97,1.05,.06),tinted,0,-.17,.17)
  flap.rotation.x=.32
  flap.add(new T.LineSegments(new T.EdgesGeometry(flap.geometry),contour))
  const file=new T.BoxGeometry(.29,.22,.035)
  const edges=new T.EdgesGeometry(file)
  const tiles=Array.from({length:8},(_,i)=>{
    const tile=part(folder,file,tinted)
    tile.add(new T.LineSegments(edges,contour))
    return tile
  })
  folder.userData.tick=now=>{
    folder.rotation.y=.4*Math.sin(now*.00064)
    tiles.forEach((tile,i)=>{
      const t=(now/5400+(7-i)*.063)%1
      const lift=T.MathUtils.smoothstep(t,0,.16)*(1-T.MathUtils.smoothstep(t,.16,.34))
      const y=i<4?.05:-.34
      tile.position.set((i%4-1.5)*.43*(1-lift*.32),y+lift*(.95-y),.34+y*.33)
      tile.rotation.x=.32*(1-lift)
    })
  }
  return folder
}

export function xenoxOrb(){
  const orb=new T.Group()
  part(orb,new T.IcosahedronGeometry(.61,2),wire)
  const rings=[]
  for(let i=0;i<9;i++){
    const ring=part(orb,new T.TorusGeometry(.8,.012,6,72),luminous)
    ring.rotation.x=Math.PI/2
    rings.push(ring)
  }
  orb.userData.tick=t=>{
    orb.children[0].rotation.y=t*.0007
    orb.rotation.z=.32*Math.sin(t*.001)
    rings.forEach((ring,i)=>{
      const y=(i-4)*.19
      ring.position.y=y
      ring.scale.setScalar(Math.sqrt(1-y*y)*(1+.1*Math.sin(t*.003+i)))
    })
  }
  return orb
}

export function equalizer(){
  const group=new T.Group()
  const bars=Array.from({length:25},(_,i)=>part(group,new T.BoxGeometry(.052,1,.08),luminous,(i-12)*.095))
  group.userData.tick=t=>bars.forEach((bar,i)=>{
    bar.scale.y=.12+(1.5-Math.abs(i-12)*.09)*(.5+.5*Math.sin(i*.83+t*.004))**2
  })
  return group
}

export function racer(){
  const car=new T.Group()
  function panel(w,h,d,y,z){
    const geo=new RoundedBoxGeometry(w,h,d,2,.08)
    const shell=part(car,geo,tinted,0,y,z)
    shell.add(new T.LineSegments(new T.EdgesGeometry(geo,18),contour))
  }
  panel(1.24,.36,2.35,0,0)
  panel(.97,.38,1.15,.3,-.13)
  panel(1.36,.07,.24,.35,-1)
  for(const s of [-1,1]){
    for(const z of [-.73,.73]){
      const wheel=part(car,new T.TorusGeometry(.222,.054,8,32),luminous,s*.622,-.152,z)
      wheel.rotation.y=Math.PI/2
    }
    part(car,new T.BoxGeometry(.33,.06,.04),luminous,s*.38,.062,1.18)
    part(car,new T.BoxGeometry(.045,.2,.04),luminous,s*.43,.25,-1)
  }
  car.rotation.x=.37
  car.userData.tick=t=>car.rotation.y=.62+.48*Math.sin(t*.0012)
  return car
}
