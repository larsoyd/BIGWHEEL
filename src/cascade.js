import Matter from 'matter-js'
const {Bodies,Body,Engine,Events,Composite}=Matter
const STEP=1000/60
export const capacity=18
// One wheel unit is 100 Matter units. The board is stationary in cabinet space.
export function cascade(glint){
 const engine=Engine.create({gravity:{x:0,y:1,scale:.00104}})
 const rails=[],chips=[],contactX=new Float32Array(8),contactY=new Float32Array(8)
 let pending=0,elapsed=0,acc=0,count=0,steps=0
 const fixed={isStatic:true,friction:.03,restitution:.7,collisionFilter:{category:2,mask:1}}
 for(const side of [-1,1]){
  rails.push(Bodies.rectangle(side*349,0,28,790,fixed),
   Bodies.rectangle(side*183,90,28,460,{...fixed,angle:-side*.07}),
   Bodies.circle(side*282,-106,11,fixed),Bodies.circle(side*228,16,12,fixed),
   Bodies.circle(side*307,108,11,fixed),Bodies.circle(side*246,196,12,fixed))
 }
 Composite.add(engine.world,rails)
 for(let i=0;i<capacity;i++){
  const b=Bodies.circle(0,0,12.5,{restitution:.76,friction:.038,frictionAir:.004,
   collisionFilter:{category:1,mask:3},density:.002})
  b.slot=i;chips.push(b)
 }
 function collisions({pairs}){
  for(let i=0;i<pairs.length&&pending<8;i++){
   const {bodyA:a,bodyB:b,collision:c}=pairs[i],n=c.normal
   if(Math.abs((a.velocity.x-b.velocity.x)*n.x+(a.velocity.y-b.velocity.y)*n.y)<2.6)continue
   if(a.cool>0||b.cool>0)continue
   const hit=c.supports[0]
   if(!hit||Math.abs(hit.y)>327)continue
   contactX[pending]=hit.x*.01;contactY[pending++]=-hit.y*.01
   if(!a.isStatic)a.cool=5
   if(!b.isStatic)b.cool=5
  }
 }
 Events.on(engine,'collisionStart',collisions)
 function clear(){
  if(count){
   for(let i=0;i<count;i++){
    const b=chips[i]
    Composite.remove(engine.world,b)
    Body.setVelocity(b,{x:0,y:0});Body.setAngularVelocity(b,0)
    b.force.x=b.force.y=b.torque=b.cool=b.positionImpulse.x=b.positionImpulse.y=0
    b.constraintImpulse.x=b.constraintImpulse.y=b.constraintImpulse.angle=0
    b.speed=b.angularSpeed=b.motion=b.totalContacts=0
   }
   Engine.clear(engine)
  }
  pending=elapsed=acc=count=0
 }
 function launch(n,seed){
  clear()
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  count=Math.min(n,capacity)
  for(let i=0;i<count;i++){
   const b=chips[i],sign=i%2?1:-1,j=i>>1
   Body.setAngle(b,random()*6)
   Body.setPosition(b,{x:sign*(202+38*(j%3)+random()*4),y:-169-35*Math.floor(j/3)-random()*4})
   Body.setVelocity(b,{x:sign*(1.7+random()*5),y:-3.1+random()*4.7})
   Body.setAngularVelocity(b,sign*(.09+.19*random()))
   b.cool=0
   Composite.add(engine.world,b)
  }
 }
 function tick(seconds){
  if(!count)return
  acc=Math.min(STEP*5,acc+Math.max(0,seconds)*1000)
  while(acc+1e-8>=STEP){
   acc=Math.max(0,acc-STEP);steps++
   for(let i=0;i<count;i++){
    const b=chips[i]
    if(b.cool)b.cool--
    // No step traverses even a single chip radius before collision detection.
    if(b.speed>11.8)Body.setSpeed(b,11.8)
   }
   Engine.update(engine,STEP)
   if(++elapsed>=102){clear();return}
  }
  for(let i=0;i<Math.min(3,pending);i++)glint(contactX[i],contactY[i])
  pending=0
 }
 function dispose(){
  clear();Events.off(engine,'collisionStart',collisions)
  Composite.clear(engine.world,false);Engine.clear(engine)
 }
 return {tick,launch,clear,dispose,engine,chips,get count(){return count},get steps(){return steps},
  get mix(){return acc/STEP},get fade(){return Math.min(1,(102-elapsed-acc/STEP)/12)}}
}
