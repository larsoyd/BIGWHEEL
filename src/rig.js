import {Matrix4,Vector3} from 'three'
import {poses} from './poses.js'
const axes=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)],still=new Matrix4()
// How far a joint has moved, from 0 at its low end to 1 at its high end
function turned(joint,share,out){
 const by=joint.low+(joint.high-joint.low)*share
 if(joint.slides)return out.makeTranslation(axes[joint.axis].clone().multiplyScalar(by))
 const p=new Vector3(...joint.pivot)
 return out.makeTranslation(p).multiply(new Matrix4().makeRotationAxis(axes[joint.axis],by)).multiply(new Matrix4().makeTranslation(p.negate()))
}
// Where the parts of a model stand. A joint carries all that hangs on it
export function stance({meshes,rig},shares,view=still){
 const at=[view.clone()]
 for(const [k,joint] of rig.entries())at.push(at[joint.parent].clone().multiply(turned(joint,shares[k]??0,new Matrix4())))
 return meshes.map(mesh=>at[mesh.joint])
}
// Where a joint stands at a share of the loop. A whole turn goes on and on, all else swings back
export function swing({slides,low,high},at){
 const a=at*Math.PI*2
 if(!slides&&Math.abs(high-low)>Math.PI*2-.001)return at
 return low*high<0?.5+.5*Math.sin(a):.5-.5*Math.cos(a)
}
const signed=n=>n%2?-(n+1)/2:n/2
// How a card holds a model, from the head of its recipe
export function held(words){
 const [tilt,yaw,roll,sway]=words.slice(1,5).map(n=>signed(n)/10)
 return poses({tilt,yaw,roll,sway,lift:words[5]/1000}).map(m=>new Matrix4().fromArray(m))
}
