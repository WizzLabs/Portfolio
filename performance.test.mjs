import {preview} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const server=await preview({preview:{host:'127.0.0.1',port:5203,strictPort:true}})
const browser=await chromium.launch({channel:'msedge'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.goto('http://127.0.0.1:5203/')
  await page.waitForSelector('#action:enabled')
  console.log('Edge',browser.version(),await page.evaluate(()=>{
    const gl=document.querySelector('canvas').getContext('webgl2')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  }))
  await page.waitForSelector('.waking',{state:'detached'})
  for(const zone of ['Arrival','Entrance','Showcase','Lab']){
    if(zone!=='Arrival')await page.locator('nav button',{hasText:zone}).click()
    await page.waitForTimeout(3800)
    const sample=await page.evaluate(async()=>{
      const tick=()=>new Promise(requestAnimationFrame)
      const start=await tick(),times=[]
      let now=start
      while(now-start<3500){
        const t=await tick()
        times.push(t-now)
        now=t
      }
      times.sort((a,b)=>a-b)
      const canvas=document.querySelector('canvas')
      return {width:canvas.width,height:canvas.height,fps:+(times.length*1000/(now-start)).toFixed(1),
        medianMs:+times[Math.floor(times.length*.5)].toFixed(1),p95Ms:+times[Math.floor(times.length*.95)].toFixed(1)}
    })
    console.log(zone,sample)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.close()
}
