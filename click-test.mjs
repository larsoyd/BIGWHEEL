// Every pin that passes the pointer clicks in that moment, in a spin and in a nudge
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {build} from 'esbuild'
import {motion,push} from './src/motion.js'
const folder=mkdtempSync(join(tmpdir(),'bws-click-')),file=join(folder,'audio.mjs')
await build({entryPoints:['src/audio.js'],outfile:file,bundle:true,format:'esm',plugins:[{name:'tapes',setup(b){b.onLoad({filter:/\.mp3$/},({path})=>({contents:path.split('/').pop(),loader:'text'}))}}]})
const played=[],clock={t:5},dial=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}})
const node=()=>({gain:dial(),pan:dial(),playbackRate:dial(),connect(){},stop(){},start(when,from){if(this.buffer.name==='cabinet-fx.mp3')played.push([when,from])}})
globalThis.document={addEventListener(){},hidden:false}
globalThis.fetch=async name=>({arrayBuffer:()=>name})
globalThis.AudioContext=class{
 state='running'
 get currentTime(){return clock.t}
 createGain(){return node()}
 createBufferSource(){return node()}
 createStereoPanner(){return node()}
 async decodeAudioData(name){return {name,duration:999,length:1,numberOfChannels:2,getChannelData:()=>new Float32Array(1)}}
 async resume(){}
}
const {audio}=await import(pathToFileURL(file)),sound=audio()
await new Promise(done=>setTimeout(done,30))
const events=sound.start(),cues=JSON.parse(readFileSync('art/cues.json','utf8')),pins=Object.entries(cues).filter(([name])=>/^pin\d$/.test(name)).map(([,[from]])=>from)
// when a pin was heard, in seconds after the key
const heard=run=>{played.length=0;run();return played.filter(([,from])=>pins.includes(from)).map(([when])=>when-clock.t).sort((a,b)=>a-b)}
const LATE=.013
let clicks=0
const together=(list,ticks,note)=>{
 assert.equal(list.length,ticks.length,note+': '+list.length+' clicks for '+ticks.length+' pins')
 for(const [j,at] of list.entries()){assert(at>=ticks[j]-1e-9&&at<=ticks[j]+LATE,note+': pin '+j+' passes at '+ticks[j].toFixed(3)+' s and clicks at '+at.toFixed(3));clicks++}
}
for(let from=0;from<16;from++)for(let to=0;to<16;to++)for(const [turns,length] of [[2,2.56],[1,1.035],[0,.61]]){
 const p=motion(from,to,turns,length)
 together(heard(()=>events.spin(p.ticks,p.duration)),p.ticks,'spin '+from+' to '+to)
}
for(const way of [-1,1])for(const length of [.48,.24])for(let far=1;far<=16;far++){
 const p=push(0,(way*far+16)%16,way,length),[press,...rest]=heard(()=>events.nudge(way,p.ticks))
 // the lever has a click of its own when it is pressed
 assert.equal(press,0);together(rest,p.ticks,'nudge by '+way*far)
}
rmSync(folder,{recursive:true,force:true})
console.log('[click] clicks='+clicks+' ok')
