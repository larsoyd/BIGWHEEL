// A picture that a style variable holds as data is copied into every element that uses it,
// which made each new page slow to style. Under a short address it is read and decoded once
const kept=[]
function address(url){
 const [head,data]=url.split(';base64,')
 if(!data)return url
 return URL.createObjectURL(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:head.slice(5)}))
}
const picked=value=>value.match(/^\s*url\(["']?([^"')]+)["']?\)\s*$/)?.[1]
export async function shorten(root=document.documentElement,sheets=document.styleSheets){
 const own=[...sheets].flatMap(sheet=>[...sheet.cssRules]).filter(rule=>rule.selectorText===':root')
 const found=own.flatMap(({style})=>[...style].filter(name=>name.startsWith('--')).map(name=>[name,picked(style.getPropertyValue(name))])).filter(([,url])=>url)
 const ready=await Promise.all(found.map(async([name,url])=>{
  const picture=new Image()
  picture.src=address(url)
  await picture.decode()
  return [name,url,picture]
 }))
 for(const [name,url,picture] of ready){
  kept.push(picture)
  if(url.startsWith('data:'))root.style.setProperty(name,'url("'+picture.src+'")')
 }
 return ready.length
}
