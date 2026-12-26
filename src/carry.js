import * as flow from './flow.js'
// The picture of a card that is taken. One canvas goes all the way from the card to its slot
const LAND=.12
// Where a thing will be once the panels around it stand still
export function rest(node){
 const {at,wide}=flow.spot(node),place={x:at[0],y:at[1],wide}
 for(let box=node;box;box=box.parentElement)if(flow.isMoving(box)){
  const {x=[0],y=[0]}=flow.pose(box)
  place.x-=x[0];place.y-=y[0]
 }
 return place
}
// The card that was taken steps back where it stood, under those that close the gap
export function withdraw(card,{at,wide,high},table){
 Object.assign(card.style,{position:'absolute',left:'0px',top:'0px',width:wide+'px',height:high+'px',zIndex:-1})
 table.append(card)
 const [x,y]=flow.spot(card).at
 card.style.left=at[0]-x+'px';card.style.top=at[1]-y+'px'
 flow.leave(card,{seen:0,size:.93},{span:.24})
}
export function carrier(layer,lift=()=>{}){
 const flights=new Set
 function take(art){
  const [x,y]=flow.spot(art).at,from={x,y,wide:art.getBoundingClientRect().width},node=document.createElement('span'),flight={node,goal:null}
  node.className='carried';node.style.setProperty('--wide',from.wide+'px')
  node.style.left=from.x+'px';node.style.top=from.y+'px'
  lift(art);node.append(art);layer.append(node);flights.add(flight)
  // A way that bends: the picture rises or falls sooner than it crosses over
  function fly(){
   const {target,scale,turn,span,done}=flight.goal,{x,y,wide}=target()
   flow.move(node,{y:y-from.y},{span:span*.8,slow:true})
   flow.move(node,{x:x-from.x,size:wide*scale/from.wide,turn},{span,slow:true,done})
  }
  flight.to=(target,{scale=1,turn=0,span=.4,done}={})=>{flight.goal={target,scale,turn,span,done};fly()}
  flight.again=()=>{if(flight.goal&&flow.isMoving(node))fly()}
  // What it arrived at shows the same picture by now, so this one only has to go
  flight.land=()=>{flights.delete(flight);flow.leave(node,{seen:0},{span:LAND})}
  return flight
 }
 globalThis.addEventListener?.('resize',()=>{for(const flight of flights)flight.again()})
 return {take,get busy(){return flights.size}}
}
