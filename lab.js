import * as T from 'three'
import {texture} from './materials.js'
import {workstation} from './workstation.js'
import {creator} from './creator.js'

export function lab(context){
  const {m,block,mesh,sign,lamp,wing,wingLabels}=context
  const {black,wood,light,brass}=m
  const darkWood=wood.clone()
  darkWood.color.set(0x523324)
  const ink=new T.MeshStandardMaterial({color:0x101011,roughness:.73})
  const foliage=new T.MeshStandardMaterial({color:0x343b20,roughness:.8})
  const warm=new T.MeshBasicMaterial({color:new T.Color(0xffb567).multiplyScalar(1.63)})
  // Slatted wall, shadow gaps, recessed perimeter ceiling and two coves.
  block(black,0,2.73,-2.62,11.8,5.5,.28)
  for(let j=-41;j<=41;j++){
    block(j%3?darkWood:wood,j*.14,2.66,-2.422,.105,5.18,.107)
  }
  block(black,0,5.55,1.41,11.92,.22,8.36)
  block(ink,0,5.34,1.63,10.84,.18,7.43)
  for(const y of [.143,5.27]){
    block(ink,0,y,-2.32,11.6,.216,.24)
    block(light,0,y+(y>1?-.12:.126),-2.27,11.45,.036,.056)
  }
  for(const s of [-1,1]){
    block(black,s*5.82,2.75,1.52,.18,5.52,8.34)
    for(let i=0;i<54;i++)block(darkWood,s*5.69,2.68,-2.26+i*.144,.071,5.17,.099)
    block(ink,s*3.18,2.7,-2.32,.113,5.1,.165)
    block(ink,s*5.55,2.68,-2.32,.18,5.21,.17)
    block(light,s*5.58,.273,1.52,.041,.037,7.56)
    block(light,s*5.58,5.14,1.52,.041,.037,7.56)
    block(black,s*4.3,2.66,5.45,2.95,5.4,.18)
    for(const z of [-1.25,1.8,4.65]){
      mesh(new T.CylinderGeometry(.102,.102,.073,20),ink,s*2.7,5.24,z)
      mesh(new T.CylinderGeometry(.057,.057,.012,18),light,s*2.7,5.2,z)
    }
  }
  const fade=texture(8,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#ff9035');g.addColorStop(.21,'#ff76183d');g.addColorStop(1,'#ff782000')
    c.fillStyle=g;c.fillRect(0,0,w,h)
  })
  const wash=new T.MeshBasicMaterial({map:fade,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.49})
  for(const [y,h,width,z,flip] of [[4.66,1,11.2,-2.26,false],[.621,.7,11.2,-2.26,true],[2.03,.8,5.65,-2.22,false]]){
    mesh(new T.PlaneGeometry(width,h),wash,0,y,z).rotation.z=flip?Math.PI:0
  }
  // Annular backlight: the basalt disc hides its source and the slats remain visible.
  const halo=texture(512,512,(c,w,h)=>{
    const g=c.createRadialGradient(256,256,0,256,256,256)
    for(const [t,color] of [[0,'#fff0a8'],[.52,'#ffcb77'],[.56,'#ff902d99'],[.67,'#fb6a1833'],[1,'#ff530000']])g.addColorStop(t,color)
    c.fillStyle=g;c.fillRect(0,0,w,h)
  })
  const haloMat=new T.MeshBasicMaterial({map:halo,color:new T.Color(2.45,1.73,1.05),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  mesh(new T.PlaneGeometry(3.98,3.98),haloMat,0,3.75,-2.265)
  // Dense, light-absorbing volcanic stone with small mineral inclusions.
  const rock=texture(512,512,(c,w,h)=>{
    const data=c.createImageData(w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=4*(y*w+x)
      const grain=118+Math.random()*83+18*Math.sin(x*.06+Math.cos(y*.033))*Math.sin(.042*y+x*.07)
      const v=Math.random()<.03?grain*.28:grain
      data.data.set([v,v,v,255],i)
    }
    c.putImageData(data,0,0)
  })
  const basalt=new T.MeshStandardMaterial({map:rock,color:0x282421,roughness:1,normalMap:m.slate.normalMap,
    normalScale:new T.Vector2(.78,.78),envMapIntensity:.09})
  mesh(new T.CylinderGeometry(1.038,1.038,.14,100),basalt,0,3.75,-2.13).rotation.x=Math.PI/2
  mesh(new T.TorusGeometry(1.043,.012,8,100),warm,0,3.75,-2.215)
  // Black reveal around a floating shelf and under-shelf task lighting.
  block(ink,0,2.53,-1.96,5.83,.117,.654)
  block(warm,0,2.451,-2.05,5.55,.023,.045)
  block(brass,0,2.55,-1.625,5.8,.008,.008)
  const leaf=new T.SphereGeometry(1,8,6)
  function plant(x,y,z,r){
    mesh(new T.CylinderGeometry(r,r*.72,1.7*r,24),ink,x,y+r*.85,z)
    const leaves=new T.InstancedMesh(leaf,foliage,23)
    wing.add(leaves)
    const o=new T.Object3D()
    for(let j=0;j<23;j++){
      const a=j*2.4,k=r*(1+(j%5)*.163)
      o.position.set(x+Math.sin(a)*k*.58,y+r*1.65+k*.56,z+Math.cos(a)*k*.58)
      o.scale.set(.215*r,k,.096*r)
      o.rotation.set(Math.cos(a)*.94,0,-Math.sin(a)*.94)
      o.updateMatrix()
      leaves.setMatrixAt(j,o.matrix)
    }
  }
  plant(-2.28,2.593,-1.98,.155)
  plant(2.44,2.593,-2,.106)
  plant(-4.16,0,-1.33,.41)
  block(ink,1.66,2.65,-1.92,.47,.11,.28)
  const prize=mesh(new T.OctahedronGeometry(.275),brass,1.66,2.966,-1.92)
  prize.scale.set(.74,1,.74)
  mesh(new T.TorusGeometry(.3,.018,7,40),brass,1.66,3,-1.92)
  for(let i=0;i<3;i++)block(i===1?wood:black,-1.55,2.64+.092*i,-1.98,.66-i*.06,.084,.34)
  // Placards share motion with their separate, post-bloom lettering.
  const smoked=new T.MeshStandardMaterial({color:0x1d1915,metalness:.34,roughness:.22,transparent:true,opacity:.87})
  const plaques=['AI & Model Routing','Embedded & ESP32','Full-Stack Systems','C++ / Win32','Linux & Networking','3D & Hardware'].map((text,i)=>{
    const s=i<3?-1:1
    const pivot=new T.Group(),type=new T.Group()
    wing.add(pivot);wingLabels.add(type)
    function plate(w,h,d,mat,y,z){
      const a=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
      a.position.set(0,y,z)
      pivot.add(a)
    }
    plate(2.4,.54,.039,smoked,0,0)
    plate(2.4,.012,.02,brass,-.266,.025)
    plate(.243,.013,.025,warm,-.266,.036)
    type.add(sign(text,0,0,.034,2.2,.202,'#ffd8a8'))
    pivot.scale.x=type.scale.x=.755
    return {pivot,type,s,y:3.69-(i%3)*.872}
  })
  lamp(-2.31,4.26,7,0,4)
  lamp(.24,3.51,9,-1,4.85)
  lamp(-.67,.68,4,.2,3.48)
  const wizz=creator(wing)
  const {monitor,animate}=workstation(context)
  function updateLab(now){
    animate(now)
    for(const [i,{pivot,type,s,y}] of plaques.entries()){
      const t=now*.00054+i
      pivot.position.set(s*(4.73+.035*Math.sin(t)),y+.061*Math.sin(t*1.6),-1.31+.058*Math.cos(t))
      pivot.rotation.y=-s*.58+.024*Math.cos(t)
      type.position.copy(pivot.position)
      type.rotation.copy(pivot.rotation)
    }
  }
  updateLab(0)
  return {monitor,wizz,updateLab}
}
