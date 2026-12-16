import {createCanvas,loadImage} from '@napi-rs/canvas'
import {writeFile,mkdir} from 'node:fs/promises'
import path from 'node:path'

// Render the same four cabinet layers used by the game into platform icons.
export async function makeIcons(directory,custom) {
  const sources = custom ? [custom] : ['cabinet','rotor','hub','flipper'].map(name =>
    path.resolve(import.meta.dirname,'../art',name+'.webp'))
  const layers = await Promise.all(sources.map(source => loadImage(source)))
  const render = size => {
    const canvas = createCanvas(size,size)
    const ctx = canvas.getContext('2d')
    for (const layer of layers) ctx.drawImage(layer,0,0,size,size)
    return canvas.toBuffer('image/png')
  }
  await mkdir(directory,{recursive:true})
  const base = path.join(directory,'icon')
  await writeFile(base+'.png',render(256))
  const sizes = [16,32,48,64,128,256]
  const header = Buffer.alloc(6+16*sizes.length)
  header.writeUInt16LE(1,2)
  header.writeUInt16LE(sizes.length,4)
  let offset = header.length
  const frames = sizes.map((size,i) => {
    const image = render(size), start = 6+16*i
    header[start] = header[start+1] = size%256
    header.writeUInt16LE(1,start+4)
    header.writeUInt16LE(32,start+6)
    header.writeUInt32LE(image.length,start+8)
    header.writeUInt32LE(offset,start+12)
    offset += image.length
    return image
  })
  await writeFile(base+'.ico',Buffer.concat([header,...frames]))
  function chunk(name,data) {
    const head = Buffer.alloc(8)
    head.write(name)
    head.writeUInt32BE(data.length+8,4)
    return Buffer.concat([head,data])
  }
  const icns = ['icp4','icp5','icp6','ic07','ic08','ic09','ic10'].map((name,i) =>
    chunk(name,render(16*2**i)))
  await writeFile(base+'.icns',chunk('icns',Buffer.concat(icns)))
  return base
}
