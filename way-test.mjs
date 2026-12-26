import assert from 'node:assert/strict'
import {box,lane,near,time,turn} from './perf/flow/boxes.mjs'
import {calm,frame,isMoving,move} from './src/flow.js'
import {carrier,rest,withdraw} from './src/carry.js'
import {fill} from './src/slots.js'
import {entrance} from './src/entrance.js'
import {caption} from './src/glide.js'
// The way of a picture from its card to its slot, and of the pieces of the foyer and the cabinet
const pages=[]
Object.assign(globalThis,{innerWidth:1000,innerHeight:600,addEventListener:(name,run)=>globalThis['on'+name]=run,document:{createElement:()=>{const node=box({w:80});Object.defineProperty(node,'innerHTML',{set:html=>{node.append(...pages[html]?.()??[])}});return node}}})
frame(time.ms)
const middle=node=>{const {left,top,width,height}=node.getBoundingClientRect();return [left+width/2,top+height/2]}
const each=(span,run)=>{for(let k=0;k<span*60;k++){turn(1/60);run()}}

{// one picture all the way, that starts where the card showed it and lands with the size of the slot
 const layer=box(),art=box({x:300,y:200,w:80}),panel=box(),target=box({x:-200,y:50,w:40}),lifted=[],landed=[]
 panel.append(target);move(panel,{x:0,y:0},{from:{x:-400,y:90},span:.5});turn(.1)
 const {x,y,wide}=rest(target);near(x,-200);near(y,50);near(wide,40)
 const flight=carrier(layer,node=>lifted.push(node)).take(art),{node}=flight
 assert.deepEqual(lifted,[art]);assert(node.children[0]===art&&layer.children[0]===node)
 assert.deepEqual([node.style.left,node.style.top,node.style.kept.get('--wide')],['300px','200px','80px'])
 node.x=300;node.y=200;node.w=80
 flight.to(()=>rest(target),{scale:.5,span:.4,done:()=>landed.push(1)})
 near(middle(node)[0],300);near(middle(node)[1],200)
 // it bends, so it is further along down than across
 let bent=0,last=middle(node),fast=0;each(.45,()=>{const at=middle(node);bent=Math.max(bent,(200-at[1])/150-(300-at[0])/500);fast=Math.max(fast,Math.hypot(at[0]-last[0],at[1]-last[1]));last=at})
 assert(bent>.05,'a straight way');assert(fast<60,'a jump of '+fast)
 near(middle(node)[0],-200);near(middle(node)[1],50);near(node.getBoundingClientRect().width,20,.1);assert.deepEqual(landed,[1])
 flight.land();assert(!node.gone);onresize();near(middle(node)[0],-200);turn(.2);assert(node.gone&&!layer.children.length)
}
{// another size of the window leads it to the new place without a jump, and one that hangs stays
 const layer=box(),art=box({w:50}),target={x:400,y:0,wide:50},carry=carrier(layer),flight=carry.take(art),still=carry.take(box())
 flight.node.w=50;flight.to(()=>target,{span:.4});turn(.2)
 const before=middle(flight.node)[0];target.x=600;onresize();near(middle(flight.node)[0],before)
 turn(1/60);assert(middle(flight.node)[0]-before<40);turn(.5);near(middle(flight.node)[0],600);assert(!isMoving(still.node));assert.equal(carry.busy,2);flight.land();assert.equal(carry.busy,1)
}

