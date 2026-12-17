import assert from 'node:assert/strict'
import {clear,ground,move,route,stair} from './navigation.js'
globalThis.matchMedia=()=>({matches:false})
const {createWalker}=await import('./walker.js')
const walker=createWalker([-15,-5,5,15])
function run(frames){
  for(let i=0;i<frames;i++){
    walker.update(1/60)
    assert.ok(clear(walker.pos.x,walker.pos.z),'Camera penetrated an obstacle')
  }
}
let tested=0
for(let x=-21.5;x<=32.5;x+=1.5)for(let z=-35;z<=33.5;z+=1.5){
  if(!clear(x,z))continue
  const pts=route({x,z},{x:0,z:-16})
  assert.ok(pts.length,'Unreachable floor at '+x+', '+z)
  let p={x,z}
  for(const q of pts){
    for(let i=1;i<=80;i++)assert.ok(clear(p.x+(q.x-p.x)*i/80,p.z+(q.z-p.z)*i/80))
    p=q
  }
  tested++
}
assert.equal(ground(28),-stair.rise*stair.count)
assert.equal(Math.abs(ground(2)),0)
walker.keys.add('KeyD')
run(380)
assert.ok(walker.pos.x>18&&walker.pos.x<19)
walker.jump(1)
run(300)
assert.equal(walker.pos.z,-5)
walker.keys.add('KeyD')
run(65)
assert.ok(walker.pos.x>3.9)
walker.keys.add('KeyW')
run(100)
assert.ok(walker.pos.z< -7)
walker.jump(3)
run(300)
walker.keys.add('ArrowUp')
run(240)
assert.ok(walker.pos.z< -32&&walker.pos.z> -33)
walker.jump(7)
run(300)
assert.equal(walker.pos.x,25.85)
walker.keys.add('ArrowUp')
run(240)
assert.ok(walker.pos.x>29.75&&walker.pos.x<30,'Stopped by desk')
walker.jump(7)
run(240)
walker.keys.add('KeyA')
run(17)
walker.keys.delete('KeyA')
walker.keys.add('ArrowUp')
run(160)
assert.ok(walker.pos.x>28.15&&walker.pos.x<28.27,'Stopped by chair')
walker.keys.add('KeyD')
run(34)
walker.keys.delete('KeyD')
run(40)
assert.ok(walker.pos.x>29.75&&walker.pos.x<30,'Stopped by desk')
walker.jump(0)
run(420)
assert.equal(walker.pos.z,28)
walker.look(Math.PI/2,0)
run(60)
walker.keys.add('KeyW')
run(60)
assert.ok(walker.pos.x>3.5)
walker.jump(7)
run(39)
walker.keys.add('KeyA')
run(1)
assert.ok(!walker.walking)
const p={x:0,z:-5}
move(p,45,0)
assert.ok(p.x<8.55)
console.log(tested,'walkable start positions, slide, stair height, desk and pedestal collisions, transitions and manual interruption passed.')
for(const stop of [0,1,2,3,7]){
  for(const fps of [30,60,120]){
    walker.jump(stop)
    run(420)
    const height=ground(walker.pos.z)+1.68
    walker.leap()
    let peak=0,low=0
    for(let i=0;i<fps;i++){
      if(i===Math.floor(fps*.25))walker.leap()
      walker.update(1/fps)
      const h=walker.pos.height-height
      peak=Math.max(peak,h)
      low=Math.min(low,h)
    }
    assert.ok(peak>.36&&peak<.38,'Single jump, even with repeated Space')
    assert.ok(low<-.03&&low>-.05,'Soft landing compression')
    assert.ok(Math.abs(walker.pos.height-height)<.001,'Returned to local floor')
  }
}
console.log('Jump and landing in each zone passed at 30, 60 and 120 Hz.')

