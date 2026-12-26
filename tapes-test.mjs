// Runs of ruleset 3 play out as they did in the release that dealt them, word for word
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as g from './src/run.js'
import * as d from './src/dealt.js'
import {SEEDS,tape} from './tapes.mjs'
const runs=JSON.parse(readFileSync(new URL('fixtures/dealt3-runs.json',import.meta.url)))
assert.deepEqual(runs.map(r=>r.seed),SEEDS)
const part=runs.filter((_,i)=>i%2===+(process.argv[2]??0))
for(const run of part)assert.deepEqual(tape(g,d,run.seed),run)
console.log('[tapes] runs='+part.length+' won='+part.filter(r=>r.phase==='won').length)
