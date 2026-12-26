// What the compiler for the page gets is the proved source without its contracts, token for token
import assert from 'node:assert/strict'
import {crates,files,flows,histories,labs,measures,plain} from './sources.mjs'

const clauses=['requires','ensures','always','ghost']
const lex=/\/\/[^\n]*|\/\*[^]*?\*\/|\s+|b?"(?:[^"\\]|\\.)*"|b?'(?:[^'\\]|\\.)'|'[a-z]\w*|\w+|[^]/y
// Reads a source in another way than plain does, and checks where each contract stands
function tokens(text,contracts){
 const out=[]
 let owed=false
 for(let at=0;at<text.length;){
  lex.lastIndex=at
  const [token]=lex.exec(text),here=JSON.stringify(text.slice(at,at+60))
  at+=token.length
  if(/^(\s|\/\/|\/\*)/.test(token))continue
  // always is a contract only before the name of what it watches
  if(!clauses.includes(token)||token==='always'&&!/^\s+(?!as\b)\w/.test(text.slice(at))){
   assert(!owed||token==='{'||token===';','a contract without a body: '+here)
   owed=false;out.push(token)
   continue
  }
  assert(contracts,'a contract is left: '+here)
  const ghost=token==='ghost',before=out.at(-1)??';'
  assert(ghost?';{},]'.includes(before):/^[\w>\])]$|^\w+$/.test(before),'a contract inside the code: '+here)
  const open=text.indexOf('{',at)
  assert(/^[\s\w:]*$/.test(text.slice(at,open)),'a contract without a brace: '+here)
  let depth=0
  for(at=open;;at++){
   assert(at<text.length&&text[at]!=='"','a contract that is hard to read: '+here)
   depth+=(text[at]==='{')-(text[at]==='}')
   if(!depth)break
  }
  at++
  if(ghost)at+=/^[;,]?/.exec(text.slice(at))[0].length
  else owed=true
 }
 return out
}
// Marks for the proof checker alone. All that drops its values by itself does so in plain Rust as well
const notes=/#!\[(?:targets\("x86_64-linux"\)|total)\]|#\[(?:total|derive\(Drop\))\]/g
const wanted=text=>tokens(text.replace(notes,''),true)
const audit=(text,made=plain(text))=>assert.deepEqual(tokens(made,false),wanted(text))

// Words that could mean something else to the other compiler or on 32 bits
const foreign=/^(usize::(MAX|BITS)|isize|size_of|cfg|unsafe|extern|static|f32|f64|macro_rules|asm|include|transmute|to_ne_bytes|from_ne_bytes)$/
const macros=new Set(['vec'])
const tally={files:0,tokens:0,contracts:0}
const sources=[...new Map([crates,flows,measures,histories,labs].flat().filter(([,folder])=>folder.endsWith('src')))].flatMap(([,folder])=>files(folder).map(([name,text])=>[folder+'/'+name,text]))
for(const [name,text] of sources){
 audit(text)
 const kept=wanted(text)
 kept.forEach((token,i)=>{
  const path=kept[i+1]===':'&&kept[i+2]===':'?token+'::'+kept[i+3]:token
  assert(!foreign.test(token)&&!foreign.test(path),name+' uses '+path)
  if(kept[i+1]==='!'&&'([{'.includes(kept[i+2])&&/^(?!(?:if|while|match|return|in)$)\w+$/.test(token))assert(macros.has(token),name+' uses '+token+'!')
 })
 tally.files++;tally.tokens+=kept.length;tally.contracts+=text.match(/^\s*(requires|ensures|ghost)\b/gm)?.length??0
}
assert(tally.contracts>600)

// Each way in which stripping could go wrong has to show
const sample=`#![total]
ghost { from native.List use get_or };
#[derive(Drop)]
pub struct Pair {
    pub a: u8,
    ghost small: { a ≤ 3 },
}
/// ensures { nothing }
pub fn f(a: u8) -> u8
    requires { a ≤ 3 }
    ensures same { (i : ℕ) → result ≡ a }
{
    let always = { a };
    let b = if always as u16 > 1 { always } else { a };
    b
}
`
audit(sample)
const spoilt={
 'a line of code goes':t=>plain(t).replace('    let always = { a };\n',''),
 'a contract takes the body along':t=>plain(t).replace(/\{\n    let always[^]*?\n\}/,''),
 'a contract stays':t=>plain(t)+'fn g()\n    ensures { true }\n{}',
 'a contract on what is written stays':t=>plain(t)+'fn g()\n    always io { true }\n{}',
 'a field goes':t=>plain(t).replace('    pub a: u8,\n',''),
 'a number changes':t=>plain(t).replace('u8','u16'),
 'two lines change places':t=>plain(t).replace(/(    let always.*\n)(.*\n)/,'$2$1'),
 'nothing is taken off':t=>t
}
for(const [fault,made] of Object.entries(spoilt)){
 assert.notEqual(made(sample),plain(sample),fault+' changes nothing')
 assert.throws(()=>audit(sample,made(sample)),fault)
}
// And a source that plain reads wrongly has to be refused, not compiled
for(const [fault,text] of [
 ['a contract in the middle of a function',sample.replace('    b\n','    b\n    ensures { true }\n')],
 ['a brace in a contract that closes nothing',sample.replace('a ≤ 3 }\n    ensures','a ≤ "}" }\n    ensures')],
 ['a contract whose brace is on the next line',sample.replace('requires { a','requires\n    { a')],
])assert.throws(()=>audit(text),fault)
console.log('[strip] files='+tally.files+' tokens='+tally.tokens+' contracts='+tally.contracts)
