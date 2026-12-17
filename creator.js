import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {texture} from './materials.js'

// The chair faces local +Z at zero yaw. Its base stays fixed as the seat swivels.
export const seat={x:-1.32,z:1.59}
const {sin,cos,PI,abs,pow}=Math
const {lerp,smoothstep,clamp,damp}=T.MathUtils
const tau=PI*2
const unitBall=new T.SphereGeometry(1,20,12)

// Bake rigid parts in local space, keeping the swivel, head and LEDs independent.
function batchParts(group){
  const batches=new Map()
  for(const part of group.children){
    if(!part.isMesh)continue
    if(!batches.has(part.material))batches.set(part.material,[])
    batches.get(part.material).push(part)
  }
  for(const [material,parts] of batches){
    if(parts.length<2)continue
    const geometry=mergeGeometries(parts.map(part=>{
      part.updateMatrix()
      return part.geometry.clone().applyMatrix4(part.matrix)
    }))
    group.remove(...parts)
    add(group,geometry,material)
  }
}

function add(parent,geometry,material,x=0,y=0,z=0){
  const obj=new T.Mesh(geometry,material)
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
function oval(parent,material,x,y,z,w,h,d){
  const o=add(parent,unitBall,material,x,y,z)
  o.scale.set(w,h,d)
  return o
}
function line(parent,material,points,radius,closed=false){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed)
  return add(parent,new T.TubeGeometry(path,Math.max(14,points.length*2),radius,8,closed),material)
}
function capsule(parent,material,start,end,radius){
  const a=new T.Vector3(...start),b=new T.Vector3(...end)
  const mid=a.clone().lerp(b,.5)
  const obj=add(parent,new T.CapsuleGeometry(radius,a.distanceTo(b),4,12),material,...mid.toArray())
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  return obj
}

// Continuous ring surfaces with a welded lighting seam and a separate UV seam.
function loft(parent,material,point,rows=48,segments=72){
  const vertices=[],uv=[],indices=[],stride=segments+1
  for(let i=0;i<=rows;i++)for(let j=0;j<=segments;j++){
    const v=i/rows,u=j/segments,k=i*stride+j
    vertices.push(...point(tau*u,v))
    uv.push(u,v)
    if(i&&j)indices.push(k-stride-1,k-stride,k,k-stride-1,k,k-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normals=geo.attributes.normal
  for(let k=0;k<vertices.length/3;k+=stride){
    const normal=new T.Vector3().fromBufferAttribute(normals,k)
      .add(new T.Vector3().fromBufferAttribute(normals,k+segments)).normalize()
    for(const index of [k,k+segments])normals.setXYZ(index,normal.x,normal.y,normal.z)
  }
  return add(parent,geo,material)
}
const profile=points=>new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'catmullrom',.45)
function knit(){
  const bump=texture(512,256,(c,w,h)=>{
    const data=c.createImageData(w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const rib=cos(tau*x/8+.38*sin(tau*y/6))
      const n=126+51*rib+9*cos((x+y)*PI*.5)
      data.data.set([n,n,n,255],(x+y*w)*4)
    }
    c.putImageData(data,0,0)
  },false)
  bump.wrapS=bump.wrapT=T.RepeatWrapping
  bump.repeat.set(3,2)
  return new T.MeshPhysicalMaterial({color:0x141518,roughness:.92,sheen:.64,sheenColor:0x777984,
    sheenRoughness:.86,bumpMap:bump,bumpScale:.0038})
}

// Softly squared cross-section. The face curves in depth and tucks under the rolled lip.
function contour(a,w,h,z){
  const c=cos(a),s=sin(a)
  const r=pow(pow(abs(c),2.64)+pow(abs(s),2.64),-1/2.64)
  return [c*r*w*(1-.053*s),s*r*h,z-.032*s*h]
}
function hood(parent,{fabric,cuff,lining,metal}){
  const outer=profile([
    [.002,.002,-.54],[.26,.255,-.507],[.463,.417,-.398],[.571,.511,-.225],
    [.609,.551,.012],[.596,.542,.203],[.55,.483,.368],[.51,.433,.43],
    [.484,.403,.446],[.456,.375,.428],[.443,.362,.397],[.449,.36,.327]
  ])
  loft(parent,fabric,(a,t)=>{
    const {x,y,z}=outer.getPoint(t)
    const fold=.006*sin(5*a+2*t)*sin(t*PI)
    return contour(a,x*(1+fold),y*(1+fold),z)
  },70,100)
  const seam=(material,w,h,z,r)=>line(parent,material,
    Array.from({length:96},(_,i)=>contour(i*tau/96,w,h,z)),r,true)
  seam(cuff,.487,.406,.447,.005)
  seam(lining,.452,.37,.411,.011)
  seam(metal,.435,.346,.424,.006)
  const screen=new T.MeshPhysicalMaterial({color:0x090a0d,metalness:.34,roughness:.33,
    clearcoat:.52,clearcoatRoughness:.28,envMapIntensity:.64})
  loft(parent,screen,(a,t)=>{
    const r=1-.99999*t
    return contour(a,.476*r,.386*r,.537-.105*r*r-.074*r**8)
  },36,96)
  // Small glints picked up by the lip, without a hard horizontal visor edge.
  seam(lining,.418,.33,.45,.004)
}

// Bend the same pair of rounded LED strokes through an arc, preserving their
// length and rounded terminals. Both ends point down in the smiling pose.
function makeEye(parent,side,led){
  const count=24,sides=10
  const geo=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array((count+1)*sides*3),3)
  pos.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  const indices=[]
  for(let i=0;i<count;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides
    indices.push(a,b,b+sides,a,b+sides,a+sides)
  }
  geo.setIndex(indices)
  geo.boundingSphere=new T.Sphere(new T.Vector3(),.17)
  const group=new T.Group()
  parent.add(group)
  group.position.set(side*.185,-.012,.522)
  group.rotation.y=side*.204
  add(group,geo,led)
  const caps=[add(group,unitBall,led),add(group,unitBall,led)]
  let last=-1
  return smile=>{
    if(smile===last)return
    last=smile
    const bend=.0001+smile*1.19,rotation=-side*(1-smile)*PI*.5
    const radius=lerp(.041,.027,smile),length=lerp(.076,.111,smile)
    for(let i=0;i<=count;i++){
      const u=i/count*2-1,b=u*bend
      const px=length*sin(b)/bend,py=length*(cos(b)-1)/bend
      const x=px*cos(rotation)-py*sin(rotation)
      const y=px*sin(rotation)+py*cos(rotation)+smile*.032
      const z=-.46*x*x-.73*y*y
      for(let j=0;j<sides;j++){
        const a=tau*j/sides,r=radius*cos(a)
        pos.setXYZ(i*sides+j,x-r*sin(rotation-b),y+r*cos(rotation-b),z+radius*sin(a))
      }
      if(i===0||i===count){
        const end=caps[i/count]
        end.position.set(x,y,z);end.scale.setScalar(radius)
      }
    }
    pos.needsUpdate=true
  }
}

