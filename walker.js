import {MathUtils} from 'three'
import {arrivalZ,aisleZ,deskX,route,move,distance,ground} from './navigation.js'

const {clamp}=MathUtils
const halfTurn=Math.PI/2
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const nearestYaw=(from,to)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))
const pose=(x,z,yaw=0,pitch=0)=>({x,z,yaw,pitch})
export function createWalker(stations){
  const stops=[pose(0,arrivalZ,0,.185),pose(0,-5,0,.22),pose(0,-16),
    ...stations.map(x=>pose(x,aisleZ)),pose(deskX-5.15,aisleZ,-halfTurn,.112)]
  const archive=pose(stations[0],aisleZ,halfTurn,.08)
  const pos={...stops[0]},keys=new Set()
  const velocity={x:0,z:0},stick={x:0,z:0}
  let path=[],goal=stops[0],yaw=0,pitch=goal.pitch,stride=0,bob=0,settling=false
  let manual=false,turning=false
  // A 37 cm arc clears the hanging entrance sign even at the top of a stride.
  const gravity=9.81,impulse=2.7,flight=2*impulse/gravity,landing=.2
  let airTime=Infinity
  function leap(){
    if(airTime>=flight)airTime=0
  }
  function lift(dt){
    airTime+=dt
    if(airTime<flight)return airTime*(impulse-.5*gravity*airTime)
    if(reduced.matches||airTime>=flight+landing)return 0
    const t=(airTime-flight)/landing
    return -.27*t*(1-t)**2
  }
  function plan(target){
    // Aim through the portals instead of cutting sharply around jambs.
    const via=[]
    const crossing=(a,b,threshold)=>(a<threshold)!==(b<threshold)
    if(crossing(pos.z,target.z,1))via.push({x:0,z:1})
    if(crossing(pos.z,target.z,-14))via.push({x:0,z:-14.65})
    if(crossing(pos.x,target.x,23.5))via.push({x:23.5,z:aisleZ})
    if(pos.z<target.z||pos.x>23.5)via.reverse()
    let p=pos
    const steps=[]
    for(const q of [...via,target]){
      const segment=route(p,q)
      if(!segment.length)return false
      steps.push(...segment)
      p=q
    }
    path=steps
    goal=target
    manual=false;turning=false
    velocity.x=velocity.z=0
    keys.clear()
    return true
  }
  function jump(index,isArchive=false){
    const dest=isArchive?archive:stops[index]
    if(!dest)return
    if(!plan(dest))return
    if(distance(pos,dest)<.02)path=[]
    settling=true
  }
  function walkTo(x,z){
    return plan(pose(x,z,yaw,pitch))
  }
  function nearest(){
    if(pos.z>.51)return 0
    if(pos.z> -13.25)return 1
    if(pos.x>22.1)return stops.length-1
    if(pos.z> -21.5)return 2
    return 3+clamp(Math.floor((pos.x+20)/10),0,3)
  }
  function facingArchive(){
    return pos.x< -13&&Math.sin(yaw)>.7&&Math.abs(pos.z-aisleZ)<5.3
  }
  function face(target){
    yaw=nearestYaw(pos.yaw,target.yaw)
    pitch=target.pitch
  }
  function center(index,isArchive){
    turning=false
    face(isArchive?archive:stops[index])
  }
  function look(dx,dy){
    turning=true
    yaw-=dx
    pitch=clamp(pitch-dy,-1.19,1.23)
  }
  function reset(){
    airTime=Infinity
    keys.clear()
    stick.x=stick.z=0
    velocity.x=velocity.z=0
  }
  const held=(a,b)=>Number(keys.has(a)||keys.has(b))
  function update(dt){
    const sx=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x
    const sz=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+stick.z
    const moving=Math.hypot(sx,sz)
    if(moving){
      path=[];settling=false;manual=true
    }
    const lastX=pos.x,lastZ=pos.z
    if(path.length){
      let remaining=distance(pos,path[0])
      for(let i=1;i<path.length;i++)remaining+=distance(path[i-1],path[i])
      const speed=clamp(remaining*6,.55,22)
      let travel=speed*dt
      while(path.length&&travel>0){
        const point=path[0],d=distance(pos,point)
        if(d<=travel){
          pos.x=point.x;pos.z=point.z;travel-=d;path.shift()
        }else{
          pos.x+=(point.x-pos.x)*travel/d
          pos.z+=(point.z-pos.z)*travel/d
          travel=0
        }
      }
      if(!turning){
        const inWing=pos.x>16&&goal.x>22
        const approachingArchive=goal===archive&&remaining<10
        if(remaining<6||inWing||approachingArchive)face(goal)
        else if(pos.x>22&&goal.x<22)face(pose(0,0,halfTurn))
        else if(pos.z>2&&goal.z<pos.z)face(pose(0,0,0,.07))
        else if(pos.z<-13&&goal.z<=-13)face(pose(0,0))
        else if(pos.z<=2)face(goal)
      }
      if(!path.length&&!turning)face(goal)
    }else{
      if(settling&&!turning)face(goal)
      const speed=(keys.has('ShiftLeft')?6.5:4.25)/Math.max(1,moving)
      const gain=1-Math.exp(-dt*15),sin=Math.sin(pos.yaw),cos=Math.cos(pos.yaw)
      velocity.x+=((sx*cos+sz*sin)*speed-velocity.x)*gain
      velocity.z+=((sz*cos-sx*sin)*speed-velocity.z)*gain
      move(pos,velocity.x*dt,velocity.z*dt)
    }
    const motion=Math.hypot(lastX-pos.x,lastZ-pos.z)
    if(!reduced.matches){
      stride+=Math.min(motion,dt*4.25)*3.09
      bob+=(Math.min(1,motion/Math.max(.001,dt*3.2))-bob)*(1-Math.exp(-dt*9))
    }
    const turn=1-Math.exp(-(turning?14:7)*dt)
    pos.yaw+=(yaw-pos.yaw)*turn
    pos.pitch+=(pitch-pos.pitch)*turn
    pos.height=ground(pos.z)+1.68+lift(dt)+.022*bob*Math.sin(2*stride)
    pos.roll=.003*bob*Math.cos(stride)
  }
  return {pos,keys,stick,look,center,reset,leap,jump,walkTo,update,nearest,facingArchive,
    get walking(){return path.length>0},get manual(){return manual}}
}
