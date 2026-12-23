import sheet0 from '../art/relic00.webp'
import sheet1 from '../art/relic01.webp'
import sheet2 from '../art/relic02.webp'
import sheet3 from '../art/relic03.webp'
import sheet4 from '../art/relic04.webp'
import sheet5 from '../art/relic05.webp'
import sheet6 from '../art/relic06.webp'
import sheet7 from '../art/relic07.webp'
import sheet8 from '../art/relic08.webp'
import sheet9 from '../art/relic09.webp'
import sheet10 from '../art/relic10.webp'
import sheet11 from '../art/relic11.webp'
import sheet12 from '../art/relic12.webp'
import sheet13 from '../art/relic13.webp'
import sheet14 from '../art/relic14.webp'
import sheet15 from '../art/relic15.webp'
import sheet16 from '../art/relic16.webp'
import sheet17 from '../art/relic17.webp'
import sheet18 from '../art/relic18.webp'
import sheet19 from '../art/relic19.webp'
import sheet20 from '../art/relic20.webp'
import sheet21 from '../art/relic21.webp'
import sheet22 from '../art/relic22.webp'
import sheet23 from '../art/relic23.webp'
import sheet24 from '../art/relic24.webp'
import sheet25 from '../art/relic25.webp'
import sheet26 from '../art/relic26.webp'
import sheet27 from '../art/relic27.webp'
import sheet28 from '../art/relic28.webp'
import sheet29 from '../art/relic29.webp'
import sheet30 from '../art/relic30.webp'
import sheet31 from '../art/relic31.webp'
import sheet32 from '../art/relic32.webp'
import sheet33 from '../art/relic33.webp'
import sheet34 from '../art/relic34.webp'
import sheet35 from '../art/relic35.webp'
import sheet36 from '../art/artifact00.webp'
import sheet37 from '../art/artifact01.webp'
import sheet38 from '../art/artifact02.webp'
import sheet39 from '../art/artifact03.webp'
import sheet40 from '../art/artifact04.webp'
import sheet41 from '../art/artifact05.webp'
import sheet42 from '../art/artifact06.webp'
import sheet43 from '../art/artifact07.webp'
import sheet44 from '../art/artifact08.webp'
import sheet45 from '../art/treasure00.webp'
import sheet46 from '../art/treasure01.webp'
import sheet47 from '../art/treasure02.webp'
import sheet48 from '../art/treasure03.webp'
import sheet49 from '../art/treasure04.webp'
import sheet50 from '../art/treasure05.webp'
import sheet51 from '../art/treasure06.webp'
import sheet52 from '../art/treasure07.webp'
import sheet53 from '../art/treasure08.webp'
const urls=[sheet0,sheet1,sheet2,sheet3,sheet4,sheet5,sheet6,sheet7,sheet8,sheet9,sheet10,sheet11,sheet12,sheet13,sheet14,sheet15,sheet16,sheet17,sheet18,sheet19,sheet20,sheet21,sheet22,sheet23,sheet24,sheet25,sheet26,sheet27,sheet28,sheet29,sheet30,sheet31,sheet32,sheet33,sheet34,sheet35,sheet36,sheet37,sheet38,sheet39,sheet40,sheet41,sheet42,sheet43,sheet44,sheet45,sheet46,sheet47,sheet48,sheet49,sheet50,sheet51,sheet52,sheet53]

// Decode a given strip once, even when both the globe and surge need it.
const strips=[]
export function strip(index){
 if(!strips[index]){
  const img=new Image()
  img.src=urls[index];strips[index]=img
 }
 return strips[index]
}
// a canvas decodes on the game's own thread, so strips needed soon are unpacked off it and kept
const kept=new Map(),holders=new Map(),stills=new Map()
const unpack=async(id,...cell)=>createImageBitmap(await (await fetch(urls[id])).blob(),...cell)
export function hold(holder,ids){
 const key=ids.join(),last=holders.get(holder)
 if(last?.key===key)return last.done
 const now={key,ids}
 holders.set(holder,now)
 const wanted=new Set([...holders.values()].flatMap(h=>h.ids))
 for(const id of kept.keys())if(!wanted.has(id))kept.delete(id)
 return now.done=Promise.all(ids.filter(id=>!kept.has(id)).map(async id=>{
  kept.set(id,null)
  const sheet=await unpack(id).catch(()=>strip(id))
  if(kept.has(id))kept.set(id,sheet)
 }))
}
export const picture=id=>kept.get(id)??strip(id)
// the front pose is small enough to keep for every relic, it stands in while a strip is unpacked
export const still=async id=>{stills.set(id,await unpack(id,160,0,160,160))}
export const onShelf=id=>kept.get(id)||!stills.has(id)?{sheet:picture(id)}:{front:stills.get(id)}
export default urls
