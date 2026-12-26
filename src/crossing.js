import {after,cue,isCalm,leave,move,wait,timeline} from './flow.js'
// The two crests extend past a fully opaque panel. Switch renderers only
// while the panel covers the viewport, including on very wide displays.
const crest=`<svg viewBox="0 0 1440 180" preserveAspectRatio="none">
 <path fill="#26b7c1" opacity=".52" d="M0 54Q135 -20 324 72T675 82T990 64T1440 34V180H0Z"/>
 <path fill="#74f9ed" d="M0 86Q152 0 351 81T766 70Q948 6 1110 79T1440 52V180H0Z"/>
 <path fill="#00778e" d="M0 94Q152 7 351 89T766 74Q948 18 1110 88T1440 61V180H0Z"/>
 <path fill="#07415c" d="M0 75Q122 39 319 109T715 106Q911 46 1137 99T1440 84V180H0Z"/>
 <path fill="#032039" d="M0 103Q150 68 338 128T746 123Q941 60 1117 116T1440 107V180H0Z"/>
 <path fill="none" stroke="#f4ca77" stroke-width="2" d="M0 104Q150 69 338 129T746 124Q941 61 1117 117T1440 108"/>
</svg>`

const COVER=1.28,RISE=.86,FALL=1.15,SHADE=.12
// Waits for each part to say that it is ready, but not for ever. Tells which ones were late
export async function ready(parts,limit,turn,clock){
 const end=clock()+limit
 let late
 do{
  await turn()
  late=Object.keys(parts).filter(name=>!parts[name]())
 }while(late.length&&clock()<end)
 return late
}
// Arrive gets everything ready behind the tide, which only goes out once that is done.
// Without motion a dark page comes up in its place
export async function crossTide(arrive,leaving=()=>{}){
 const tide=document.createElement('div'),still=isCalm()
 tide.id='tide'
 tide.setAttribute('aria-hidden','true')
 if(!still)tide.innerHTML=crest+crest
 document.body.append(tide)
 // the crests stand out over both edges, so it starts and ends well outside
 const far=innerHeight*COVER,[rise,fall]=still?[SHADE,SHADE]:[RISE,FALL],pass=span=>new Promise(done=>timeline(after(wait(span),cue(done))))
 const off=way=>still?{seen:0}:{y:way*far}
 move(tide,still?{seen:1}:{y:0},{from:off(1),span:rise,slow:true})
 await pass(rise)
 let way=-1
 try{await arrive()}
 catch(e){way=1;throw e}
 finally{
  // it goes on over the other shore, or back from one that is not there
  leave(tide,off(way),{span:fall,slow:true})
  leaving()
 }
 await pass(fall)
}
