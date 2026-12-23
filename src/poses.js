import {Euler,Matrix4,Quaternion,Vector3} from 'three'
// The 48 poses of a model part, worked out from a few numbers instead of stored
const rad=Math.PI/180,frames=48
const turned=([x,y,z])=>new Quaternion().setFromEuler(new Euler(x*rad,y*rad,z*rad))
export function poses({tilt=12,yaw=0,roll=0,sway=21,turn=0,lift=.05}={},part){
 return Array.from({length:frames},(_,f)=>{
  const a=f/frames*Math.PI*2,s=Math.sin(a),c=Math.cos(a)
  const view=turned([tilt+4*c,0,0]).multiply(turned([0,yaw+sway*s+turn*f/frames,0])).multiply(turned([0,0,roll+3*c]))
  const pose=new Matrix4().compose(new Vector3(0,lift*s,0),view,new Vector3(1,1,1))
  if(part){
   const {pivot=[0,0,0],swing=[0,0,0],spin=[0,0,0],slide=[0,0,0],pulse=0,beat=1,phase=0}=part
   const wave=Math.sin(a*beat+phase),share=f/frames
   pose.multiply(new Matrix4().compose(new Vector3(...pivot.map((v,i)=>v+slide[i]*wave)),
    turned(swing.map((v,i)=>v*wave+spin[i]*share)),new Vector3(1,1,1).multiplyScalar(1+pulse*wave)))
  }
  return pose.toArray()
 })
}
