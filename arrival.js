import * as T from 'three'
import {texture} from './materials.js'
import {ground,stair} from './navigation.js'

// The luminous rear wall is set back behind real glazing, portal frames and exhibits.
function tungstenWall(){
  const map=texture(768,512,(c,w,h)=>{
    const ambient=c.createLinearGradient(0,0,0,h)
    ambient.addColorStop(0,'#392f28')
    ambient.addColorStop(.65,'#ad7950')
    ambient.addColorStop(1,'#452f24')
    c.fillStyle=ambient;c.fillRect(0,0,w,h)
    for(let i=0;i<5;i++){
      const x=(i+.5)*w/5
      const g=c.createRadialGradient(x,330,0,x,330,152)
      g.addColorStop(0,'#ffce87');g.addColorStop(1,'#ffa85100')
      c.fillStyle=g;c.fillRect(0,0,w,h)
    }
    for(let x=0;x<w;x+=6){
      c.fillStyle=x%48?'#38200916':'#38200966'
      c.fillRect(x,0,1,h)
    }
  })
  return new T.MeshBasicMaterial({map,color:new T.Color(1.45,1.26,1.16),side:T.DoubleSide})
}

export function arrival({scene,block,mesh,sign,lamp,glow,m}){
  const {black,side,concrete,brass,light,slate,wood}=m
  const steel=new T.MeshStandardMaterial({color:0x242628,metalness:.72,roughness:.34})
  const windowMat=new T.MeshStandardMaterial({color:0x4a525c,roughness:.245,metalness:.42,
    transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide})
  windowMat.envMapIntensity=.78
  const box=new T.BoxGeometry()
  const wall=tungstenWall()
  const warm=new T.MeshBasicMaterial({color:0xffbc73})
  function plane(material,x1,x2,base,h1,h2,z){
    const g=new T.PlaneGeometry(1,1)
    const pos=g.attributes.position
    pos.setXYZ(0,x1,h1,z);pos.setXYZ(1,x2,h2,z)
    pos.setXYZ(2,x1,base,z);pos.setXYZ(3,x2,base,z)
    g.computeVertexNormals()
    return mesh(g,material,0,0,0)
  }
  function beam(mat,x1,x2,h1,h2,z,height,depth){
    const girder=mesh(box,mat,(x1+x2)/2,(h1+h2)/2,z)
    girder.scale.set(Math.hypot(x2-x1,h2-h1)+.05,height,depth)
    girder.rotation.z=Math.atan((h2-h1)/(x2-x1))
    return girder
  }
  // Each glass bay follows the steel roof, including the clipped top panes.
  function bay(a,b,h1,h2,base,z,divisions,depth){
    const top=t=>h1+(h2-h1)*t
    const x=t=>a+(b-a)*t
    plane(wall,a,b,base,h1,h2,z-depth)
    plane(windowMat,a,b,base,h1,h2,z)
    for(let j=0;j<=divisions;j++){
      const t=j/divisions,h=top(t)-base
      block(steel,x(t),base+h/2,z+.035,.088,h,.16)
      if(j%2===0){
        block(black,x(t),base+h/2,z-depth+.16,.14,h,.31)
        block(steel,x(t),top(t)-.23,z-depth/2,.1,.25,depth)
      }
    }
    for(let y=base+1.54;y<Math.max(h1,h2);y+=1.54){
      const clip=unit((y-h1)/(h2-h1))
      const start=h1<y?x(clip):a,end=h2<y?x(clip):b
      block(steel,(start+end)/2,y,z+.04,Math.abs(end-start),.061,.12)
    }
    beam(steel,a,b,h1,h2,z-depth/2,.33,depth+.64)
    beam(concrete,a,b,h1+.22,h2+.22,z-depth/2,.135,depth+.92)
    beam(warm,a,b,h1-.22,h2-.22,z-.48,.042,.055)
  }
  const unit=t=>Math.max(0,Math.min(1,t))
  const plaza=ground(30)
  block(black,0,plaza-.22,23,100,.26,57)
  for(let x=-8;x<=8;x++)for(let j=0;j<11;j++)
    block(slate,x*2.5,plaza-.093,9.99+j*2.5,2.486,.184,2.487)
  block(side,0,-.63,2.2,34,1.255,4.4)
  for(let j=0;j<stair.count;j++){
    const z=stair.top+(j+.5)*stair.tread,y=-(j+1)*stair.rise
    block(concrete,0,y-.09,z,8.55,.18,stair.tread+.002)
    block(black,0,y-.06,z+.314,8.5,.067,.012)
    for(const s of [-1,1])block(warm,s*3.21,y-.056,z+.323,1.7,.028,.016)
  }
  block(black,0,plaza-.2,8.75,9,.38,.035)
  // Central butterfly roof and lower gallery wings.
  for(const s of [-1,1]){
    bay(0,s*7.8,9.55,12.8,5.13,.06,6,5.7)
    for(let i=1;i<6;i++){
      const x=s*(i*1.3-.65)
      block(black,x,8.59+i*.34,-2.28,.04,1.86,.04)
      block(brass,x,7.67+i*.34,-2.28,.28,.105,.28)
      block(light,x,7.589+i*.34,-2.28,.244,.08,.244)
      glow(x,7.55+i*.34,-2.12,1.82,1.82)
      glow(x,7.53,-4.97,3,4.8)
    }
    block(steel,s*7.77,6.37,-2.7,.41,12.76,5.98)
    block(black,s*7.94,6.4,-2.9,.14,12.8,6)
    block(concrete,s*8.1,6.48,-3,.22,13,6.7)
    bay(s*4.64,s*16.5,8.02,4.34,.11,2.58,8,3.32)
    block(steel,s*4.59,4.04,.78,.36,8.18,4.15)
    block(concrete,s*4.38,4.08,.79,.105,8.22,4.24)
    block(concrete,s*16.6,2.22,.83,.42,4.76,4.18)
    block(black,s*10.58,.08,2.53,12.15,.19,.54)
    block(wood,s*3.4,2.64,.13,2.14,5.28,.33)
    for(let i=0;i<14;i++)block(steel,s*(2.38+i*.15),2.58,.32,.047,5.17,.09)
    block(warm,s*2.34,2.56,.44,.04,5.12,.05)
    block(steel,s*2.48,2.56,.42,.2,5.12,.26)
    block(black,s*10.57,2.5,-.87,12,5,.15)
    // Freestanding pieces inside the glazed wings give parallax on approach.
    for(let i=0;i<3;i++){
      const x=s*(6.9+i*3.68)
      block(black,x,.46,1.25,1.34,.91,.98)
      block(brass,x,.94,1.25,1.34,.036,.98)
      const piece=mesh(i===1?new T.TorusGeometry(.74,.16,10,50):new T.OctahedronGeometry(.77),i===1?brass:steel,x,1.85,1.25)
      piece.rotation.set(.1,s*.58,.32)
      block(black,x,3.98,.52,2.5,.12,1.15)
      block(light,x,3.91,.52,2.44,.03,1.1)
      glow(x,3.82,1.18,3.3,1.35)
    }
    // Terraced retaining walls, planting beds and recessed tread lights.
    block(side,s*10.55,plaza+.31,6.52,12.58,.62,4.25)
    block(black,s*10.55,plaza+.65,6.52,12.56,.07,4.21)
    block(concrete,s*10.58,plaza+.42,8.51,12.53,.84,.31)
    block(concrete,s*4.44,-.34,6.49,.41,1.71,4.49)
    block(black,s*4.44,.54,6.49,.44,.07,4.51)
    block(warm,s*4.44,.46,8.751,.34,.045,.02)
    block(warm,s*10.57,plaza+.72,8.676,11.77,.023,.02)
    block(side,s*18.43,plaza+.67,1.52,3.4,1.35,14.22)
    block(black,s*19.35,plaza+.38,21.43,.7,.76,25.8)
    for(let j=0;j<4;j++){
      block(side,s*(22+5*j),2.4+j,-4-j*2,7.9,5+j*2,6)
      block(black,s*(25+4*j),2.4+j,18,2,7+j*2,47)
    }
    for(let i=0;i<6;i++){
      const z=10+i*4
      block(steel,s*19.04,plaza+.68,z,.19,1.36,.2)
      block(light,s*19.04,plaza+1.19,z,.201,.1,.211)
    }
    for(let j=0;j<6;j++){
      const z=10.08+j*4
      block(black,s*4.05,plaza+.009,z,.64,.018,.14)
      block(warm,s*4.05,plaza+.023,z,.5,.01,.062)
      glow(s*4.05,plaza+.03,z,1.3,.92,true)
    }
  }
  block(black,0,6.07,-.25,9.13,1.73,.21)
  block(steel,0,5.27,2.03,9.4,.78,4.9)
  block(concrete,0,5.7,2.03,9.54,.13,5.04)
  block(brass,0,4.86,2.03,9.22,.075,4.82)
  block(light,0,4.8,4.32,8.81,.04,.048)
  for(let i=0;i<10;i++)block(wood,0,4.79,.55+.37*i,8.72,.075,.35)
  for(const x of [-3.57,-1.52,1.52,3.57])block(light,x,4.73,2.59,.056,.024,3.04)
  sign('W I Z Z L A B S',0,5.29,4.51,6.9,.72,'#ffe7bc')
  lamp(2.23,3.92,47)
  // The sliding leaves are glazed with bronze kick plates and a glowing reveal.
  const doors=[-1,1].map(s=>{
    const door=new T.Group()
    scene.add(door)
    function strip(mat,x,y,w,h,d){mesh(box,mat,x,y,0,door).scale.set(w,h,d)}
    strip(windowMat,0,0,2.3,4.86,.054)
    for(const x of [-1.122,1.122])strip(steel,x,0,.065,4.86,.14)
    for(const y of [-2.28,.95,2.4])strip(steel,0,y,2.3,.091,.14)
    strip(brass,-s*.87,-.78,.055,1.46,.2)
    door.position.set(s*1.15,2.43,.61)
    return door
  })
  // A single low-cost draw call for both beds of ornamental grass.
  const blades=new T.InstancedMesh(new T.ConeGeometry(.028,1,3),new T.MeshLambertMaterial({color:0x47503b}),3600)
  const blade=new T.Object3D()
  for(let i=0;i<blades.count;i++){
    const x=4.78+Math.random()*11.85,h=.23+Math.random()*.43+.12*Math.cos(x*3)
    blade.position.set((i%2?1:-1)*x,plaza+.65+h*.42,4.6+Math.random()*3.6)
    blade.rotation.set(Math.random()-.5,0,Math.random()-.5)
    blade.scale.set(1,h,1)
    blade.updateMatrix()
    blades.setMatrixAt(i,blade.matrix)
  }
  scene.add(blades)
  block(black,0,plaza+.31,34.22,39,.62,.44)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(4.05+i*8.12)
      block(side,x,.8,42+i*1.08,8.08,4.8+i*1.43,4.2)
      block(black,x,3.26+i*.715,42+i*1.08,8.16,.18,4.6)
      block(warm,x,.28,39.86+i*1.08,7.5,.044,.035)
    }
  }
  return doors
}
