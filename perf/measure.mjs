// Measures the texts, plates and pictures of a page and lets the proved rules judge them
import code,{mark} from '../verified/look/rules.js'
export {mark}
const {exports:rules}=new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(code,'base64url')))
// room can move the memory, so it comes first
const put=words=>{const at=rules.room(words.length);new Uint32Array(rules.memory.buffer,at,words.length).set(words)}
const tenth=n=>Math.max(0,Math.round(10*(n+500)))
const words=box=>box.map(tenth)
// The rules name the first fault. It is taken out until none is left
function each(list,find){
 const left=[...list],bad=[]
 for(let i;left.length&&(put(left.flatMap(x=>x.words)),i=find())>=0;)bad.push(...left.splice(i,1))
 return bad
}

// Runs in the page. A box is left, top, right and bottom in pixels
export function measure(root){
 const c=document.createElement('canvas').getContext('2d'),sheet=document.querySelector(root),num=parseFloat
 const box=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}
 const join=list=>[0,1,2,3].map(i=>Math[i<2?'min':'max'](...list.map(b=>b[i])))
 const css=new Map(),look=e=>css.get(e)??css.set(e,getComputedStyle(e)).get(e)
 const flat=e=>{const s=look(e);return s.backgroundClip!=='text'&&s.borderImageSource==='none'&&(s.backgroundImage!=='none'||!/, 0\)$|transparent/.test(s.backgroundColor))}
 const up=(e,test)=>{for(;e&&e!==sheet.parentElement;e=e.parentElement)if(test(e))return e}
 const name=e=>(e.className.baseVal??e.className??'').toString().split(' ').filter(Boolean).slice(0,2).join('.')||e.tagName.toLowerCase()
 const where=e=>{const p=e.parentElement;return name(p)+'>'+name(e)}
 const drawn=e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true}),seen=e=>drawn(e)&&!e.closest('svg,[aria-hidden=true]:not(.face)')
 // what a list has scrolled away is neither read nor judged
 const shown=(e,b)=>{for(let p=e;p&&p!==sheet.parentElement;p=p.parentElement){const s=look(p);if(/auto|scroll/.test(s.overflowY)){const v=box(p),k=(v[3]-v[1])/(p.offsetHeight||1),f=k*num(s.borderImageWidth)*20/num(s.borderImageSlice)||0;if(b[1]<v[1]+Math.max(f,k*p.clientTop)||b[3]>Math.min(v[3]-f,v[1]+k*(p.clientTop+p.clientHeight)))return false}}return true}
 const texts=[],walk=document.createTreeWalker(sheet,NodeFilter.SHOW_TEXT),range=document.createRange()
 for(let node;(node=walk.nextNode());){
  const e=node.parentElement
  if(!node.data.trim()||!seen(e))continue
  const s=look(e),lines=[]
  for(let i=0;i<node.length;i++){
   range.setStart(node,i);range.setEnd(node,i+1)
   const r=range.getClientRects()[0];if(!r)continue
   const last=lines.at(-1);if(last&&Math.abs(last.top-r.top)<r.height/2)last.text+=node.data[i];else lines.push({text:node.data[i],top:r.top,left:r.left,height:r.height})
  }
  c.font=[s.fontStyle,s.fontWeight,s.fontSize,s.fontFamily].join(' ');c.letterSpacing=s.letterSpacing==='normal'?'0px':s.letterSpacing
  const caps=c.measureText('H').actualBoundingBoxAscent
  for(const l of lines){
   if(!l.text.trim()||num(s.fontSize)<1||s.color==='rgba(0, 0, 0, 0)'&&s.backgroundClip!=='text')continue
   const lead=l.text.length-l.text.trimStart().length,text=l.text.trim(),say=t=>s.textTransform==='uppercase'?t.toUpperCase():t
   const m=c.measureText(say(text)),[over,under]=[m.fontBoundingBoxAscent,m.fontBoundingBoxDescent].map(Math.round),k=l.height/(over+under),base=l.top+k*over
   const left=l.left+(lead?k*c.measureText(l.text.slice(0,lead)).width:0)
   const ink=[left-k*m.actualBoundingBoxLeft,base-k*m.actualBoundingBoxAscent,left+k*m.actualBoundingBoxRight,base+k*m.actualBoundingBoxDescent]
   if(!shown(e,ink))continue
   const plate=up(e,flat),own=plate&&plate!==sheet&&plate.textContent.trim().length<30&&look(plate).display!=='inline'?plate:null
   texts.push({e,own,text,ink,caps:[base-k*caps,base],size:k*num(s.fontSize),font:s.fontFamily.split(',')[0],color:s.color,face:s.getPropertyValue('--face'),edge:s.getPropertyValue('--edge')})
  }
 }
 const rows=new Map();for(const t of texts)if(t.own)rows.set(t.own,new Set([...rows.get(t.own)??[],Math.round(t.caps[1]/3)]))
 const one=t=>t.own&&rows.get(t.own).size===1
 const PICTURES='.sign,.medal,.hub .glyph,.mate .art,.receipt .pic,.receipt .glyph,.suit,.bones .glyph,.figures i,.nudgedKey .glyph,.tile em .glyph'
 const pictures=[...sheet.querySelectorAll(PICTURES)].filter(e=>drawn(e)&&shown(e,box(e))).map(e=>({e,ink:box(e)}))
 const block=e=>{while(look(e).display.startsWith('inline')&&e.parentElement!==sheet)e=e.parentElement;return e}
 const plates=[...sheet.querySelectorAll('*'),sheet].filter(e=>seen(e)&&look(e).borderImageSource!=='none').map(e=>{
  const s=look(e),b=box(e),k=(b[2]-b[0])/e.offsetWidth||1,w=k*num(s.borderImageWidth),slice=num(s.borderImageSlice),f=w*20/slice
  const [x,X,y,Y]=(slice===58?[31,50,34,54]:[36,57,37,58]).map(n=>n*w/slice),[l,t,r,d]=b
  return {e,box:[l+f,t+f,r-f,d-f],rivets:slice===58||slice===62?[[l+x,t+y,l+X,t+Y],[r-X,t+y,r-x,t+Y],[l+x,d-Y,l+X,d-y],[r-X,d-Y,r-x,d-y]]:[]}
 })
 // phrases: what stands together in one block, with the plates of its numbers and its small pictures
 const phrases=new Map(),add=(e,b,what)=>{const key=block(e);if(!phrases.has(key))phrases.set(key,{e:key,parts:[]});phrases.get(key).parts.push({box:b,what})}
 for(const t of texts)add(one(t)?t.own:t.e,one(t)?box(t.own):t.ink,t.text)
 for(const p of pictures)if(!up(p.e.parentElement,e=>rows.get(e)?.size===1))add(p.e,p.ink,name(p.e))
 const em=num(look(sheet).fontSize),upright=innerWidth/innerHeight<1.1,out={em,upright,wide:innerWidth,high:innerHeight}
 out.texts=texts.map(t=>({text:t.text,at:where(t.e),ink:t.ink,size:t.size,font:t.font,color:t.color,face:t.face,edge:t.edge,raised:look(t.e).backgroundClip==='text',
  dim:!!t.e.closest('[disabled],[aria-pressed=false]'),way:/\b(gain|cost)\b/.exec(up(t.e,e=>/\b(gain|cost|twist|even)\b/.test(e.className))?.className??'')?.[1],
  ground:t.own?look(t.own).backgroundImage:'',tag:!!t.own&&look(t.own).backgroundImage.startsWith('linear')}))
 out.frames=texts.flatMap(t=>plates.filter(p=>p.e.contains(t.e)).map(p=>({text:t.text,at:where(t.e)+' in '+name(p.e),box:t.ink,frame:p.box})))
 out.parts=[...phrases.values()].map(p=>({at:where(p.e),list:p.parts}))
 for(const e of rows.keys())out.parts.push({at:'inside '+name(e),list:[...texts.filter(t=>t.own===e).map(t=>({box:t.ink,what:t.text})),...pictures.filter(p=>e.contains(p.e)).map(p=>({box:p.ink,what:name(p.e)}))]})
 const zone=e=>up(e,x=>x.matches('.face,.synergy,.tile,.disc,.inventory,.dealer'))??sheet
 const zones=new Map(),into=(z,x)=>zones.set(z,[...zones.get(z)??[],x])
 for(const p of phrases.values())into(zone(p.e),{at:where(p.e),text:p.parts[0].what,box:join(p.parts.map(x=>x.box))})
 for(const p of plates)if(p.rivets.length&&p.e!==sheet)for(const b of p.rivets)into(zone(p.e),{at:'rivet of '+name(p.e),text:'',box:b})
 out.zones=[...zones].map(([z,list])=>({at:name(z),list}))
 // a plate of its own: its text stands in the middle, counted by the height of its capitals
 const flats=new Map();for(const t of texts)if(t.own)flats.set(t.own,[...flats.get(t.own)??[],t])
 out.middles=[]
 const face=e=>{const [l,t,r,b]=box(e);return e.matches('.action,.claim')&&/url/.test(look(e).backgroundImage)?[l,t,l+(r-l)*.987,t+(b-t)*.841]:[l,t,r,b]}
 const middle=(at,text,b,frame,size,down=true)=>out.middles.push({at,text,box:b,frame,size,down})
 for(const [e,list] of flats){
  if(!shown(e,box(e)))continue
  const inner=pictures.filter(p=>e.contains(p.e)).map(p=>p.ink),b=join([...list.map(t=>[t.ink[0],t.caps[0],t.ink[2],t.caps[1]]),...inner])
  middle(where(e),list.map(t=>t.text).join(' '),b,face(e),list[0].size,new Set(list.map(t=>Math.round(t.caps[1]))).size===1&&!inner.length)
 }
 const inks=e=>[...texts.filter(t=>e.contains(t.e)).map(t=>t.own&&e.contains(t.own)&&e!==t.own?box(t.own):[t.ink[0],t.caps[0],t.ink[2],t.caps[1]]),...pictures.filter(p=>e.contains(p.e)).map(p=>p.ink)]
 const pair=(subject,frame,{down=false,across=true}={})=>{for(const e of sheet.querySelectorAll(subject)){const f=e.closest(frame),list=f&&seen(e)&&shown(f,box(f))?inks(e):[];if(!list.length)continue
  const plate=plates.find(p=>p.e===f)?.box??box(f),b=join(list);middle(where(e)+' in '+name(f),e.textContent.trim().slice(0,30),across?b:[plate[0],b[1],plate[2],b[3]],plate,Math.max(2*em,...texts.filter(t=>e.contains(t.e)).map(t=>t.size)),down)}}
 if(!upright){for(const q of ['b','small','.art'])pair('.mate '+q,'.mate');pair('.face .name','.face');pair('.face .kind','.face');pair('.face .medal','.face')}
 for(const [a,b] of [['.sum b','.sum'],['.sum small','.sum'],['.ribbon b','.ribbon'],['.synergy h4','.synergy'],['.gauge small','.gauge span'],['.gauge b','.gauge span'],['.receipt .caption','.receipt'],['.receipt ol','.receipt'],['.receipt p','.receipt'],
  ['.hub b','.hub'],['.turns small','.keys'],['.turns','.keys'],['#sheet h3','#sheet'],['.over','#sheet']])pair(a,b)
 for(const f of ['.receipt','.suitKey','.hub','.nudgedKey'])pair(f,f,{down:true})
 pair('.gauge','.gauge',{down:true,across:false})
 // the row of cards, or the album, fills its page from side to side
 for(const e of sheet.querySelectorAll('.table,.album,.hand')){const b=box(e);if(b[2]>b[0]&&!e.parentElement.closest('.table')?.getClientRects().length)middle(where(e)+' in the page','',[b[0],0,b[2],0],[box(sheet)[0],0,box(sheet)[2],0],2*em,false)}
 // the disc of an effect stands beside the middle of its sentence
 for(const e of sheet.querySelectorAll('.effect:has(.sign)')){const s=e.querySelector('.sign'),list=texts.filter(t=>e.contains(t.e));if(!list.length||!seen(e)||!shown(e,box(e)))continue
  const own=box(s),b=join(list.map(t=>[t.ink[0],t.caps[0],t.ink[2],t.caps[1]]));middle('sign beside effect',list[0].text,[own[0],b[1],own[2],b[3]],own,list[0].size,true)}
 // what belongs on one line, across the cards of a hand and down the edges of a card
 out.lines=[]
 const line=(at,list)=>{if(list.length>1)out.lines.push({at,list})}
 const faces=[...sheet.querySelectorAll('.hand .face')].filter(seen)
 if(!upright)for(const q of ['.medal','.kind','.sum','.ribbon','[data-own] .caption','.rail .caption','.mates','.chance'])line('top of '+q,faces.map(f=>f.querySelector(q)).filter(Boolean).map(e=>box(e)[1]))
 for(const f of [...faces,...sheet.querySelectorAll('.still .face')]){
  const rows=[...f.querySelectorAll('.caption,.chance')].filter(seen);if(!upright)line('left edge of rows',rows.map(e=>box(e)[0]));if(!upright)line('right edge of rows',rows.map(e=>box(e)[2]))
  line('left edge of sentences',[...f.querySelectorAll('.effect>span:last-child')].map(e=>box(e)[0]))
 }
 line('right edge of keys',[...sheet.querySelectorAll('.suitKey b')].filter(seen).map(e=>e.closest('[aria-pressed=true]')?null:box(e)[2]).filter(n=>n!==null))
 for(const m of sheet.querySelectorAll('.mates'))if(seen(m))line('row of relic numbers',[...m.querySelectorAll('b')].map(e=>box(e)[1]))
 // on a wide screen nothing but a list scrolls
 out.scrolls=upright?[]:[sheet,...sheet.querySelectorAll('*')].filter(e=>/auto|scroll/.test(look(e).overflowY)&&e.scrollHeight>e.clientHeight+1&&!e.matches('.tiles,.ladder')&&e.querySelector('.synergy')).map(e=>({at:name(e),by:e.scrollHeight-e.clientHeight}))
 return out
}

