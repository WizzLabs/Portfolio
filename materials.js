import * as T from 'three'

export function texture(width,height,draw,srgb=true){
  const c=document.createElement('canvas')
  c.width=width
  c.height=Math.max(1,Math.round(height))
  draw(c.getContext('2d'),c.width,c.height)
  const map=new T.CanvasTexture(c)
  if(srgb) map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

// Derive albedo, height gradients and microsurface roughness from the same casting.
function surface(kind){
  const n=512, height=new Float32Array(n*n)
  const board=kind==='board', metal=kind==='metal',wood=kind==='wood'
  let seed=272
  const noise=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)-.5
  for(let x=0;x<n;x++){
    let streak=noise()
    // Water runs down from the casting edge in narrow, uneven tracks.
    const run=board?Math.pow(Math.max(0,Math.sin(x*.29+Math.sin(x*.071))),6)*(.18+noise()*.25):0
    for(let y=0;y<n;y++){
      if(noise()>.48) streak=noise()
      const seams=x%64===0 ? -.38 : 0
      const fleck=Math.sin(x*.14+Math.sin(y*.02))*.05
      const weather=board?run*Math.exp(-y/138)+.05*Math.sin(x*.041+Math.cos(y*.028))+.055*Math.cos(x*.084+y*.013):0
      const grain=wood?Math.sin(x*.48+Math.sin(.021*y+x*.08)*1.8+Math.sin(x*.018)*8):0
      height[y*n+x]=wood?grain*.1+streak*.28+.09*Math.sin(x*.052)+noise()*.07:board ? seams+fleck+streak*.19+noise()*.26-weather :
        metal ? Math.sin(y*1.92)*.17+noise()*.13 : noise()*.24+fleck
    }
  }
  const at=(x,y)=>height[((y+n)%n)*n+(x+n)%n]
  const layer=channel=>texture(n,n,c=>{
    const image=c.createImageData(n,n),pixels=image.data
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const v=at(x,y),i=(x+y*n)*4
      if(channel==='normal'){
        pixels[i]=128+110*(at(x-1,y)-at(x+1,y))
        pixels[i+1]=128+110*(at(x,y+1)-at(x,y-1))
        pixels[i+2]=255
      }else{
        const base=channel==='color'?210:board?215:metal?100:78
        pixels[i]=pixels[i+1]=pixels[i+2]=base+v*(board&&channel!=='color'?-116:115)
      }
      pixels[i+3]=255
    }
    c.putImageData(image,0,0)
    if(board && channel==='color'){
      c.fillStyle='#565451'
      for(const x of [48,464]) for(const y of [62,256,450]){
        c.beginPath();c.arc(x,y,3,0,7);c.fill()
      }
    }
  },channel==='color')
  const strength=board?.72:metal?.26:wood?.47:.22
  return {map:layer('color'),roughnessMap:layer('roughness'),normalMap:layer('normal'),
    metalness:metal?.66:.03,normalScale:new T.Vector2(strength,strength)}
}

export function materials(){
  const board=surface('board'), polished=surface('floor')
  const cast=(color,maps=board)=>new T.MeshStandardMaterial({color,...maps})
  return {
    concrete:cast(0xa6a69e),side:cast(0x66686b),black:cast(0x272728),
    floor:cast(0x77787a,polished),slate:cast(0x4a4948,polished),
    wood:cast(0x805336,surface('wood')),
    brass:cast(0xf5b469,surface('metal')),
    glass:new T.MeshStandardMaterial({color:0x312c26,roughness:.16,transparent:true,opacity:.7}),
    light:new T.MeshBasicMaterial({color:new T.Color(0xffc473).multiplyScalar(2.1)}),
    shadow:new T.MeshBasicMaterial({color:0x0a0909})
  }
}
