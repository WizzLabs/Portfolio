import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {texture} from './materials.js'

// Reflect only the architecture and exhibits. Lettering is in a separate scene.
function polishedFloor(scene,camera,roughness){
  const floor=new Reflector(new T.PlaneGeometry(60,36),{
    textureWidth:512,textureHeight:320,multisample:0,clipBias:.002
  })
  floor.rotation.x=-Math.PI/2
  floor.position.set(7,.003,-18)
  const reflection=floor.getRenderTarget().texture
  reflection.generateMipmaps=true
  reflection.minFilter=T.LinearMipmapLinearFilter
  const mat=floor.material
  mat.transparent=true
  mat.depthWrite=false
  floor.renderOrder=-2
  mat.uniforms.surface={value:roughness}
  mat.vertexShader=`
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec3 world;
    void main(){
      projected=textureMatrix*vec4(position,1.);
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`
  mat.fragmentShader=`
    uniform sampler2D tDiffuse,surface;
    varying vec4 projected;
    varying vec3 world;
    void main(){
      vec2 uv=projected.xy/projected.w;
      float rough=texture2D(surface,fract(world.xz*.21)).g;
      float grain=texture2D(surface,fract(world.zx*.043)).g-.31;
      uv+=vec2(grain,rough-.31)*vec2(.025,.045);
      float lod=clamp(1.25+rough*3.+grain*4.,1.,3.4);
      vec3 color=textureLod(tDiffuse,uv,lod).rgb*.5;
      vec2 stretch=vec2(0.,.007+rough*.023);
      color+=.25*(textureLod(tDiffuse,uv+stretch,lod).rgb+textureLod(tDiffuse,uv-stretch,lod).rgb);
      float grazing=1.-normalize(cameraPosition-world).y;
      gl_FragColor=vec4(color,clamp((.055+.18*grazing*grazing)*(1.45-rough*1.9),.04,.24));
    }`
  // Keep particles and translucent light volumes out of the reflected view.
  floor.getReflectionCamera(camera).layers.disable(1)
  // The blurred reflection can reuse its projection until the visitor moves.
  const reflect=floor.onBeforeRender
  const lastView=new T.Matrix4()
  const view=new T.Matrix4()
  let updated=-Infinity
  floor.onBeforeRender=function(renderer,scene,camera){
    const now=performance.now()
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    // The seated workspace has very little motion in its floor reflection.
    const interval=camera.position.x>24?500:125
    if(now-updated<interval&&view.elements.every((v,i)=>Math.abs(v-lastView.elements[i])<.0005))return
    reflect.call(this,renderer,scene,camera)
    lastView.copy(view)
    updated=now
  }
  scene.add(floor)
  return floor
}

function twilight(scene){
  const sky=new T.Mesh(new T.SphereGeometry(94,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 direction;
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,293.7)))*2317.3);}
      float noise(vec2 p){
        vec2 f=fract(p),i=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(direction);
        float h=max(0.,d.y);
        vec2 p=vec2(d.x+d.z*.42,h*3.)*4.;
        float mist=noise(p)*.55+noise(p*2.3)*.3+noise(p*5.4)*.15;
        vec3 sky=mix(vec3(.41,.43,.46),vec3(.115,.17,.248),smoothstep(.015,.56,h));
        sky=mix(sky,vec3(.018,.035,.059),smoothstep(.32,1.,h));
        sky+=vec3(.135,.078,.032)*pow(max(0.,dot(d,normalize(vec3(-.62,.18,-1.)))),8.);
        gl_FragColor=vec4(sky*(.87+.24*mist),1.);
      }`
  }))
  sky.renderOrder=10
  scene.add(sky)
  return sky
}

export function atmosphere(scene,camera,stations,z,deskX,aisleZ,roughness){
  const floor=polishedFloor(scene,camera,roughness)
  const sky=twilight(scene)
  const shade=texture(128,128,c=>{
    // A tight contact edge and a wider penumbra.
    for(const [blur,alpha] of [[14,.5],[5,.72]]){
      c.filter='blur('+blur+'px)'
      c.fillStyle='rgba(0,0,0,'+alpha+')'
      c.fillRect(27,27,74,74)
    }
  })
  const shadow=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
  const plane=new T.PlaneGeometry()
  function contact(x,z,w,d){
    const patch=new T.Mesh(plane,shadow)
    patch.position.set(x,.008,z)
    patch.scale.set(w*1.98,d*1.98,1)
    patch.rotation.x=-Math.PI/2
    patch.renderOrder=-1
    scene.add(patch)
  }
  for(const x of stations)contact(x,z,2.3,2.3)
  for(const x of [-20,-10,0,10,20])contact(x,z-.7,1.24,1.76)
  for(const s of [-1,1]){
    for(let i=-2;i>-14;i-=4)contact(s*5,i,1.55,1.55)
    contact(deskX,aisleZ+s*2.33,1.8,.62)
  }
  contact(deskX,aisleZ,2,4.7)
  contact(deskX-1.59,aisleZ-1.32,1.52,1.52)
  contact(deskX+1.35,aisleZ-4.17,1.2,1.2)

  camera.layers.enable(1)
  const haze=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying float height,edge;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        edge=max(0.,dot(normalize(normalMatrix*normal),normalize(-mv.xyz)));
        height=uv.y;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying float height,edge;
      void main(){
        float density=(.017+.09*pow(height,3.))*smoothstep(0.,.34,height);
        gl_FragColor=vec4(1.,.53,.18,density*pow(edge,1.8));
      }`
  })
  const cone=new T.CylinderGeometry(.135,1.44,5.48,48,1,true)
  const positions=[]
  for(const x of stations){
    const beam=new T.Mesh(cone,haze)
    beam.position.set(x,3.88,z)
    beam.layers.set(1)
    scene.add(beam)
    for(let i=0;i<62;i++){
      const t=Math.random(),angle=Math.random()*Math.PI*2
      const radius=(1.18-t)*Math.sqrt(Math.random())
      positions.push(x+Math.cos(angle)*radius,1.32+t*5.1,z+Math.sin(angle)*radius)
    }
  }
  const dust=new T.BufferGeometry()
  dust.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const time={value:0}
  const motes=new T.Points(dust,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{time},
    vertexShader:`
      uniform float time;
      varying float alpha;
      void main(){
        float phase=position.x*15.+position.y*7.;
        vec3 p=position+.065*vec3(sin(time*.47+phase),sin(time*.62+phase),cos(time*.28+phase));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        alpha=(.09+.055*sin(time*.86+phase))*(1.-smoothstep(10.,27.,-mv.z));
        gl_PointSize=clamp(14./max(1.,-mv.z),1.,2.6);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        gl_FragColor=vec4(1.,.69,.32,alpha*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));
      }`
  }))
  motes.layers.set(1)
  scene.add(motes)
  return (now,outside)=>{
    sky.position.copy(camera.position)
    sky.visible=outside>0
    floor.visible=camera.position.z<2.9
    time.value=now*.001
  }
}
