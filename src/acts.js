import {heard,taken} from './flow.js'
// What a player can do has one number each, whichever key, button or finger asks for it.
// The proved rules say what a key means and which acts are taken where the player is
const KEYS={' ':10,enter:11,escape:12,arrowleft:13,arrowright:14,a:13,d:14,f:15,i:16,s:17,m:18,r:19,v:22}
const SHIFTED={13:20,14:21},NUDGES={'-2':19,'-1':2,1:3,2:20}
const NAMES={spin:1,cash:7,skip:8,back:10,close:11,settings:12,relics:13,style:14,sound:15,debug:16,reroll:17,revive:18,valve:21}
const FLAGS=['free','ready','left','right','hearts','diamonds','spades','safe','open','rolls','lives','farLeft','farRight','vents']
export const CARDS=30
export const sight=({place,cards=0,picked=0,...own})=>[place,FLAGS.reduce((sum,name,k)=>sum+(own[name]?2**k:0),0),cards,picked]
export function keyOf({key,shiftKey}){
 const name=key.toLowerCase(),n=/^[1-9]$/.test(name)?+name:KEYS[name]??0
 return shiftKey&&SHIFTED[n]||n
}
// The act of a button, 0 for one that only turns a page. Hand are the cards that can be chosen
export function actOf(button,hand=[]){
 const {id,dataset:{id:suit,nudge,door,action}}=button,card=action?hand.findIndex(node=>node.dataset.action===action):-1
 if(card>=0)return CARDS+1+card
 if(suit)return 4+ +suit
 if(nudge)return NUDGES[nudge]
 return button.classList.contains('launch')?9:NAMES[door??action??id]??0
}
// A finger that just misses a small key still means it: each key counts for at least this many pixels
const FINGER=44
export function nearest(keys,x,y){
 let best,least=Infinity
 for(const key of keys){
  const r=key.getBoundingClientRect(),out=[[x-r.x,r.width],[y-r.y,r.height]].map(([at,size])=>[Math.max(0,-at,at-size),Math.max(0,(FINGER-size)/2)])
  const by=Math.hypot(out[0][0],out[1][0])
  if(out.every(([away,room])=>away<=room)&&by<least){best=key;least=by}
 }
 return best
}
export const actFor=(seen,event)=>heard(seen,keyOf(event))
export {taken}
