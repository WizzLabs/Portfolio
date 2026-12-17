// Horizontal plan, in metres. All movement (including a shortcut) uses this clearance.
export const labZ=-34,aisleZ=-26,deskX=31,archiveX=-22
export const arrivalZ=28
export const stair={top:4.4,tread:.62,count:7,rise:.165}
export const ground=z=>-Math.max(0,Math.min(stair.count,(z-stair.top)/stair.tread))*stair.rise
const radius=.34
const walls=[]
function solid(left,right,near,far){
  walls.push([left-radius,right+radius,near-radius,far+radius])
}
function pair(left,right,near,far){
  solid(left,right,near,far)
  solid(-right,-left,near,far)
}
// The plaza, steps, entrance doors and hall.
pair(19,50,8.5,40)
solid(-50,50,34,50)
pair(4.24,50,1.55,8.74)
pair(2.28,50,-.1,1.75)
pair(8.55,50,-14.17,.2)
for(const z of [-2,-6,-10])pair(4.45,5.52,z-.54,z+.54)
// Studio entrance and outer edge of gallery
solid(-50,-21.78,-40,-14)
solid(-50,22,-50,-35.55)
solid(21.67,25.56,-50,-29)
solid(21.67,25.56,-23,-14)
solid(25.42,50,-50,-31.6)
solid(25.42,50,-20.4,-14)
solid(33.13,50,-35,-14)
pair(19.8,21.5,-35.6,-31.35)
for(const x of [-15,-5,5,15]){
  solid(x-4.5,x+4.5,-35.6,-34.12)
  solid(x-1.03,x+1.03,-35,-32.94)
  for(const side of [-3,3])solid(x+side-1.46,x+side+1.46,-34.15,-33.85)
}
for(const x of [-20,-10,0,10,20])solid(x-.35,x+.35,-35.24,-34.12)
// Desk, swivel chair, display shelf and foreground planter
solid(30.24,31.96,-28.73,-23.27)
// Enough clearance for the hood, armrests and shoes across the whole swivel.
solid(28.6,30.25,-28.18,-26.46)
solid(32.45,33.42,-28.92,-23.08)
solid(31.78,33.3,-30.95,-29.5)
// The bottom plaques float at eye level. Include the full range of their tilt.
for(const sign of [-1,1]){
  const center=aisleZ+sign*4.73
  solid(31.69,33.2,center-.86,center+.86)
}

export function clear(x,z){
  return !walls.some(([l,r,a,b])=>x>=l&&x<=r&&z>=a&&z<=b)
}

// A very long frame cannot tunnel through a pillar. Slide on the unblocked axis.
export function move(p,dx,dz){
  const count=Math.ceil(Math.hypot(dx,dz)/.09)
  for(let i=0;i<count;i++){
    if(clear(p.x+dx/count,p.z))p.x+=dx/count
    if(clear(p.x,p.z+dz/count))p.z+=dz/count
  }
}

export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function visible(p,q){
  const dx=q.x-p.x,dz=q.z-p.z
  for(const [l,r,a,b] of walls){
    if(Math.max(p.x,q.x)<l||Math.min(p.x,q.x)>r||Math.max(p.z,q.z)<a||Math.min(p.z,q.z)>b)continue
    const xl=dx?(l-p.x)/dx:-Infinity,xr=dx?(r-p.x)/dx:Infinity
    const za=dz?(a-p.z)/dz:-Infinity,zb=dz?(b-p.z)/dz:Infinity
    if(Math.max(0,Math.min(xl,xr),Math.min(za,zb))<=Math.min(1,Math.max(xl,xr),Math.max(za,zb)))return false
  }
  return true
}

// The graph connects obstacle corners with unobstructed straight walks.
// Only the start and end connections change as the player moves.
const nodes=[]
for(const [l,r,a,b] of walls){
  for(const x of [l-.05,r+.05])for(const z of [a-.05,b+.05]){
    if(x>-22&&x<34&&z>-36&&z<35&&clear(x,z))nodes.push({x,z})
  }
}
const edges=nodes.map(p=>nodes.flatMap((q,i)=>q!==p&&visible(p,q)?[i]:[]))
export function route(start,end){
  if(!clear(end.x,end.z))return []
  if(visible(start,end))return [end]
  const points=[...nodes,end]
  const costs=points.map(q=>visible(start,q)?distance(start,q):Infinity)
  const via=points.map(()=>-1),seen=new Set()
  while(true){
    let i=-1,best=Infinity
    for(let j=0;j<points.length;j++)if(!seen.has(j)&&costs[j]<best){best=costs[j];i=j}
    if(i<0)return []
    if(i===nodes.length){
      const path=[]
      for(;i>=0;i=via[i])path.unshift(points[i])
      return path
    }
    seen.add(i)
    const neighbors=visible(points[i],end)?[...edges[i],nodes.length]:edges[i]
    for(const j of neighbors){
      const cost=best+distance(points[i],points[j])
      if(cost<costs[j]){costs[j]=cost;via[j]=i}
    }
  }
}
