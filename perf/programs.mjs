import {cp,mkdir,readdir,rename,rm,stat} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import path from 'node:path'
const folders={chromium:['GPUPersistentCache','Default/GPUCache','Default/DawnGraphiteCache'],electron:['GPUPersistentCache','GPUCache','DawnGraphiteCache']}
const size=async dir=>{
 let sum=0
 for(const f of await readdir(dir,{recursive:true,withFileTypes:true}).catch(()=>[]))if(f.isFile())sum+=(await stat(path.join(f.parentPath,f.name)).catch(()=>({size:0}))).size
 return sum
}
// A new profile has no finished shader programs and stalls where a player's has them
export function programs(store,engine,profile){
 const names=folders[engine],total=async()=>(await Promise.all(names.map(n=>size(path.join(profile,n))))).reduce((a,b)=>a+b)
 let lent=0
 return {
  async lend(){
   if(!store)return 'none'
   for(const name of names){
    const to=path.join(profile,name)
    await cp(path.join(store,engine,name),to,{recursive:true}).catch(()=>rm(to,{recursive:true,force:true}))
   }
   lent=await total()
   return lent?'kept':'none'
  },
  // Says how many bytes this run added, a second run is the one to time if they are many
  async keep(){
   const made=Math.max(0,await total()-lent)
   if(store)for(const name of names){
    const to=path.join(store,engine,name),next=path.join(store,randomUUID())
    if(!await cp(path.join(profile,name),next,{recursive:true}).then(()=>true,()=>false))continue
    await mkdir(path.dirname(to),{recursive:true})
    await rm(to,{recursive:true,force:true,maxRetries:3})
    await rename(next,to).catch(()=>rm(next,{recursive:true,force:true}))
   }
   return made
  }
 }
}
