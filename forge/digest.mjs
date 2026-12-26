import {createHash} from 'node:crypto'
// One name for all that the modeler tells of a recipe: the figures bit for bit and the packed meshes
export const digest=(figures,packed)=>createHash('sha256').update(new Uint8Array(Float64Array.from(figures).buffer)).update(new Uint8Array(Int16Array.from(packed).buffer)).digest('hex').slice(0,24)
