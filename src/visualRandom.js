// Only the bundle's library imports use this binding. Three r187 allocates
// four Math.random values per UUID, including during target creation.
// Keep extra synchronous allocations on a private stream. Nothing writes to
// Math.random, or changes the legacy UI, audio, spin or draft generators.
let depth=0,seed=0xe54f37c9
export function cosmeticRandom(){
 if(!depth)return Math.random()
 return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
}
export function isolated(fn){
 depth++
 try{return fn()}finally{depth--}
}