function chair(wing,pivot,{rubber,metal}){
  const base=new T.Group()
  base.position.copy(pivot.position)
  wing.add(base)
  for(let i=0;i<5;i++){
    const x=.47*cos(i*tau/5),z=.47*sin(i*tau/5)
    capsule(base,metal,[0,.203,0],[x,.12,z],.044)
    oval(base,rubber,x,.071,z,.076,.071,.051)
  }
  add(base,new T.CylinderGeometry(.065,.094,.427,24),metal,0,.39,0)
  batchParts(base)
  add(pivot,new RoundedBoxGeometry(1.05,.175,.95,4,.077),rubber,0,.635,0)
  add(pivot,new RoundedBoxGeometry(.95,.815,.144,5,.07),rubber,0,1.072,-.417).rotation.x=-.12
  capsule(pivot,metal,[0,.55,-.267],[0,1.11,-.51],.054)
  for(const s of [-1,1]){
    capsule(pivot,metal,[s*.456,.65,.02],[s*.551,.965,.09],.035)
    add(pivot,new RoundedBoxGeometry(.17,.075,.529,4,.035),rubber,s*.536,.97,.185)
  }
}

function hoodie(parent,{fabric,cuff,lining,cord,metal}){
  const drape=profile([
    [.26,.22,.772],[.335,.297,.828],[.351,.31,.899],[.411,.35,.956],
    [.408,.339,1.034],[.393,.343,1.228],[.375,.321,1.397],
    [.373,.269,1.502],[.262,.205,1.59],[.09,.116,1.636]
  ])
  loft(parent,fabric,(a,t)=>{
    const {x,y,z}=drape.getPoint(t)
    const pleat=(.008*sin(a*9+t*3)+.006*sin(a*14-t*5))*(1-t*.55)
    return [(x+pleat)*cos(a),z+.007*sin(5*a+t*3),-(y+pleat)*sin(a)]
  })
  loft(parent,cuff,(a,t)=>[.353*cos(a),.815+.086*t,-.313*sin(a)],6)
  oval(parent,fabric,0,1.576,-.055,.41,.142,.357)
  // Kangaroo pocket cut to follow the belly.
  const patch=new T.PlaneGeometry(1,1,32,12),p=patch.attributes.position
  for(let i=0;i<p.count;i++){
    const v=p.getY(i)+.5,x=p.getX(i)*(.58-.246*v)
    p.setXYZ(i,x,.945+.245*v,.369-.99*x*x+.009*sin(v*PI))
  }
  patch.computeVertexNormals()
  add(parent,patch,cuff)
  line(parent,lining,[[-.166,1.19,.344],[0,1.19,.369],[.166,1.19,.344]],.004)
  for(const s of [-1,1]){
    const end=s<0?1.139:1.204
    add(parent,new T.TorusGeometry(.021,.005,6,18),metal,s*.088,1.532,.32)
    line(parent,cord,[[s*.088,1.534,.316],[s*.096,1.452,.344],[s*.112,1.309,.372],[s*.135,end,.378]],.009)
    capsule(parent,metal,[s*.135,end,.378],[s*.135,end-.042,.379],.012)
  }
}

