// Reads what a built module takes, gives and does, straight from its bytes
const kinds=['func','table','memory','global'],types={0x7f:'i32',0x7e:'i64',0x7d:'f32',0x7c:'f64',0x7b:'v128',0x70:'funcref',0x6f:'externref',0x40:'nothing'}
export function reader(bytes,at=0){
 const next=()=>bytes[at++]
 const number=()=>{let n=0,scale=1,b;do{b=next();n+=(b&127)*scale;scale*=128}while(b&128);return n}
 // whole numbers with a sign, as the bits of a word of this many bits
 const word=bits=>{let n=0n,shift=0n,b;do{b=next();n|=BigInt(b&127)<<shift;shift+=7n}while(b&128);return BigInt.asUintN(bits,b&64?n-(1n<<shift):n)}
 const list=read=>Array.from({length:number()},read),type=()=>types[next()]
 return {next,number,word,list,type,get at(){return at},skip:n=>{const from=at;at+=n;return bytes.subarray(from,at)}}
}
export function open(bytes){
 const r=reader(bytes,8),out={types:[],imports:[],funcs:[],memories:[],exports:[],starts:0,others:[],codes:[],names:[]}
 const text=()=>new TextDecoder().decode(r.skip(r.number())),limits=()=>r.next()?[r.number(),r.number()]:[r.number()]
 while(r.at<bytes.length){
  const id=r.next(),size=r.number(),end=r.at+size
  if(id===1)out.types=r.list(()=>{r.next();return {takes:r.list(r.type),gives:r.list(r.type)}})
  else if(id===2)out.imports=r.list(()=>text()+'.'+text())
  else if(id===3)out.funcs=r.list(()=>out.types[r.number()])
  else if(id===5)out.memories=r.list(limits)
  else if(id===7)out.exports=r.list(()=>({name:text(),kind:kinds[r.next()],index:r.number()}))
  else if(id===8)out.starts++
  else if(id===10)out.codes=r.list(()=>r.skip(r.number()))
  else if(id===0){
   const name=text()
   out.others.push(name)
   // what each function is called, if the build kept that
   while(name==='name'&&r.at<end){
    const what=r.next(),stop=r.number()+r.at
    if(what===1)r.list(()=>{const at=r.number();out.names[at]=text()})
    r.skip(stop-r.at)
   }
  }
  r.skip(end-r.at)
 }
 return out
}
