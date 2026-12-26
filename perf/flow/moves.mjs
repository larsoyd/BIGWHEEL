// Every place in the source that changes the page has a line in moves.txt that says how it is done
const TOUCH=/(?<!\bflow)\.(?:hidden|innerHTML|textContent|className|inert|disabled|visible|visibility)\+?=(?!=)|(?<!\bflow)\.(?:replaceChildren|append|prepend|before|after|appendChild|insertBefore|replaceWith|remove|animate|setProperty|removeProperty|scrollIntoView)\(|\.(?:style|dataset)\.\w+=(?!=)|\.classList\.(?:add|remove|toggle)\(|\b(?:setTimeout|setInterval|requestAnimationFrame)\(/g
export const WAYS=['engine','browser','tuned','knock','covered','words','setup','cut']
// The thing that is changed, read backwards from the change
function owner(line,end){
 let at=end,depth=0
 for(;at>0;at--){
  const c=line[at-1]
  if(')]'.includes(c)){
   let k=at-1,open=0
   do{if(')]'.includes(line[k]))open++;if('(['.includes(line[k]))open--;k--}while(open&&k>=0)
   if(!depth&&/\b(?:if|for|while)$/.test(line.slice(0,k+1)))break
   at=k+2
  }else if(!/[\w$.?]/.test(c))break
 }
 return line.slice(at,end)
}
export function places(text){
 return text.split('\n').filter(line=>!/^\s*\/\/|^import /.test(line)).flatMap(line=>[...line.matchAll(TOUCH)].map(m=>{
  const word=/^'[^'+]{1,24}'/.exec(line.slice(m.index+m[0].length))?.[0]??''
  return owner(line,m.index)+m[0]+word
 }))
}
// Lines that have no change, changes that have no line, and lines that say too little
export function unsettled(source,register){
 const wrong=[],known=new Map
 let file=''
 for(const line of register.split('\n')){
  if(!line.trim())continue
  if(line.startsWith('# ')){file=line.slice(2);continue}
  const [way,rest]=line.split(/\s+(.*)/s),[what,why='']=rest.split(' · '),[,place,times=1]=/^(.*?)(?: x(\d+))?$/.exec(what)
  if(!WAYS.includes(way)||way==='cut'&&why.split(' ').length<4)wrong.push('unclear '+file+' '+line)
  known.set(file+' '+place,+times)
 }
 const seen=new Map
 for(const [name,text] of Object.entries(source))for(const place of places(text))seen.set(name+' '+place,(seen.get(name+' '+place)??0)+1)
 for(const [place,times] of seen)if(known.get(place)!==times)wrong.push('unsettled '+place+' x'+times+' settled='+(known.get(place)??0))
 for(const place of known.keys())if(!seen.has(place))wrong.push('gone '+place)
 return wrong
}
// Things that a style shows on after they are hidden, whose place hangs on their being shown
const PLACE=/^(?:position|inset|top|right|bottom|left|width|height|translate|transform|scale|rotate|margin|padding|font|font-size)$/
export function torn(css){
 const rules=[...css.replace(/[/][*].*?[*][/]/gs,'').matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(([,where,does])=>({where,does}))
 const held=new Set(rules.filter(({does})=>/transition:[^;]*\bdisplay\b/.test(does)).flatMap(({where})=>where.match(/#[\w-]+/g)??[]))
 return rules.flatMap(({where,does})=>[...held].filter(id=>where.includes(id+':not([hidden]')).flatMap(id=>does.split(';').map(line=>line.split(':')[0].trim()).filter(name=>PLACE.test(name)).map(name=>id+' '+name)))
}