function sleeve(parent,s,{fabric,cuff,metal,rubber}){
  // The elbow sits behind the wrist, with extra volume gathered at the cuff.
  const axis=profile([[.523,1.083,.32],[.535,1.129,.25],[.55,1.154,.105],[.514,1.197,-.015],
    [.453,1.344,-.055],[.36,1.441,-.052],[.258,1.47,-.035]])
  const radii=[.112,.154,.187,.171,.195,.183,.188,.177,.153,.143,.118,.071,.002]
  loft(parent,fabric,(a,t)=>{
    const k=t*(radii.length-1),n=Math.min(Math.floor(k),radii.length-2)
    const r=lerp(radii[n],radii[n+1],smoothstep(k-n,0,1))*(1+.034*cos(a*7+t*6))
    const center=axis.getPoint(t),tangent=axis.getTangent(t)
    const b=new T.Vector3(1,0,0).cross(tangent).normalize()
    const normal=tangent.clone().cross(b)
    center.addScaledVector(normal,r*cos(a)).addScaledVector(b,-r*sin(a))
    return [s*center.x,center.y,center.z]
  },56,40)
  capsule(parent,cuff,[s*.53,1.109,.276],[s*.52,1.085,.352],.113)
  oval(parent,rubber,s*.512,1.071,.416,.112,.072,.102)
  for(let i=0;i<4;i++){
    const x=s*(.432+i*.051),z=.553-abs(i-1.35)*.016
    capsule(parent,metal,[x,1.078,.456],[x,1.064,z],.024)
    oval(parent,rubber,x,1.057,z,.026,.025,.026)
    capsule(parent,metal,[x,1.048,z],[x,1.009,z+.032],.021)
  }
  capsule(parent,metal,[s*.438,1.07,.399],[s*.399,1.041,.48],.033)
}

export function creator(wing){
  const fabric=knit()
  const cuff=fabric.clone()
  cuff.color.set(0x222329)
  cuff.bumpScale=.005
  // Sleeves are mirror images and the fabric is visible inside the hood.
  fabric.side=T.DoubleSide
  const materials={fabric,cuff,
    cord:new T.MeshStandardMaterial({color:0xc3a78a,roughness:.78}),
    lining:new T.MeshStandardMaterial({color:0x09090a,roughness:.93}),
    rubber:new T.MeshStandardMaterial({color:0x121317,roughness:.68}),
    metal:new T.MeshStandardMaterial({color:0x515157,metalness:.83,roughness:.37})}
  const pivot=new T.Group(),body=new T.Group(),head=new T.Group()
  wing.add(pivot)
  pivot.position.set(seat.x,0,seat.z)
  chair(wing,pivot,materials)
  pivot.add(body)
  hoodie(body,materials)
  for(const s of [-1,1]){
    sleeve(body,s,materials)
    capsule(body,materials.rubber,[s*.203,.79,.01],[s*.228,.754,.52],.143)
    capsule(body,materials.rubber,[s*.228,.754,.52],[s*.238,.178,.557],.119)
    oval(body,materials.metal,s*.238,.111,.63,.138,.099,.224)
  }
  batchParts(body)
  head.position.set(0,2.044,.011)
  body.add(head)
  hood(head,materials)
  const led=new T.MeshBasicMaterial({color:new T.Color(0xff9e6d).multiplyScalar(2.65),side:T.DoubleSide})
  const eyes=[makeEye(head,-1,led),makeEye(head,1,led)]
  const atDesk=Math.atan2(.16-seat.x,-.29-seat.z)
  let progress=0,visitorYaw=.35
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function update(now,dt,greeting,visitor){
    const target=greeting?1:0
    progress=reduced.matches?target:clamp(progress+(target?1:-1)*dt/1.53,0,1)
    const turn=smoothstep(progress,0,.84),smile=smoothstep(progress,.59,1)
    const angle=Math.atan2(visitor.x-seat.x,visitor.z-seat.z)
    visitorYaw=damp(visitorYaw,clamp(angle,-1.32,1.32),5,dt)
    pivot.rotation.y=lerp(atDesk,visitorYaw,turn)
    head.rotation.y=(visitorYaw-atDesk)*(smoothstep(progress,0,.69)-turn)*.55
    head.rotation.z=-.125*smile
    head.rotation.x=.12-.032*turn+.038*sin(smile*PI)
    if(!reduced.matches)head.position.y=2.044+.006*sin(now*.0018)
    for(const eye of eyes)eye(smile)
  }
  return {body,update}
}
