import {crc32,deflateSync} from 'node:zlib'
// Writes a picture of red, green, blue and alpha as a file that any viewer opens
export function png(wide,high,dots){
 const chunk=(name,data)=>{
  const body=Buffer.concat([Buffer.from(name,'latin1'),data]),out=Buffer.alloc(body.length+8)
  out.writeUInt32BE(data.length);body.copy(out,4);out.writeUInt32BE(crc32(body),body.length+4)
  return out
 }
 const head=Buffer.alloc(13)
 head.writeUInt32BE(wide);head.writeUInt32BE(high,4);head.set([8,6,0,0,0],8)
 const rows=Buffer.alloc(high*(4*wide+1))
 for(let y=0;y<high;y++)rows.set(dots.subarray(4*wide*y,4*wide*(y+1)),y*(4*wide+1)+1)
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))])
}
