// Checks every mesh that the game packs, and writes each as an OBJ file if a folder is given
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const out=process.argv[2]
if(out)mkdirSync(out,{recursive:true})
const art=name=>readFileSync(new URL('art/'+name,import.meta.url)),json=name=>JSON.parse(art(name+'.json'))
let meshes=0,triangles=0
function save(name,count,length,position,index){
 if(length%3)throw Error(name+' has '+length+' indices, not whole triangles')
 let text=''
 if(out)for(let i=0;i<count;i++)text+='v '+position(i).join(' ')+'\n'
 for(let i=0;i<length;i+=3){
  const face=[index(i),index(i+1),index(i+2)]
  if(face.some(v=>v>=count))throw Error(name+' triangle '+i/3+' uses vertex '+Math.max(...face)+' of '+count)
  if(out)text+='f '+face.map(v=>v+1).join(' ')+'\n'
 }
 if(out)writeFileSync(out+'/'+name.replace(/[^A-Za-z0-9]+/g,'_')+'.obj',text)
 meshes++;triangles+=length/3
}
// A pack holds each mesh as its vertices, three 16-bit positions first, and then its indices
function pack(file,list,{stride,scale,wide=false,from=0}){
 const data=art(file+'.bin')
 let at=from
 for(const [name,count,length] of list){
  const start=at,faces=at+count*stride,size=wide?4:2
  if(faces+length*size>data.length)throw Error(file+' ends at byte '+data.length+', inside '+name)
  save(file+' '+name,count,length,i=>[0,2,4].map(k=>data.readInt16LE(start+i*stride+k)/scale),
   i=>wide?data.readUInt32LE(faces+i*4):data.readUInt16LE(faces+i*2))
  at=faces+length*size
 }
 if(at!==data.length)throw Error(file+' holds '+data.length+' bytes, its list accounts for '+at)
}
const packed={stride:14,scale:14000}
for(const [file,list] of [['relics','rig'],['artifacts','artifacts'],['treasures','treasures'],['captain','captain'],['newcomers','newcomers']]){
 pack(file,json(list).meshes.map(([i,material,count,length],k)=>[k+' '+i+' '+material,count,length]),packed)
}
pack('anchorage',Object.entries(json('anchorage')).map(([name,[count,length]])=>[name,count,length]),packed)
pack('numbers',json('numbers').map(([name,,count,length],k)=>[k+' '+name,count,length]),{stride:12,scale:14000})
pack('geometry',json('parts').map(([part,material,count,length])=>[part+' '+material,count,length]),{stride:12,scale:8000})
for(const file of ['logo','corsair']){
 const data=art(file+'.bin')
 pack(file,[['badge',data.readUInt32LE(0),data.readUInt32LE(4)]],{...packed,from:8})
}
for(const [file,,,count,length] of json('strip').frames)pack(file,[['strip',count,length]],{stride:10,scale:900,wide:true})
console.log('[meshes] files='+meshes+' triangles='+triangles+(out?' folder='+out:''))
