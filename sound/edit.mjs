// BIG WHEEL 1.5.3. Run from the root with node sound/edit.mjs.
// A cut is (recording ID, in point, placement, duration, level, pan, speed).
import {read,frames,stereo,rate,decode,encode,cut,dub,print,reflect,pack,verify} from './mix.mjs'

import {attack,length,search} from './balance.mjs'
import {beds,strike,struck} from './hits.mjs'
import {writeFileSync} from 'node:fs'
const fit=process.argv[2]==='--fit'
const profile=fit?null:read('sound/attack.json')
const rows=[]
verify('foley')
verify('stems')
const key=[15.08721,19.61108,44.384,2.2329,7.15973]
const contacts=[31.75862,16.08425,28.38612,18.32977,17.50315,36.25331,21.0631,7.06715]
const chips=[.64798,3.59315,8.98054,11.59019,1.0294,3.32598,3.80688,6.46404]
const snaps=[.2841,23.29846,24.15304,8.20379,23.75984,9.52476,15.9319,9.22848, .89161,1.57408]
const clips=[13.8088,14.08694,1.33882,4.00118,2.93859,5.48426,2.36469,4.77705]
const pipes=[2.95719,1.19293,.48515,2.41132,.88236]
const wood=[.04081,.70452,2.554,3.51223,5.17529]
const hit=(x,id,peak,at,n,g,p=0,s=1)=>cut(x,id,peak-.0021*s,at,n,g,p,s,.6)
function double(x,i,level=1,sea=false){
 // Dry central hammer, millisecond separation from the physical rebound.
 hit(x,812331,contacts[i%8],0,.075,.168*level,0,1.05)
 hit(x,83915,clips[(i+4)%8],.001,.06,.15*level,.09)
 hit(x,637735,key[i%5],.005,.091,.115*level,-.10,1.06)
 if(sea)hit(x,643500,[4.99973,1.46703,.6524][i%3],.012,.134,.098,-.28,1.13)
}
// Recorded pitched metal. Move only a bell or a bar to its target note.
// Use different strikes at the head and the crest, not a repeated beep.
function bell(x,t,midi,g,pan,voice=0,span=.245){
 const hz=440*2**((midi-69)/12)
 const [id,start,root]=[[531031,.118,1965],[348923,0,2795],[441843,.261,2590],[353233,.133,1824]][voice]
 const speed=hz/root
 cut(x,id,start,t,Math.min(span,(voice===0?.196:voice===2?.28:.9)/speed),g,pan,speed,.78)
}
function cascade(x,t,notes,g,sea,step=.063){
 notes.forEach((m,i)=>{
  const p=i?((i&1)?.48:-.51):0
  const n=m-Number(sea)
  const at=t+step*i
  bell(x,at,n,g*(i===0?1:i===notes.length-1?.98:.83),p,i%3===0&&sea?3:[0,2,1][i%3])
  bell(x,at+.005,n-12,g*.52,-p,i%2?0:1,.208)
 })
}
// Let the wheel and drawer strike through unpitched steel. The prize
// answers separately on the two stage scales F Ab C Eb and E G B D.
function impact(x,name,sea){
 const i=['stop','unlock','key','punch','clear','vault','nova'].indexOf(name)
 if(i<0){
  const n=Number(name.at(-1)),pitch=[89,92,96,99][n]-Number(sea)
  double(x,n+3,.82+.09*n,sea)
  bell(x,.014,pitch,.164+.014*n,-.08,sea?3:0,.237)
  bell(x,.048,pitch-12,.129,.32,1,.29)
  bell(x,.069,pitch,.124,-.25,2,.189)
  if(n<2)bell(x,.099,pitch,.071,.27,1,.186)
  hit(x,633997,chips[n],.084,.118,.088,-.36)
  if(n>1)cut(x,874643,3.774,.131,.34,.045+n*.009,.41,.84)
  return
 }
 double(x,i,1,sea)
 if(name==='stop'){
  hit(x,637820,wood[0],.004,.165,.16)
  hit(x,104373,pipes[0],.008,.094,.13,-.13,.85)
  hit(x,643500,4.99973,.087,.25,.106,.21,1.12)
  hit(x,83915,clips[0],.129,.149,.092,-.17)
 }else if(i<=3){
  hit(x,428640,[.53775,1.90842,2.77471][i-1],.002,.085,.124)
  hit(x,633997,chips[i],.061,.093,.092,-.27)
  if(i===3)hit(x,104373,pipes[2],.011,.11,.11,.24,.83)
 }else{
  hit(x,637820,wood[i-3],.003,.185,.135)
  hit(x,104373,pipes[i-3],.001,.145,.155,-.14,i===6?.78:1)
  cut(x,184343,0,.005,.15,.107,.086,i===6?.68:.89)
  hit(x,643500,1.46703,.078,.21,.094,-.18)
  cut(x,320006,46.734,.172,i===6?1.94:1.12,.094,.19,1.03)
  if(i===6)cut(x,172266,3.294,.143,.77,.144,-.25)
 }
}
function meter(x,i){
 if(i<8){
  hit(x,633997,chips[i],0,.042,.12,0,.97)
  hit(x,83915,clips[i],.003,.042,.13)
  hit(x,707910,[1.07168,.80989,1.47467][i%3],.008,.036,.086)
 }else if(i<11){
  hit(x,707910,[1.07168,.80989,1.47467][i-8],0,i===10?.26:.067,.15)
 }else if(i===13||i===14||i>=22){
  if(i===14)double(x,5,.77)
  else cut(x,i>=24?320006:643500,i>=24?47.436:3.76,.007,x.length/2/rate-.018,.109,.22)
 }else{
  const type=i===11||i===12||i===15?0:1+Math.floor((i-16)/2)
  const sea=i>=15&&i%2===1
  double(x,i,1.04,sea)
  // The spring slips free, then contact with the rail opens the till.
  hit(x,428640,1.13117,0,.063,.129)
  cut(x,83915,15.271,.017,.321,.125,-.17,1.07)
  hit(x,104373,pipes[i%5],i===12||i===18?.092:.083,.128,.123,.13,.84)
  cut(x,209578,.089,.052,.48,sea?.075:.104,.09,.91,.73)
  hit(x,453763,[.88356,9.52688,19.297,26.6941][type],.171+type*.014,.236,sea?.046:.072,.12,.79)
  // Shadow the original hammer pitch and leave an opening in the tray.
  if(sea)bell(x,.206,88,.125,-.11,3,.28)
  if(type===2)bell(x,.312,sea?95:96,.095,.28,1,.29)
  if(type===3)cascade(x,.362,[84,89,96,101],.119,sea,.117)
  cut(x,707910,.447,.317+type*.048,.56+type*.18,.084,-.52,1.05)
  cut(x,320006,45.861+.68*type,.346+type*.061,.621+type*.21,.092+.008*type,.49,1.04)
  if(type)cut(x,72571,[0,.232,1.308,3.602][type],.391+type*.055,.14+type*.057,.042+.008*type,-.25,.77)
 }
}
function landing(x,name,sea){
 if(name==='brake'){
  cut(x,643500,.366,.06,.266,.082,.26,1.18)
  return
 }
 if(name.startsWith('step')){
  const n=Number(name.at(-1))
  bell(x,.042,[89,92,96,99][n]-Number(sea),.142,.21,sea?3:1,.245)
  bell(x,.101,[89,92,96,99][n]-Number(sea),.16,-.18,0,.21)
  hit(x,201809,.01272,.022,.135,.169,.28)
  hit(x,812331,contacts[7-n],[.111,.164,.209,.239][n],.107,.153,-.15)
  cut(x,874643,[.284,3.859,7.476,10.89][n],.067,.28,.09,.32,.84)
  return
 }
 const tier=name.startsWith('chip')?0:name.startsWith('raise')?1:['match','big','vault','nova'].indexOf(name)+2
 const v=Number(name.at(-1))||0
 const runs=[[89,96],[89,92,96],[84,89,92,96],[84,89,96,92,101],[77,84,89,92,96,101],[77,84,89,92,96,99,101,96,101]]
 const notes=tier===0&&v===1?[84,89]:tier===0&&v===2?[89,92]:runs[tier]
 const pan=v===1?-.43:.43
 // Nip-it and Aztec are mechanical reel and bell performances. Leave
 // the physical spacing inside the runs untouched.
 cut(x,172266,[3.321,4.835,5.957][v],.018,.23+.052*tier,.169,pan*.5)
 hit(x,633997,chips[v+tier],.039,.226,.14,-pan)
 cascade(x,.071,notes,[.235,.24,.226,.235,.229,.216][tier],sea,.105)
 if(tier<4){
  // Catch the upward motion again after the rack has traveled. This voice
  // is audible between the initial latch and the first scoring tooth.
  bell(x,.265,[96,96,99,101][tier]-Number(sea),.17,-pan,1,.262)
 }
 if(tier===5)cut(x,172266,5.891,.617,.777,.14,-.4)
 cut(x,874643,[.243,3.76,7.361][v],.131,.441+.09*tier,.092,pan,.86)
 cut(x,707910,.49,.182,.452+.103*tier,.142,-pan)
 if(tier>0)cut(x,72571,1.306+.252*tier,.12+.08*tier,.14+.082*tier,.101,pan*.7,.78+.038*tier)
 if(tier>1)cut(x,320006,46.728,.204,.72+.1*(tier-2),.151,.39)
 if(tier>3)cut(x,453763,9.499,.528,.57,.12,-.28,.86)
}
function deck(x,name){
 if(name.startsWith('pin')){
  const i=Number(name.slice(3))
  hit(x,261178,snaps[i],0,.056,.113)
  hit(x,633997,chips[i%8],.003,.052,.076)
 }else if(name==='motor'){
  cut(x,812331,30.847,.04,.918,.107)
  cut(x,643500,3.766,.512,1.463,.092)
  cut(x,172266,.618,2.08,.708,.082,-.12)
 }else if(name==='slam'||name==='small')double(x,3,.91)
 else if(name==='chip')hit(x,201809,.01272,0,.177,.186)
 else if(name==='rain')cut(x,320006,51.093,0,1.57,.165)
 else if(name==='jack')cut(x,172266,3.297,0,1.16,.159)
}
function press(x,name){
 const i=name.startsWith('push')?Number(name.at(-1)):name==='up'?3:4
 hit(x,428640,[.53775,1.13117,2.77471,.87462,1.90842][i],0,.08,.193)
 hit(x,261178,snaps[5+i],.001,.083,.114)
 if(i<3){
  hit(x,812331,contacts[i+2],.004,.091,.139)
  hit(x,637820,wood[i],.009,.119,.116)
 }else if(i===4)hit(x,643500,.6524,.007,.28,.143)
}
function milestones(x,name,sea){
 if(name==='clear'||name.startsWith('floor')){
  const i=name==='clear'?0:Number(name.at(-1))-1
  bell(x,.003,[96,100,98,91,95,96][i],.168,-.05,1,.345)
  cut(x,72571,1.298+.335*i,.081,.378,.116,.25,.85)
  cut(x,874643,3.738,.115,.802,.088,-.34)
  cut(x,320006,50.982,.247,1.064,.143,.19)
 }else if(name.startsWith('rise')){
  bell(x,.004,[89,92,96,99][Number(name.at(-1))]-Number(sea),.138,.14,1)
 }else{
  hit(x,83915,clips[4],0,.086,.145)
  hit(x,633997,chips[3],.042,.127,.119,.26)
 }
}
function foil(){
 const old=decode('sound/stems/foil.mp3')
 const source=read('sound/stems/foil.json')
 function get(id){
  const [start,duration]=source[id]
  return print(old.slice(frames(start)*2,frames(start+duration)*2))
 }
 // Preserve the applause and wrapper. Replace every pitched reveal.
 const clips={peel:get('peel'),flip:get('flip'),lift:stereo(.81),hall:get('hall'),claps:get('claps')}
 // A bank of real pins winds into gold. No oscillator sweep.
 for(const [j,at] of [.006,.136,.243,.332,.409,.473,.522,.56,.59].entries()){
  hit(clips.lift,261178,snaps[j],at,.102,.135+.018*j)
  hit(clips.lift,633997,chips[j%8],at+.014,.111,.107+.01*j,j%2?.32:-.32)
 }
 cut(clips.lift,643500,3.823,.065,.604,.158)
 cut(clips.lift,874643,3.581,.192,.436,.139,.28)
 print(clips.lift)
 for(let i=0;i<clips.lift.length;i++)clips.lift[i]*=.86
 for(const sea of [false,true])for(const [slot,name] of ['common','rare','epic','gold','gold2','gold3'].entries()){
  const i=Math.min(slot,3),repeat=slot-i
  const x=stereo([.61,.76,.918,3.12][i])
  const notes=[[89,96],[89,92,96],[84,89,92,96,101],[77,84,89,92,96,101,96,99,101]]
  // A double and a triple gold get a new answer on each reveal.
  if(repeat===1)notes[3]=[84,89,92,96,101,99,96,92,96]
  if(repeat===2)notes[3]=[89,96,92,99,96,101,96,99,101]
  double(x,i+2+repeat,1.04,sea)
  hit(x,201809,.01272,.002,.11,.158)
  hit(x,637820,wood[i],.009,.175,.148)
  cascade(x,.009,notes[i],.221,sea,[.088,.071,.064,.083][i])
  cut(x,874643,[.24,3.82,7.404,10.8][i],.066,.38+.121*i,.091,.33,.92)
  cut(x,707910,.462,.038,.392+.15*i,.112,-.37)
  if(i)cut(x,172266,[0,3.299,4.788,5.842][i],.034,.273+.108*i,.125,.27)
  if(i===3){
   cut(x,72571,.235+.63*repeat,.322,.796,.098,repeat===1?.31:-.31,.86)
   cut(x,320006,45.738+repeat*2,.16,1.73,.166,repeat===1?-.46:.46)
   cut(x,209578,.077,.551,.914,.124,-.25,.94)
   dub(x,clips.hall,.417,.093)
  }
  reflect(x)
  const id=(sea?'sea-':'')+name
  clips[id]=struck('foil',id,print(x))
 }
 pack('foil',clips)
}
// Rebalance the bed, not the score. The direct recordings are mixed after
// EQ, with their own short reflections and no bus compression in the file.
function feedback(x,name){
 const selection=['hearts','diamonds','spades','advance','reroll','pairs','gallery','deal'].indexOf(name)
 const opening=['open','toggleOn','inspect','help','settings'].includes(name)
 if(selection>=0){
  hit(x,633997,chips[selection],0,.091,.177)
  hit(x,83915,clips[selection],.012,.113,.128)
  if(name==='deal'||name==='reroll')cut(x,707910,.714,.057,.36,.188,-.1)
 }else if(opening){
  hit(x,428640,.53775,0,.079,.154)
  hit(x,633997,chips[4],.016,.102,.129)
 }else{
  const i=name==='close'||name==='toggleOff'?4:name==='hover'||name==='wheel'?1:6
  hit(x,261178,snaps[i],0,.083,i===1?.095:.149)
  if(name==='legend'||name==='win')cut(x,172266,4.824,.05,.512,.143,.3)
 }
}
// The teeth of a long count stay behind the hits, two decibels down above 5 kHz
function soften(x){
 const k=1-Math.exp(-2*Math.PI*5000/rate)
 for(let c=0;c<2;c++)for(let i=c,low=0;i<x.length;i+=2){low+=k*(x[i]-low);x[i]=low+.79*(x[i]-low)}
}
const editors={impact,landing,press,counter:meter,'cabinet-fx':deck,milestones,feedback}
for(const [bank,edit] of Object.entries(editors)){
 const primary=['press','impact','counter'].includes(bank)
 if(fit&&!primary)continue
 const before=fit?decode('sound/stems/'+bank+'.flac'):null
 const file='art/'+(bank==='cabinet-fx'?'cues':bank)+'.json',index=beds(bank,file)
 const tape=decode('sound/stems/'+bank+(bank==='feedback'?'.mp3':'.flac'),2,
  bank==='feedback'?'anull':'equalizer=f=310:t=q:w=0.9:g=-1,equalizer=f=2200:t=q:w=0.9:g=1.65,highshelf=f=5100:g=2.75')
 for(const [id,[at,span]] of index){
  const dst=tape.subarray(2*frames(at),2*(frames(at)+frames(span)))
  const x=stereo(span),sea=id.startsWith('sea-'),name=id.replace(/^sea-/,'')
  edit(x,bank==='counter'?Number(id):name,sea)
  const short=bank==='counter'&&Number(id)<8||name.startsWith('pin')
  const early=bank==='impact'||bank==='press'&&name.startsWith('push')||
   bank==='counter'&&[11,12,15,16,17,18,19,20,21].includes(Number(id))
  if(!short)reflect(x)
  const gain=bank==='landing'?.855:bank==='feedback'?.755:short?.858:.968
  for(let i=0;i<dst.length;i++)dst[i]*=gain
  if(fit){
   if(early)rows.push({id:bank+'-'+id,bed:dst.slice(0,length),direct:x.slice(0,length),
    prior:before.slice(2*frames(at),2*frames(at)+length)})
   continue
  }
  if(early)attack(dst,dst,x,profile)
  for(let i=early?length:0;i<dst.length;i++)dst[i]+=x[i]*(short?.86:1)
  if(bank==='counter'&&+id<11)soften(dst)
  print(dst)
  // Keep the direct Supernova bolt on novaTime even after MP3 decoding.
  if(bank==='impact'&&name==='nova')for(let i=0;i<dst.length;i++)
   dst[i]*=1-.065*Math.min(1,Math.max(0,(i/(2*rate)-.006)/.009))
 }
 if(fit)continue
 encode(bank,strike(bank,tape,index,file))
 console.log(bank)
}
if(fit){
 const result=search(rows)
 console.log(result.candidates,result.history[0],result.history.at(-1))
 writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n')
}else{
 foil()
 encode('broadside',struck('broadside','all',decode('sound/stems/broadside.mp3')))
}
