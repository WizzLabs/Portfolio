import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {texture} from './materials.js'

function displays(){
  const panel=texture(1120,432,c=>{
    const warm='#ffbf79',gray='#c1ab94'
    const text=(txt,x,y,size=20,color=warm)=>{
      c.fillStyle=color;c.font=size+'px monospace';c.fillText(txt,x,y)
    }
    c.fillStyle='#120f0d';c.fillRect(0,0,1120,432)
    c.fillStyle='#372519';c.fillRect(0,0,1120,55)
    text('WIZZLABS   /   OS',28,37,25)
    text('LAB  03',800,36,19)
    c.strokeStyle='#704024';c.strokeRect(23,77,590,331);c.strokeRect(637,77,461,331)
    text('> nocturnal',48,125,32,'#ffe3bd')
    const rows=['model router     ONLINE','inference        AUTO','context          ISOLATED','vision           READY','voice            LOCAL']
    rows.forEach((line,i)=>text(line,50,179+i*37,22,gray))
    text('$ ready for input',48,384,23)
    text('SIGNAL  /  INPUT',665,119,21)
    text('WIZZ   /   NOCTURNAL AI',665,378,19,gray)
  })
  // Use a static glyph atlas for both clocks. Only UVs change each second.
  const glyphs='0123456789:'
  const atlas=texture(64*glyphs.length,96,c=>{
    c.font='bold 76px monospace'
    c.fillStyle='#ffbf79'
    c.textAlign='center'
    for(let i=0;i<glyphs.length;i++)c.fillText(glyphs[i],64*i+32,75)
  })
  const geometry=new T.BufferGeometry()
  const positions=[],indices=[]
  for(let i=0;i<8;i++){
    const x=(i-3.5)/8
    positions.push(x-.078,.5,0,x+.078,.5,0,x-.078,-.5,0,x+.078,-.5,0)
    const k=i*4
    indices.push(k,k+2,k+1,k+2,k+3,k+1)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const uv=new T.BufferAttribute(new Float32Array(8*8),2)
  geometry.setAttribute('uv',uv)
  const ink=new T.MeshBasicMaterial({map:atlas,transparent:true,depthWrite:false})
  function clock(parent,x,y,z,w,h,angle=0){
    const face=new T.Mesh(geometry,ink)
    face.position.set(x,y,z)
    face.rotation.y=-angle
    face.scale.set(w,h,1)
    parent.add(face)
  }
  let lastSecond=-1
  function update(){
    const second=Math.floor(Date.now()/1000)
    if(second===lastSecond)return
    lastSecond=second
    const time=new Date(second*1000).toTimeString().slice(0,8)
    for(let i=0;i<8;i++){
      const j=glyphs.indexOf(time[i])
      const left=j/glyphs.length,right=(j+1)/glyphs.length
      uv.set([left,1,right,1,left,0,right,0],i*8)
    }
    uv.needsUpdate=true
  }
  update()
  return {panel,clock,update}
}

export function workstation({m,block,mesh,glow,wing}){
  const {wood,black,brass,light}=m
  const matte=new T.MeshStandardMaterial({color:0x111215,roughness:.51,metalness:.26})
  const keys=new T.MeshStandardMaterial({color:0x44403e,roughness:.75})
  const amber=new T.MeshBasicMaterial({color:new T.Color(0xff9731).multiplyScalar(2.6)})
  const ceramic=new T.MeshStandardMaterial({color:0xb5aa99,roughness:.38})
  const round=(material,x,y,z,w,h,d,r=.03)=>mesh(new RoundedBoxGeometry(w,h,d,3,r),material,x,y,z)
  // Walnut slab, powder coated legs and under-desk light.
  round(wood,0,1.01,0,5.42,.14,1.46)
  block(matte,0,.918,0,5.36,.052,1.38)
  block(brass,0,.97,.733,5.35,.008,.012)
  block(light,0,.88,-.63,4.68,.023,.035)
  for(const s of [-1,1]){
    block(black,s*2.33,.46,0,.22,.92,1.27)
    block(brass,s*2.33,.04,0,.23,.08,1.28)
  }
  // Cylindrical arc with unwrapped UVs. Housing and image have the same bend.
  function curvedScreen(w,h,z,mat){
    const geo=new T.PlaneGeometry(w,h,64,1)
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const angle=pos.getX(i)/3.55
      pos.setX(i,3.55*Math.sin(angle))
      pos.setZ(i,3.55*(1-Math.cos(angle)))
    }
    geo.computeVertexNormals()
    return mesh(geo,mat,.16,1.755,z)
  }
  const screens=displays()
  const screenMat=map=>new T.MeshBasicMaterial({map,color:new T.Color(1.42,1.32,1.18)})
  const monitor=curvedScreen(2.31,.9,-.29,screenMat(screens.panel))
  // The waveform follows the same cylindrical bend as the display. Only its
  // instance transforms change each frame, keeping the terminal texture static.
  const signal=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(),56)
  const bar=new T.Object3D()
  const bars=[]
  for(let i=0;i<56;i++){
    const cursor=i===55
    const angle=((cursor?301:669.5+7.3*i)/1120-.5)*2.31/3.55
    bars.push({x:3.55*Math.sin(angle),y:(.5-(cursor?376:248)/432)*.9,
      z:3.55*(1-Math.cos(angle))+.003,angle})
    signal.setColorAt(i,new T.Color(cursor||i%4===0?0xffd19b:0xd78239))
  }
  signal.instanceMatrix.setUsage(T.DynamicDrawUsage)
  monitor.add(signal)
  const clockAngle=.975/3.55
  screens.clock(monitor,3.55*Math.sin(clockAngle),.393,3.55*(1-Math.cos(clockAngle))+.007,.205,.057,clockAngle)
  matte.side=T.DoubleSide
  curvedScreen(2.4,.99,-.305,matte)
  block(matte,.16,1.32,-.48,.15,.46,.16)
  round(matte,.16,1.112,-.31,.82,.06,.48)
  glow(.16,1.72,-.6,3.7,2.28)
  round(matte,.9,1.2,.32,.53,.206,.19)
  screens.clock(wing,.9,1.21,.419,.414,.115)
  // Individual keycaps grouped with the other architectural instances.
  round(matte,-.21,1.11,.412,1.32,.055,.423)
  for(let i=0;i<5;i++)for(let j=0;j<16;j++){
    const x=(j-7.5)*.078-.21,z=.262+i*.074
    if(i===4&&j>=4&&j<11){
      if(j===7)block(keys,x,1.153,z,.537,.04,.064)
    }else block((i===0&&j===0)||j===15?brass:keys,x,1.153,z,.068,.04,.062)
  }
  round(matte,.605,1.123,.52,.15,.093,.234,.045)
  // A miniature physical deskbot with swivel post.
  const botX=1.57
  mesh(new T.CylinderGeometry(.136,.162,.073,24),matte,botX,1.12,.21)
  block(brass,botX,1.22,.21,.08,.17,.07)
  round(ceramic,botX,1.435,.21,.42,.324,.268,.062)
  round(matte,botX,1.435,.346,.361,.262,.037,.018)
  for(const dx of [-.076,.076])round(amber,botX+dx,1.46,.37,.03,.061,.02,.009)
  const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.046,0,0),new T.Vector3(0,-.039,0),new T.Vector3(.046,0,0))
  mesh(new T.TubeGeometry(smile,12,.006,6),amber,botX,1.40,.369)
  // Workstation tower, three recessed rotors and brushed rims.
  round(matte,2.227,1.75,-.05,.738,1.34,1.14)
  block(black,2.225,1.75,.529,.68,1.26,.01)
  block(amber,2.42,2.337,.54,.094,.012,.01)
  const fans=[]
  const bladeGeo=new T.SphereGeometry(1,10,6)
  for(let i=0;i<3;i++){
    const y=1.338+i*.402
    mesh(new T.TorusGeometry(.181,.022,8,48),matte,2.224,y,.555)
    mesh(new T.TorusGeometry(.168,.009,8,56),amber,2.224,y,.58)
    mesh(new T.TorusGeometry(.151,.003,6,56),brass,2.224,y,.581)
    const rotor=new T.InstancedMesh(bladeGeo,keys,7)
    rotor.position.set(2.224,y,.56)
    wing.add(rotor);fans.push(rotor)
    for(let j=0;j<7;j++){
      const a=Math.PI*2*j/7
      const blade=new T.Object3D()
      blade.scale.set(.065,.025,.008)
      blade.rotation.z=a+.52
      blade.position.set(.09*Math.cos(a),.09*Math.sin(a),0)
      blade.updateMatrix()
      rotor.setMatrixAt(j,blade.matrix)
    }
    mesh(new T.CircleGeometry(.045,24),brass,2.224,y,.573)
    glow(2.224,y,.589,.49,.49)
  }
  return {monitor,animate(now){
    screens.update()
    bars.forEach(({x,y,z,angle},i)=>{
      const h=9+65*Math.sin(i*.105)**2*(.55+.45*Math.sin(i*.32+now*.002))
      bar.position.set(x,y,z)
      bar.rotation.y=-angle
      bar.scale.set(i===55?.022:.006,i===55?(now%1000<500?.042:0):h*1.8/432,1)
      bar.updateMatrix()
      signal.setMatrixAt(i,bar.matrix)
    })
    signal.instanceMatrix.needsUpdate=true
    fans.forEach((fan,i)=>fan.rotation.z=now*(.0027+i*.00014))
  }}
}
