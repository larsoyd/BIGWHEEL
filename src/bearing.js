import {isMoving,move,pose,through} from './flow.js'
// Where the wheel points. Stand tells the angle and the speed that it has by itself. It rolls along
// when it crosses the page, and turns on by the short way when it has to stand somewhere else
export function bearing(wheel,stand){
 const dial={},full=2*Math.PI
 let askew=0,rolls=true
 through(dial,({drift})=>{askew=drift})
 function heading(){
  const [angle,speed]=stand(),[x,v,a]=rolls&&isMoving(wheel)?pose(wheel).x.map(way=>2*way/wheel.offsetWidth):[0,0,0]
  return [angle+x,speed+v,a]
 }
 function face(change,span=.7,free=true){
  const from=heading(),was=pose(dial).drift??[0,0,0]
  rolls=free;change()
  const to=heading(),far=from[0]+was[0]-to[0]
  move(dial,{drift:0},{span,pose:{drift:[far-full*Math.round(far/full),from[1]+was[1]-to[1],from[2]+was[2]-to[2]]}})
 }
 return {
  face,shown:()=>heading()[0]+askew,
  // It is straight before a turn of this length is over, also when it is still crossing the page
  grip:length=>face(()=>{},Math.min(.7,.8*length),false)
 }
}