// The stage with its panels, and pages whose parts come and go by their edges
const part=(names,more)=>box({x:500,y:300,names,...more})
const page=(names,...parts)=>{const node=box({names});node.append(...parts);return node}
pages.home=()=>[part('trim'),page('front',part('billboard'),part('marqueeFoot'))]
pages.choose=()=>[part('trim'),page('table',part('edition'),part('launch'))]
const named={'#left':part(''),'#right':part(''),'.tools':part(''),'#console':part(''),'.rays':part('')},brand=part(''),wheel=part(''),foyer=box()
const game={dataset:{},querySelector:name=>named[name]}
document.getElementById=id=>({game,lobby:foyer,brand})[id]
wheel.style.transform=''
Object.defineProperty(wheel,'x',{get:()=>({home:300,choose:900})[game.dataset.lobby]??0})
let carried=[0,0]
const stage=entrance(wheel,(x,y)=>{carried=[x,y]}),sides=['#left','#right','.tools','#console'].map(name=>named[name])
for(const side of sides)side.classList.add('away')
const live=()=>foyer.children.filter(node=>!node.inert),out=node=>{const b=node.getBoundingClientRect();return b.right<=0||b.left>=1000||b.bottom<=0||b.top>=600}
{
 stage.go('home','home')();assert.equal(stage.at,'home');assert.equal(game.dataset.lobby,'home');assert(!foyer.hidden)
 const [trim,front]=foyer.children;assert(front.children.every(out),'a piece begins in sight');turn(1);assert(front.children.every(node=>!out(node)&&!node.style.kept.size))
 // the frame stays, the old page leaves by its edges and is gone then, the new one is there at once
 stage.go('choose','choose')();for(const side of sides)assert(!isMoving(side),'a panel that is away moves')
 near(carried[0],-600);assert.match(wheel.style.transform,/translate\(-50%/);assert(stage.rolling)
 assert(foyer.children.includes(trim)&&live().length===2&&front.inert&&!front.gone)
 let shown=true;each(.3,()=>{if(front.gone)shown=false});assert(shown||front.gone);turn(1);assert(front.gone&&live().length===2&&foyer.children.length===2)
 // into the cabinet: the panels come from outside, and the foyer hides once it is empty
 stage.go('')();assert(!('lobby' in game.dataset)&&stage.at==='');for(const side of sides){assert(!side.classList.contains('away'));assert(out(side))}
 assert(!foyer.hidden);turn(1.2);assert(foyer.hidden);for(const side of sides)assert(!out(side)&&!side.style.kept.size)
 assert.deepEqual([carried,wheel.style.transform,stage.rolling],[[0,0],'',false])
 stage.go('')();assert(foyer.hidden,'an empty foyer opens')
}
{// there and back before anything has come to rest: every piece goes on from where it is
 stage.go('home','home')();turn(.12)
 const was=sides.map(middle);assert(was.some(([x])=>x!==500),'nothing had moved yet')
 stage.go('')();sides.forEach((side,i)=>{near(middle(side)[0],was[i][0]);near(middle(side)[1],was[i][1])})
 turn(1.5);assert(foyer.hidden&&!foyer.children.length);for(const side of sides)assert(!side.classList.contains('away')&&!side.style.kept.size,'a panel that stays away')
 // turned round on its way in, a panel leaves all the way
 stage.go('home','home')();turn(1.2);stage.go('')();turn(.2);stage.go('home','home')()
 const ends=sides.map(()=>null);each(1,()=>sides.forEach((side,i)=>{if(!side.classList.contains('away'))ends[i]=middle(side)}))
 ends.forEach(([x,y],i)=>assert(x<-20||x>1020||y<-10||y>610,'a panel vanishes at '+x+' '+y+' '+i));for(const side of sides)assert(!side.style.kept.size&&side.classList.contains('away'))
 stage.go('')();turn(1.2)
 // a page of the title that is still leaving turns round, and comes back from where it was
 stage.go('home','home')();turn(1.2);const [,front]=foyer.children;stage.go('')();turn(.15);const mid=front.children.map(middle)
 stage.go('home','home')();assert(!front.inert&&foyer.children.filter(node=>node.matches('.front')).length===1);front.children.forEach((node,i)=>near(middle(node)[0],mid[i][0]))
 turn(1.2);assert(!front.gone&&front.children.every(node=>!node.style.kept.size)&&!foyer.hidden);stage.go('')();turn(.38);assert(!front.gone)
 // what has gone already comes anew, and doesn't take over from another page
 stage.go('home','home')();assert.deepEqual(foyer.children.map(node=>node.className),['trim','front']);assert.equal(foyer.children[1],front);turn(1.2);stage.go('')();turn(1.2);assert(foyer.hidden&&front.gone)
}
{// a page that comes as one piece keeps the order of what is on it
 pages.sign=()=>[page('billboard',part('launch'),part('nav'))]
 stage.go('sign','sign')();const [sign]=foyer.children;assert(isMoving(sign));turn(.1);for(const node of sign.children)assert(!isMoving(node),'a part leaves its page');turn(1.2)
 stage.go('')();assert(isMoving(sign)&&!sign.children.some(isMoving));turn(1.2);assert(sign.gone)
}
{// without motion the pieces are in place at once and only fade
 calm(true);stage.go('home','home')();const [,front]=foyer.children
 for(const node of front.children)assert(!out(node)&&+node.style.kept.get('opacity')<1)
 turn(.2);assert(front.children.every(node=>!node.style.kept.size));for(const side of sides)assert(side.classList.contains('away'));calm(false)
}
// A line that says something else is centred with its keys again, which go there without a jump
{
 const row=box(),line=box({x:0,w:60}),keys=[box({x:90,w:80}),box({x:190,w:80})];row.append(line,...keys)
 let said='Opening';Object.defineProperty(line,'textContent',{get:()=>said,set(text){said=text;line.w=140;line.x=-20;keys[0].x=130;keys[1].x=230}})
 const at=()=>keys.map(own=>own.x+own.at[0])
 caption(line,'Pick one to keep');near(lane(line,'scale',1),1,1e-9,'the letters are stretched');assert.equal(said,'Pick one to keep');at().forEach((x,i)=>near(x,[90,190][i]));turn(.1);assert(at().every((x,i)=>x>[91,191][i]&&x<[129,229][i]));turn(.3)
 assert.deepEqual(at(),[130,230]);assert([line,...keys].every(own=>own.style.kept.size===0))
}
// The card that was taken steps back where it stood, under the ones that close the gap
{
 const table=box(),card=box({w:80});Object.defineProperty(card,'x',{get:()=>100+(parseFloat(card.style.left)||0)});Object.defineProperty(card,'y',{get:()=>70+(parseFloat(card.style.top)||0)})
 const was={at:[340,250],wide:80,high:40};withdraw(card,was,table);assert.equal(card.parentElement,table);assert(card.inert&&card.style.zIndex<0);middle(card).forEach((v,i)=>near(v,was.at[i]));assert.deepEqual([card.style.width,card.style.height],['80px','40px'])
 near(lane(card,'opacity',1),1);turn(.1);assert(lane(card,'opacity')<.9&&lane(card,'scale')<1);middle(card).forEach((v,i)=>near(v,was.at[i]));turn(.3);assert(card.gone)
}
// Every relic has one slot that stays its own, and the empty ones fill the first row
{
 const row=box(),dressed=[],columns=[];row.style.setProperty=(name,v)=>columns.push(v)
 row.insertBefore=(node,next)=>{node.remove();node.parentElement=row;row.children.splice(next?row.children.indexOf(next):row.children.length,0,node)}
 globalThis.document.createElement=()=>box({w:20})
 const put=relics=>{fill(row,relics,(node,id)=>{node.dataset.relic=id;dressed.push(id)});return row.children.map(node=>node.dataset.relic??'').join()}
 assert.equal(put([]),',,,,');assert(!row.children.some(isMoving),'an empty row makes a show');const five=[...row.children];assert.equal(put(['a','b']),'a,b,,,');assert.deepEqual(row.children,five,'the same five slots')
 assert.equal(put(['a','b','c']),'a,b,c,,');assert.deepEqual(row.children,five);assert.deepEqual(dressed,['a','b','c'],'each is dressed once')
 assert.equal(put(['b','c']),'b,c,,,');assert.deepEqual(row.children.slice(0,2),five.slice(1,3),'a relic keeps its slot')
 assert.equal(put(['b','c','d','e','f','g']),'b,c,d,e,f,g');assert.equal(columns.at(-1),3);const [last]=row.children.slice(-1);near(lane(last,'opacity'),0);turn(.5);assert.equal(put([]),',,,,')
}
console.log('[way] ok')
