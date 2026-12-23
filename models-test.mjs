// The packed models match the cards, stay inside their picture and end each loop where it began
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Euler,Matrix4,Quaternion,Vector3} from 'three'
import {models,newcomers} from './src/casts.js'
import {poses} from './src/poses.js'
const json=name=>JSON.parse(readFileSync(new URL('art/'+name+'.json',import.meta.url)))
const pack=json('newcomers'),data=readFileSync(new URL('art/newcomers.bin',import.meta.url))
const known=new Set(['rig','artifacts','treasures','newcomers'].flatMap(name=>json(name).names))
assert.deepEqual(pack.names,newcomers,'the pack holds the models in card order')
assert.deepEqual(models.filter(name=>!known.has(name)),[],'every card has a model')
assert.equal(new Set(models).size,models.length,'no two cards share a model')

const parts=pack.names.map(()=>[])
let at=0
for(const [id,name,count,length,motion] of pack.meshes){
 const row=k=>data.readInt16LE(at+k*2),points=Array.from({length:count},(_,i)=>new Vector3(row(i*7),row(i*7+1),row(i*7+2)).divideScalar(14000))
 parts[id].push({name,points,tint:Array.from({length:count},(_,i)=>row(i*7+6)),motion})
 at+=count*14+length*2
}
assert.equal(at,data.length)
const seen={frames:0,vertices:0}
for(const [id,name] of pack.names.entries()){
 const look=pack.looks[id]
 let wide=0,high=0
 for(const {points,motion} of parts[id]){
  const list=poses(look,motion)
  assert.equal(list.length,48)
  for(const [f,pose] of list.entries()){
   const m=new Matrix4().fromArray(pose)
   for(const p of points){
    const q=p.clone().applyMatrix4(m)
    wide=Math.max(wide,Math.abs(q.x));high=Math.max(high,Math.abs(q.y))
    assert(Math.max(Math.abs(q.x),Math.abs(q.y))<=1.02&&Math.abs(q.z)<2.6,name+' leaves its picture in pose '+f+' at '+q.toArray().map(v=>v.toFixed(3)))
   }
   seen.frames++
  }
  seen.vertices+=points.length
 }
 assert(Math.max(wide,high)>.9,name+' is only '+Math.max(wide,high).toFixed(2)+' of its picture')
 // a full turn is the only one that ends a loop unseen, unless the shape repeats
 for(const {name:part,points,tint,motion} of parts[id])for(const [what,angles] of [['turn',[0,look.turn??0,0]],['spin',motion.spin??[0,0,0]]]){
  if(angles.every(v=>v%360===0))continue
  const spin=new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromEuler(new Euler(...angles.map(v=>v*Math.PI/180))))
  const far=points.map((p,i)=>{
   const q=p.clone().applyMatrix4(spin)
   return Math.min(...points.map((o,k)=>tint[k]===tint[i]?q.distanceTo(o):9))
  })
  const worst=Math.max(...far)
  assert(worst<.07,name+' '+part+' jumps by '+worst.toFixed(2)+' when its '+what+' of '+angles+' starts over')
 }
}
console.log('[models] models='+pack.names.length+' poses='+seen.frames+' vertices='+seen.vertices+' bytes='+data.length)