const LEVEL={gap:.22,slack:.075}
// Two rounds are apart by the distance of their middles, whatever their boxes do
const round=x=>/^rivet|>(medal|badge)$/.test(x.at),wide=x=>x.box[2]-x.box[0],mid=(x,i)=>(x.box[i]+x.box[i+2])/2
const rolls=(a,b)=>round(a)&&round(b)&&Math.hypot(mid(a,0)-mid(b,0),mid(a,1)-mid(b,1))>(wide(a)+wide(b))/2
// A token may cover a rivet, but not half of it. The sign of a mark sits on its picture
const hides=(a,b)=>rolls(a,b)||/>mark\./.test(a.at)&&a.at.split('>')[1]===b.at.split('>')[1]||b.at.startsWith('rivet')&&(a.at.startsWith('rivet')||[0,1].every(i=>a.box[i]<=b.box[i]&&a.box[i+2]>=b.box[i+2]))
// Counts what is wrong with a page, each with its place and its words
export function faults(page,ground=()=>null){
 const {em,texts}=page,bad=[],say=(kind,x,more='')=>bad.push({kind,at:x.at,text:x.text??'',more})
 for(const x of each(page.frames.map(f=>({...f,words:[...words(f.box),...words(f.frame)]})),()=>rules.outside()))say('outside',x)
 for(const z of page.zones){
  const own=z.at.startsWith('disc'),list=z.list.map(p=>({...p,words:words(p.box)}))
  for(let i;list.length&&(put(list.flatMap(x=>x.words)),i=rules.touching(own?0:Math.round(10*LEVEL.gap*em)))>=0;){const a=list[i>>16],[b]=list.splice(i&65535,1);if(!hides(a,b)&&!hides(b,a))say('touching',a,'and '+b.at+' "'+b.text+'"')}
 }
 for(const p of page.parts){
  const list=p.list.map(x=>({at:p.at,text:x.what,words:words(x.box)}))
  for(let i;list.length>1&&(put(list.flatMap(x=>x.words)),i=rules.touching(0))>=0;){const a=list[i>>16],[b]=list.splice(i&65535,1);say('touching',a,'and "'+b.text+'"')}
 }
 for(const m of page.middles){
  const off=[m.box[0]+m.box[2]-m.frame[0]-m.frame[2],m.box[1]+m.box[3]-m.frame[1]-m.frame[3]].map(n=>(n/2).toFixed(1)),slack=Math.round(20*Math.max(1,LEVEL.slack*m.size))
  put([...words(m.box),...words(m.frame)])
  if(rules.uncentred(slack,m.down?slack:1e6)>=0)say('off centre',m,'right='+off[0]+(m.down?' down='+off[1]:'')+' px')
 }
 for(const x of page.scrolls)say('scrolls',x,'by '+x.by+' px')
 for(const l of page.lines){put(l.list.map(tenth));const i=rules.uneven(12);if(i>=0)say('uneven',l,l.list.map(n=>n.toFixed(1)).join(' '))}
 const scale=new Map();for(const t of texts)if(!/crest>name|entry>b/.test(t.at)){const n=Math.round(t.size/em*10)/10;if(!scale.has(n))scale.set(n,t.at)}
 const sizes=[...scale].sort((a,b)=>a[0]-b[0]),least=18*Math.min(1,page.wide/1080,page.high/1080)
 for(const t of texts){
  if(t.size<least-.05)say('small',t,t.size.toFixed(1)+' px')
  const rgb=s=>(s.match(/#[0-9a-f]{6}|(rgba?|color)\([^)]*\)/gi)??[]).map(v=>v[0]==='#'?parseInt(v.slice(1),16):v.match(/[\d.]+(?![\w-])/g).slice(0,3).reduce((n,x)=>n<<8|Math.round(v[0]==='c'?255*x:x),0))
  // what is large may be fainter, and the red button is the one of the game
  const contrast=t.size>=2.55*em?3:4.5,reads=(a,b)=>rules.legible(a,b,Math.round(10*contrast)),hue=n=>(n>>8&255)>(n>>16)?'gain':'cost'
  if(t.tag){
   const enamel=rgb(t.ground),want=/^−/.test(t.text)?'cost':/^\+/.test(t.text)&&!t.way?'gain':t.way
   if(want&&enamel.length&&hue(enamel[0])!==want)say('wrong colour',t,'stands on '+hue(enamel[0]))
   if(!enamel.every(n=>reads(rgb(t.color)[0],n)))say('faint',t,'on #'+enamel[0].toString(16).padStart(6,'0'))
  }else if(t.raised){const edge=rgb(t.edge)[0];if(!rgb(t.face).every(n=>reads(n,edge)))say('faint',t)
   if(/^[−+]/.test(t.text)&&hue(rgb(t.face)[1])!==(t.text[0]==='−'?'cost':'gain'))say('wrong colour',t)
  }else{const under=ground(t.ink);if(under&&!t.dim&&!/inscription/.test(t.at)&&!under.every(n=>reads(rgb(t.color)[0],n)))say('faint',t,under.map(n=>'#'+n.toString(16).padStart(6,'0')).join(' '))}
 }
 return {bad,sizes,texts:texts.length,boxes:page.frames.length+page.middles.length+page.zones.reduce((n,z)=>n+z.list.length,0)}
}
