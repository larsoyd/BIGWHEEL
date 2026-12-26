// What the lab plays, and the things whose way it follows
import {aboard,cleared,closing,dealtRelic,doomed,relic,rule} from '../staged.mjs'
const deck=[3,8,12,20,30,36,40,55,60,64,70],some=(seed,n)=>deck.slice(0,n).map(k=>dealtRelic(seed,k))
export const tracked=[
 ['wheel','#wheel'],['brand','#brand'],['left','#left'],['right','#right'],['tools','.tools'],['console','#console'],['sheet','#sheet'],['tide','#tide'],
 ['billboard','.billboard'],['art','.medal .art','action'],['kept','#slots .slot .art, #style .art','relic'],['card','.leaf:not(.past) .pocket','.face action'],['seat','#lobby .pocket','.face action'],
 ['slot','#slots .slot'],['picture','.carried'],['plate','.claimed'],['style','#style'],['score','#score'],['award','#award'],['secret','#secret'],['warning','#warning'],
 ['part','.leaf .tile .entry>b, .leaf .dial:not(:empty), .leaf .receipt, .leaf .close, .leaf .action, .leaf .dealer>button'],['words','.leaf .dealer>p']
]
// What flies lies above the pages
export const above=[{name:'picture',over:'sheet'}]
// What only tells where others come from
export const aids=['art']
// What the browser moves goes on while the page is hidden
export const sheets=['plate','slot','kept']
// The picture of a slot has a rim of its own, so it is 1.4 times as wide as what lands there.
// A slot strikes on purpose when its relic comes
const struck=['slot','kept'].map(name=>({name,kind:'size'})),lifted=[{name:'picture',kind:'pop',from:'art'},{name:'kept',kind:'pop',from:'picture',scale:1.4}]
// The line under the cards says something else, in its place
const said=[{name:'words',kind:'size'}]
// the panel lies over the chips that fly into it, and its number grows
const deposit=(after,until)=>[...['left','slot','kept','style','score'].map(name=>({name,kind:'layer',after,until})),{name:'score',kind:'size'}]
const settled=['card','seat'].map(name=>({name,kind:'layer'})),jumps=['teleport','size','speed','stall','reset']
const inside="!document.querySelector('#game').dataset.lobby&&!document.querySelector('#spin').disabled"
const enter=async({click,until,run})=>{await click('[data-door=resume]');await until(inside);await run(1,false)}
const end=doomed(aboard(14,3,some(14,2))),goal=closing(aboard(14,3,some(14,2)))
const packOf=n=>`document.querySelectorAll('.leaf:not(.past) .hand.still .face:enabled').length>=${n}`
export const scenes={
 // from the title to the choice of a style, and with it into the game
 entry:{cuts:[...lifted,{...lifted[1],scale:1},...struck,...settled],async play({run,click,until}){
  await run(.2);await click('[data-door=choose]');await run(1.6)
  await until("document.querySelectorAll('#lobby .hand.still .face:enabled').length===3",9,true)
  await run(.3);await click('#lobby .pocket:nth-child(2) .face');await run(.3)
  await click('.launch');await run(1.6)
 }},
 // out to the title and back again before the panels have come to rest
 hasty:{state:()=>aboard(14,3,some(14,2)),async play(t){
  await enter(t);await t.key('escape');await t.run(.5);await t.click('[data-action=home]');await t.run(.22)
  await t.click('[data-door=resume]');await t.run(.2);await t.key('escape');await t.run(.1);await t.click('[data-action=home]');await t.run(.1)
  await t.click('[data-door=resume]');await t.run(1.4)
 }},
 // a card goes from the pack over its plate to its slot
 take:{cuts:[...lifted,...struck],wanted:['picture','slot','plate'],state:()=>cleared(aboard(14,2,some(14,2))),async play(t){
  await t.click('[data-door=resume]');await t.until(packOf(3));await t.run(.7,false)
  await t.click('.leaf:not(.past) .pocket:nth-child(2) .claim, .leaf:not(.past) .pocket:nth-child(2) .face');await t.run(2.6)
 }},
 // a pack is opened, and nobody hurries it
 reveal:{cuts:[...said,...settled],state:()=>cleared(aboard(14,3,some(14,2))),async play(t){
  await t.click('[data-door=resume]');await t.run(4.6)
 }},
 reroll:{cuts:[...said],state:()=>cleared(aboard(14,3,some(14,2))),async play(t){
  await t.click('[data-door=resume]');await t.until(packOf(3));await t.run(.7,false)
  await t.click('[data-action=reroll]');await t.run(1.6)
 }},
 // two picks from one pack: the first goes to its slot while the others close the gap
 twice:{cuts:[...lifted,...struck,...said,...settled],wanted:['picture','slot'],state:()=>cleared(aboard(63,3,[...some(14,4),relic(4,rule(50,1))])),async play(t){
  await t.click('[data-door=resume]');await t.until(packOf(3));await t.run(.7,false)
  await t.click('.leaf:not(.past) .pocket:nth-child(2) .face');await t.run(1);await t.click('.leaf:not(.past) .pocket:nth-child(1) .face');await t.run(2.4)
 }},
 // the pages of the cabinet over one another, each before the last has settled
 pages:{state:()=>aboard(14,6,some(14,5)),async play(t){
  await enter(t)
  for(const [where,span] of [['#relics',.6],['.tile:nth-child(3)',.12],['.tile:nth-child(5)',.5],['[data-action=gallery]',.15],['[data-action=close]',.1],['#settings',.15],['[data-action=debug]',.6],['[data-action=close]',.5]]){await t.click(where);await t.run(span)}
 }},
 // the last floor of the city is cleared, and the tide goes out once the other shore is painted
 tide:{waits:1,cuts:[...settled,...said,{name:'*',kind:['vanish','pop','teleport','size'],behind:'tide'}],wanted:['tide','sheet'],state:()=>cleared(aboard(103,5,some(103,4))),async play(t){
  await t.click('[data-door=resume]');await t.run(.3);await t.until("document.querySelector('#tide')",3,true);await t.run(7)
 }},
 // the same with less motion, and the setting changed on the way
 calm:{soft:true,cuts:[{name:'*',kind:jumps}],state:()=>cleared(aboard(14,2,some(14,2))),async play(t){
  await t.click('[data-door=resume]');await t.until(packOf(3));await t.run(.5,false)
  await t.click('.leaf:not(.past) .pocket:nth-child(2) .face');await t.run(1.5);await t.key('escape');await t.run(.3);await t.click('[data-action=home]');await t.run(.6)
 }},
 switched:{cuts:[{name:'*',kind:jumps,after:.59,until:1.75}],state:()=>aboard(14,3,some(14,2)),async play(t){
  await enter(t);await t.key('escape');await t.run(.4);await t.click('[data-action=home]');await t.run(.2)
  await t.calm(true);await t.run(.5)
  await t.click('[data-door=resume]');await t.run(.6);await t.calm(false);await t.run(.3)
  await t.key('escape');await t.run(.3);await t.click('[data-action=home]');await t.run(.9)
 }},
 // the window turns while everything is on its way
 resized:{state:()=>aboard(14,3,some(14,2)),async play(t){
  await enter(t);await t.key('escape');await t.run(.4);await t.click('[data-action=home]');await t.run(.2);await t.size(1280,800);await t.run(1)
 }},
 // the last pack before the kraken: ship and fort sink, and it rises where they went down
 boss:{cuts:[...lifted,...struck],state:()=>cleared(aboard(14,10,some(14,4))),async play(t){
  await t.click('[data-door=resume]');await t.until(packOf(3));await t.run(.7,false)
  await t.click('.leaf:not(.past) .pocket:nth-child(2) .face');await t.run(3)
 }},
 // the graphics card drops every scene and gives it back
 lost:{state:()=>aboard(14,8,some(14,2)),async play(t){
  await enter(t);await t.run(.2);await t.evaluate("window.cards=lab.scenes.map(gl=>gl.getExtension('WEBGL_lose_context'));for(const card of cards)card.loseContext()");await t.run(.8)
  await t.evaluate('for(const card of cards)card.restoreContext()');await t.run(1.2)
 }},
 // the last spin falls short, and the page that ends the run opens once it is counted
 end:{waits:1,cuts:[...struck,...settled,...deposit(4,5.6)],wanted:['sheet'],state:()=>end.run,async play(t){
  await enter(t);await t.evaluate('opening.stop('+end.stop+')');await t.key(' ');await t.run(8);await t.click('[data-action=home]');await t.run(.8)
 }},
 // what the wheel does not take yet is told under its key, and then the line says again what to do
 refused:{state:()=>aboard(14,3,some(14,2)),async play(t){
  await enter(t);await t.key('f');await t.run(.7);await t.key('ArrowLeft');await t.run(2.4)
 }},
 // a spin uncovers a hidden bonus, whose plate springs back from its largest size
 bonus:{waits:1,cuts:[...struck,...deposit(3,5),{name:'secret',kind:'size',after:2.5,until:2.7}],wanted:['secret'],state:()=>aboard(14,3,some(14,2)),async play(t){
  await enter(t);await t.evaluate('opening.stop(4,0)');await t.key(' ');await t.run(6.5)
 }},
 // a spin reaches the target, and the medal of the floor comes
 goal:{waits:1,cuts:[...struck,...deposit(2.3,6.7)],wanted:['award'],state:()=>goal.run,async play(t){
  await enter(t);await t.evaluate('opening.stop('+goal.stop+')');await t.key(' ');await t.run(9)
 }},
 // the payout and its sound begin with the frame that meets the landing
 spin:{waits:1,cuts:[...struck,...deposit(3,5)],state:()=>aboard(14,3,some(14,2)),async play(t){
  await enter(t);await t.evaluate('opening.stop(4)');await t.key(' ');await t.run(6)
 }}
}
