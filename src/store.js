import {ask} from './engine.js'
import {former,orders} from './wire.js'
import {restore} from './run.js'
// The run is kept twice. The rules say which copy to go on from and which one to write next, so that
// a whole position is there after any write, also one that fails. Older versions read the main one
export const MAIN='BigWheel.Neon.3',SPARE=MAIN+'.spare',KEPT=MAIN+'.kept.'
const [STAMP,WHOLE,PLAN]=[0,1,2],[NOTHING,TO_SPARE,TO_MAIN,ASIDE,STALE]=[0,1,2,3,4],FORMAT=1
const told=(...words)=>ask(orders.vault,...words)
const units=text=>Array.from({length:text.length},(_,i)=>text.charCodeAt(i))
const seal=/^\{"seal":\[(\d+),(\d+),(\d+),(\d+),(\d+)\],/

// The release that dealt a run of ruleset 3 can still go on with it
const plain=data=>data?.state?.rules===3?{...data,state:{...data.state,run:former(data.state.run)}}:data
export function sealed(body,number,from){
 const own=told(STAMP,FORMAT,number,from,units(body))[0]
 return '{"seal":['+[FORMAT,number,from,body.length,own]+'],'+body.slice(1)
}
// On a copy of its own, since what an older version left out is filled in
function readable(body){
 try{return !!restore(JSON.parse(body))}catch{return false}
}
// What a place holds: nothing, something that can't be read, or a position with its stamp and number
export function look(text){
 if(text===null)return {kind:0,print:0,from:0,number:0}
 const mark=seal.exec(text),body=mark?'{'+text.slice(mark[0].length):text
 const [,number=0,from=0,,own]=mark?mark.slice(1).map(Number):[]
 const place={kind:1,print:own??told(STAMP,0,0,0,units(text))[0],from,number,body}
 try{place.data=JSON.parse(body)}catch{return place}
 // only a seal makes a record start with a list, also one whose name was damaged
 const whole=mark?told(WHOLE,mark.slice(1).map(Number),units(body))[0]:!Array.isArray(Object.values(place.data??{})[0])
 if(whole&&readable(body))place.kind=2
 return place
}
export function store(disk=()=>localStorage,flush=()=>{}){
 let seen=[null,null],done='',safe=true,strange=false,last=[]
 const texts=()=>[MAIN,SPARE].map(key=>disk().getItem(key))
 // Most looks are at the same two texts as before
 const places=list=>last=list.map(text=>last.find(p=>p.text===text)??{...look(text),text})
 const plan=([main,spare],more)=>told(PLAN,main.kind,main.print,spare.kind,spare.print,spare.from,...more)
 function write(key,text){
  const at=[MAIN,SPARE].indexOf(key)
  try{disk().setItem(key,text)}catch{}
  const now=disk().getItem(key)
  // what a failed write leaves behind is ours, what another page wrote in between is not
  if(at>=0&&(now===text||look(now).kind!==2))seen[at]=now
  return now===text
 }
 function put(body){
  for(let step=0;step<6;step++){
   const now=places(texts()),[main,spare]=now
   const kept=main.kind===1&&disk().getItem(KEPT+main.print)===main.text
   const [place,act]=plan(now,[+kept,+(main.body===body),+now.every((p,i)=>p.text===seen[i])])
   if(act===NOTHING)return true
   if(act===STALE)return null
   const [key,text]={
    [TO_SPARE]:()=>[SPARE,sealed(body,Math.max(main.number,spare.number)+1,main.print)],
    [TO_MAIN]:()=>[MAIN,spare.text],
    [ASIDE]:()=>[KEPT+main.print,main.text]
   }[act]()
   if(!write(key,text))return place===2&&spare.body===body
  }
  return false
 }
 return {
  // whether the last position is on the disk
  get safe(){return safe},
  get note(){return !safe?'Your run can’t be saved here. It ends when you close the game.':strange?'Your saved run can’t be read. A copy of it is kept.':''},
  load(){
   try{
    seen=texts()
    const now=places(seen),[place]=plan(now,[0,0,1])
    if(place===1)done=now[0].body
    strange=!place&&now[0].kind===1
    return (now[place-1]??now[0]).data??null
   }catch{safe=false;return null}
  },
  // Keeps a position. False means that another page went on with the run, so this one is out of date
  save(data){
   const body=JSON.stringify(plain(data))
   if(body===done)return true
   let kept=false
   try{kept=put(body)}catch{}
   if(kept===null)return false
   safe=kept
   if(kept){done=body;flush()}
   return true
  }
 }
}
