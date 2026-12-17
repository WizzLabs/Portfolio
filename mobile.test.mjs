import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {preview} from 'vite'
const server=await preview({preview:{host:'127.0.0.1',port:5202,strictPort:true}})
const browser=await chromium.launch({channel:'msedge'})
try{
  const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  // Hold the 3D bundle while tapping to exercise skip during a cold load.
  let release
  const loaded=new Promise(resolve=>{release=resolve})
  await p.route('**/viewer-*.js',async route=>{await loaded;await route.continue()})
  await p.goto('http://127.0.0.1:5202/',{waitUntil:'domcontentloaded'})
  const skip=await p.locator('#skip').boundingBox()
  await p.touchscreen.tap(skip.x+skip.width/2,skip.y+skip.height/2)
  release()
  await p.waitForSelector('.waking',{state:'detached',timeout:2000})
  assert.equal(await p.isVisible('.waking'),false)
  await p.waitForSelector('#action:enabled')
  await p.waitForSelector('#stick')
  await p.locator('#action').tap()
  await p.waitForTimeout(600)
  console.log('Fullscreen enabled, active:',await p.evaluate(()=>[document.fullscreenEnabled,document.fullscreenElement?.id]))
  assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'museum')
  await p.waitForTimeout(3200)
  const pad=await p.locator('#stick').boundingBox()
  const x=pad.x+pad.width/2,y=pad.y+pad.height/2
  const touch=await p.context().newCDPSession(p)
  for(const [type,touchPoints] of [['touchStart',[{x,y}]],['touchMove',[{x,y:y-32}]]]){
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints})
  }
  await p.waitForFunction(()=>document.querySelector('#number').textContent.includes('Panorama'),null,{timeout:14000})
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await p.locator('nav button:last-child').tap()
  await p.waitForTimeout(6200)
  await p.touchscreen.tap(289,198)
  await p.waitForSelector('dialog .dialogue',{timeout:4000})
  await p.locator('.choices button:last-child').tap()
  await p.waitForSelector('dialog .copy')
  await p.screenshot({path:'.smoke-mobile-chat.jpg'})
  await p.locator('#close').tap()
  await p.touchscreen.tap(438,217)
  await p.waitForSelector('dialog .copy',{timeout:4000})
  await p.locator('#close').tap()
  await p.locator('#fullscreen').tap()
  await p.waitForFunction(()=>!document.fullscreenElement)
  await p.setViewportSize({width:390,height:844})
  await p.waitForSelector('main')
  assert.deepEqual(errors,[])
  console.log('Touch skip, joystick walk to Showcase, Wizz and monitor taps, and portrait restoration passed.')
}finally{
  await browser.close()
  await server.close()
}
