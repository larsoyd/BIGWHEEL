import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PUSH,curve,follow,shares,shown} from './src/curve.js'
import {ease as spin,push} from './src/motion.js'
import {dice} from './verified/flow/tapes.mjs'
// Fractions without rounding
const gcd=(a,b)=>{while(b)[a,b]=[b,a%b];return a<0n?-a:a}
const frac=(n,d=1n)=>{if(d<0n)[n,d]=[-n,-d];const g=gcd(n,d)||1n;return [n/g,d/g]}
const add=([a,b],[c,d])=>frac(a*d+c*b,b*d),mul=([a,b],[c,d])=>frac(a*c,b*d),neg=([a,b])=>[-a,b],over=([a,b],[c,d])=>frac(a*d,b*c)
export const exact=x=>{let d=1n;while(!Number.isInteger(x)){x*=2;d*=2n}return frac(BigInt(x),d)}
const near=([a,b])=>{const whole=a/b,rest=a%b;return Number(whole)+Number(rest*(1n<<80n)/b)/2**80}
// Reads the proved formulas as they are written and works them out
function formulas(file,known={}){
 const text=readFileSync(new URL('verified/motion/src/'+file,import.meta.url),'utf8'),all={...known}
 for(const [,name,line] of text.matchAll(/^abbrev pub (\w+) : [^\n]+\n([^\n]+)$/gm)){
  const [head,body]=line.split(' = '),[,...names]=head.split(' '),tokens=body.match(/\^ₙ|[\w.]+|[𝟘𝟙#()*+\-/]/gu)
  if(/Real/.test(body))continue
  all[name]=(...values)=>{
   let at=0
   const scope=Object.fromEntries(names.map((n,i)=>[n,values[i]]))
   const atom=()=>{
    const t=tokens[at++]
    if(t==='(' ){const v=sum();assert.equal(tokens[at++],')');return v}
    if(t==='𝟙')return frac(1n)
    if(t==='𝟘')return frac(0n)
    if(t==='#')return frac(BigInt(tokens[at++]))
    if(t==='-')return neg(power())
    if(scope[t])return scope[t]
    assert.ok(all[t],'the formula of '+name+' names '+t)
    return all[t](...Array.from({length:all[t].count},atom))
   }
   const power=()=>{let v=atom();while(tokens[at]==='^ₙ'){at++;let n=+tokens[at++],p=frac(1n);while(n--)p=mul(p,v);v=p}return v}
   const product=()=>{let v=power();while(tokens[at]==='*'||tokens[at]==='/')v=tokens[at++]==='*'?mul(v,power()):over(v,power());return v}
   const sum=()=>{let v=product();while(tokens[at]==='+'||tokens[at]==='-')v=tokens[at++]==='+'?add(v,product()):add(v,neg(product()));return v}
   const v=sum()
   assert.equal(at,tokens.length,'the formula of '+name+' was read to its end')
   return v
  }
  all[name].count=names.length
 }
 return all
}
const proved=formulas('Curve.antt'),timed=formulas('Joins.antt',{at:proved.at,at1:proved.at1,at2:proved.at2}),{ease}=formulas('Easing.antt')
// the cosine is the one of the machine, everything around it is worked out exactly
const cos=Object.assign(x=>exact(Math.cos(near(x))),{count:1}),swung=formulas('Shove.antt',{ease,cos}).turned
assert.deepEqual(near(proved.way(frac(1n,2n))),.5)
let worst=0
const close=(got,want,size,note)=>{const off=Math.abs(got-near(want))/size;worst=Math.max(worst,off);assert.ok(off<1e-13,note+' is off by '+off+' of its size')}
const plain=list=>list.map(n=>n+0)
const names=['way','speed','force']
for(let i=0;i<=400;i++){
 const u=i/400,s=shares(u)
 for(const [k,name] of names.entries())for(const [n,order] of ['','1','2'].entries())close(s[n][k],proved[name+order](exact(u)),60,name+order+' at '+u)
 close(spin(u),ease(exact(u)),1,'the spin at '+u)
 for(const far of [1,2,3,4,9,16])close(push(0,far%16,1,1).turned(u),swung(...[far,Math.min(3,far),u].map(exact)),far,'a shove of '+far+' at '+u)
}
// The code shows what the formulas say, and a new goal changes nothing in its first frame
for(let seed=0;seed<60;seed++){
 const roll=dice(seed+70),real=(size)=>(roll(2**20)-2**19)/2**19*size
 let now=roll(1000)/8,c=curve(real(3000),[real(3000),0,0],1/8+roll(64)/64,now,true)
 for(let k=0;k<12;k++){
  const {goal,first:[p,v,f],span,since}=c,size=Math.abs(goal)+Math.abs(p)+Math.abs(v)*span+Math.abs(f)*span*span+1
  for(let j=0;j<6;j++){
   const t=since+span*roll(1025)/1024,args=[goal,p,v,f,span,since,t].map(exact),[x,x1,x2]=shown(c,t)
   close(x,timed.place(...args),size,'place');close(x1*span,mul(timed.speed(...args),exact(span)),size*8,'speed');close(x2*span*span,mul(timed.force(...args),exact(span*span)),size*60,'force')
  }
  assert.deepEqual(shown(c,since+span),[goal,0,0],'at rest at its goal')
  assert.deepEqual(shown(c,since+span*9),[goal,0,0]);assert.deepEqual(plain(shown(c,since)),plain([p,v,f]))
  now=since+span*(1+roll(9))/8
  const before=shown(c,now)
  c=curve(real(3000),before,1/8+roll(64)/64,now)
  assert.deepEqual(plain(shown(c,now)),plain(before),'a new goal is no break')
 }
}
// A push from rest never turns back and never goes too far
for(const e of [1,-300]){
 const c=curve(0,[e,0,0],1,0,true)
 let last=e
 for(let i=0;i<=1000;i++){const [x]=shown(c,i/1000);assert.ok(x/e<=last/e+1e-15&&x/e>=0,'the push turned back at '+i);last=x}
 assert.equal(PUSH,20)
}
// Following by time is the same at any frame rate
for(const hz of [24,60,180,240]){
 let x=5
 for(let i=0;i<hz;i++)x=follow(x,-2,15,1/hz)
 assert.ok(Math.abs(x-follow(5,-2,15,1))<1e-12,'following differs at '+hz+' Hz')
}
console.log('Moving code agrees with the proved curves to '+worst.toExponential(1)+' of their size.')
