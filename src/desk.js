import {ask} from './engine.js'
import {orders} from './wire.js'
// Who still waits for an answer. A ticket is good for one, and only while nobody has dropped it
export function desk(room=1){
 let book=[0]
 const put=(what,ticket=0)=>{
  const [said,...next]=ask(orders.desk,what,ticket,room,book)
  book=next
  return said
 }
 return {
  // a new ticket, or 0 when there is no room for one
  open:()=>put(0),
  settle:ticket=>put(1,ticket)>0,
  drop:ticket=>put(2,ticket)>0,
  clear(){put(3)},
  holds:ticket=>book.indexOf(ticket,1)>0
 }
}
// One thing at a time that a page waits for. The next one takes its place, a cancel ends it
export function errand(){
 const tickets=desk()
 let clock=0
 function cancel(){clearTimeout(clock);tickets.clear()}
 return {
  cancel,
  // Work can ask whether anybody still waits. Its result is handed over once, or never
  async run({work,done,late,wait=0,fits=()=>true}){
   cancel()
   const own=tickets.open(),wanted=()=>tickets.holds(own)&&fits(),alarm=late?setTimeout(()=>{if(wanted())late()},wait):0
   clock=alarm
   let result
   try{result=await work(wanted)}finally{clearTimeout(alarm)}
   if(wanted()&&tickets.settle(own))done(result)
  }
 }
}
