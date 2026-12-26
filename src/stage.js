import {inlay,repainted,seaDial} from './seaDial.js'
import {beacon,halo,tokens} from './tokens.js'
import {helm,kraken,ornament,ornamentTime} from './prizes.js'
import {strip} from './sheets.js'
import {treasureBase} from './chain.js'
import {bakedDanger,engrave} from './skull.js'
import * as T from 'three'
import layout from '../art/parts.json'
import bytes from '../art/geometry.bin'
import paint from '../art/blank.webp'
import {attachNumbers} from './numbers.js'
import {isolated} from './visualRandom.js'
import {relay} from './dial.js'
import {leave,move,now} from './flow.js'
import {pace,step} from './motion.js'
import frame from '../art/cabinet.webp'
import center from '../art/hub.webp'
import tab from '../art/flipper.webp'
import rotor from '../art/rotor.webp'
const vertexShader=`
varying vec3 N,P;
varying vec2 coord;
void main(){
 N=normalMatrix*normal;
 coord=position.xy/5.694+0.5;
 vec4 v=modelViewMatrix*vec4(position,1.);
 P=v.xyz+vec3(0.,0.,14.);
 gl_Position=projectionMatrix*v;
}`
const fragmentShader=`
varying vec3 N,P;
varying vec2 coord;
uniform float time,speed,flash,win;
uniform sampler2D dialMap,dialWas;
uniform float fresh;
uniform int kind;
uniform bool sea;
float shine(float x,float b,float w){return exp(-pow(abs((x-b)/w),2.));}
void main(){
 // These materials never consume the metal specular lobes or gold palette.
 // The branch is uniform for each draw, including the full rotating dial.
 if(kind==8){gl_FragColor=sea?vec4(.04,.85,.82,1.):vec4(1.,.037,.43,1.);return;}
 if(kind==6){
 float a=atan(P.x,P.y+0.076);
 vec3 c=mix(texture2D(dialWas,coord).rgb,texture2D(dialMap,coord).rgb,fresh);
 float l=length(P.xy);
 float shadow=smoothstep(.88,1.14,l)*(1.-smoothstep(2.7,2.84,l));
 c*=.69+.31*shadow;
 c*=1.-.38*smoothstep(2.39,2.73,P.y)*(1.-smoothstep(.025,.27,abs(P.x-.055)));
 c+=vec3(.11,.065,.09)*speed*(.5+.5*cos(a*8.+time*9.));
 c+=.16*shine(P.x+.52*P.y-5.*sin(time*.61),0.,.42)*(.45+speed);
 c+=vec3(.53,.43,.22)*(1.-smoothstep(.14,.199,abs(a)))*flash;
 gl_FragColor=vec4(c,1.);return;
 }
 vec3 n=normalize(N);
 vec3 eye=normalize(vec3(-P.xy,14.-P.z));
 if(dot(eye,n)<0.)n=-n;
 if(kind==3){
 float a=atan(P.x,P.y+0.076);
 float cycle=.5+.5*cos(a*8.+time*(3.+speed*6.));
 float u=clamp(.24+cycle*.9+win,.0,1.);
 vec3 c=mix(vec3(1.,.55,.114),vec3(1.,1.,.87),u)+max(0.,n.z)*.18;
 gl_FragColor=vec4(c,1.);return;
 }
 vec3 r=reflect(-eye,n);

 float sweep=sin(3.*P.x+P.y*1.9+time*1.3);
 float v=0.56*r.y-0.18*r.x+0.41*r.z+0.1*sin(1.9*P.x+0.6*time);
 float d=0.44+0.4*dot(n,normalize(vec3(-.6,.78,.55)));
 float bands=.3*shine(v,-.55,.18)+.45*shine(v,.17,.091)+.28*shine(v,.58,.13)+.18*shine(v,-.01,.026);
 float spec=pow(max(0.,dot(r,normalize(vec3(-.6,.62,.48)))),17.)+.68*pow(max(0.,dot(r,normalize(vec3(.86,-.12,.5)))),16.);
 float z=clamp(d*.78+bands+spec+.05*sweep,0.,1.4);
 vec3 gold=mix(vec3(.36,.055,.009),vec3(1.,.51,.028),smoothstep(.1,.54,z));
 gold=mix(gold,vec3(1.,.896,.31),smoothstep(.5,.79,z));
 gold=mix(gold,vec3(1.,.994,.855),smoothstep(.74,.98,z));
 vec3 c=gold;
 if(kind==1)c=gold*vec3(.75,.35,.19)+.1*spec;
 if(kind==2)c=vec3(.17,.015,.19)+vec3(.43,.025,.22)*z+.17*spec;
 if(kind==4)c=vec3(.27,.025,.5)+vec3(.46,.13,.62)*(.12+abs(P.y)*.65+spec)+bands*.32;
 if(kind==5)c=mix(vec3(.66,.002,.055),vec3(1.,.103,.19),z)+vec3(.85,.58,.55)*spec+vec3(.49,.08,.08)*bands;
 if(kind==7)c=vec3(1.,.74,.19)+vec3(.25,.36,.78)*z;

 if(sea&&kind==2)c=vec3(.015,.08,.10)+vec3(.02,.28,.32)*z+.2*spec;
 if(sea&&kind==1)c=gold*vec3(.57,.28,.13)+.085*spec;
 if(kind==9){
 float u=clamp(.50+.45*n.y-.47*n.x+.095*sin(time*1.7)+bands*.32,0.,1.);
 c=mix(vec3(.92,.26,.008),vec3(1.,.87,.059),u);
 c=mix(c,vec3(1.,1.,.72),smoothstep(.72,1.,u));
 }
 gl_FragColor=vec4(c,1.);
}`
const slots=['Bullion','Copper','Berry','Lamp','Enamel','Ruby','Dial','Edge','HotPink','Crown']
const afloat=chart=>!!chart&&chart.sea!==false
function baked(host){
 host.innerHTML=''
 const plates=[frame,rotor,center,tab].map((src,i)=>{
  let node=new Image();node.src=src;node.className='plate p'+i;host.appendChild(node);return node
 })
 const danger=bakedDanger(plates[1])
 host.dataset.renderer='blender'
 const lit=document.createElement('canvas');lit.width=lit.height=1560;lit.hidden=true;plates[1].after(lit)
 const c=lit.getContext('2d');c.translate(780,780);c.scale(208,208);halo(c)
 const seek=beacon(),FADE={span:.26}
 let current,face,boss,steering,coin
 return (t,a,k,s,flash,win,beat,mouse,spots,style,heat,chart=null,fate=-1)=>{
   if(current!==chart){
    const sea=afloat(chart),first=current===undefined,printed=current===null
    current=chart
    // the last face goes out over the next one, or the next one comes up over the plate
    plates[1].hidden=!!chart&&!printed;plates[2].hidden=sea
    for(const old of [face,boss])if(old)leave(old,{seen:0},FADE)
    boss=face=null
    if(chart){
     face=sea?seaDial(chart,true):repainted(chart);plates[1].after(face)
     if(printed)move(face,{seen:1},{from:{seen:0},...FADE,done(){plates[1].hidden=!!current}})
    }
    if(sea){
     boss=document.createElement('canvas');boss.width=boss.height=1560;plates[2].after(boss)
     if(!first)move(boss,{seen:1},{from:{seen:0},...FADE})
     steering=strip(treasureBase+(chart.kraken?5:4));coin=strip(treasureBase)
    }
   }
   if(face)face.style.transform='rotate('+(-a)+'rad)'
   const {at,up}=seek(fate)
   lit.hidden=!up;lit.style.opacity=up;lit.style.transform='rotate('+(at*step-a)+'rad)'
   if(boss){
    const pose=chart.kraken?Math.floor(t*12)%24:0
    if(steering.naturalWidth&&coin.naturalWidth&&boss.lastPose!==pose){
     const c=boss.getContext('2d')
     c.clearRect(548,548,464,464)
     c.drawImage(steering,pose%6*160,Math.floor(pose/6)*160,160,160,548,548,464,464)
     if(!chart.kraken)c.drawImage(coin,0,0,160,160,652,652,256,256)
     boss.lastPose=pose
    }
    boss.style.transform='rotate('+(.17*Math.sin(t*.91)-s*.4)+'rad)'
   }
   plates[1].style.transform='rotate('+(-a)+'rad)'
   danger(spots,plates[1].style.transform)
   plates[2].style.transform='rotate('+(.04*Math.sin(t*1.4)+s*.23)+'rad)'
   plates[3].style.transform='rotate('+k+'rad)'
   plates[1].style.filter=flash>.02?'brightness('+(1+.32*flash)+')':''
 }
}
export function display(host,enabled=true){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'})
 if(!gl){host.dataset.enhancement='WebGL2 unavailable';return baked(host)}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29.46,1,.1,60),root=new T.Group()
 camera.position.z=14
 scene.add(root);root.position.y=-.087
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 renderer.setClearColor(0,0)
 let resized=true,dirty=true,backup
 new ResizeObserver(()=>resized=true).observe(host)
 host.appendChild(canvas)
 host.dataset.renderer='three'
 canvas.addEventListener('webglcontextlost',()=>{
  extra?.dispose();extra=null
  host.dataset.enhancement='WebGL context lost';backup=baked(host)
 })
 // The live wheel comes back over the plates that stood in for it
 canvas.addEventListener('webglcontextrestored',()=>{
  const plates=[...host.children]
  backup=null;resized=dirty=true;host.append(canvas)
  host.dataset.renderer='three';delete host.dataset.enhancement
  move(canvas,{seen:1},{from:{seen:0},span:.3,delay:.05,done(){if(!backup)for(const plate of plates)plate.remove()}})
 })
 const parts={},tex=new T.TextureLoader().load(paint,()=>{dirty=true;host.dataset.face='ready'})
 tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const uniforms={sea:{value:false},time:{value:0},speed:{value:0},flash:{value:0},win:{value:0},dialMap:{value:tex},dialWas:{value:tex},fresh:{value:1}}
 let offset=0
 const materials={}
 for(const [part,material,n,len] of layout){
  if(!parts[part]){
   parts[part]=new T.Group();root.add(parts[part])
  }
  const pos=new Float32Array(n*3),normal=new Float32Array(n*3)
  const data=new Int16Array(bytes.buffer,bytes.byteOffset+offset,n*6)
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){
   pos[i*3+j]=data[i*6+j]/8000;normal[i*3+j]=data[i*6+j+3]/32000
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(pos,3))
  geometry.setAttribute('normal',new T.BufferAttribute(normal,3))
  offset+=n*12
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,bytes.byteOffset+offset,len),1))
  offset+=len*2
  materials[material]??=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{...uniforms,kind:{value:slots.indexOf(material)}},side:T.DoubleSide})
  const m=new T.Mesh(geometry,materials[material]);parts[part].add(m)
 }
 const digits=new T.Group()
 parts.rotor.add(digits)
 // One pair of digit shaders across all floors. Releasing the final
 // material reference would force the driver to link it again on every port.
 const finishes=[]
 let numbers=attachNumbers(digits,undefined,finishes),skulls=[],boss,shipWheel,monster,ink,past,trade=false
 const emblems=new T.Group(),nave=new T.Group()
 parts.rotor.add(emblems);root.add(nave)
 let reveal
 const extras=tokens(parts.rotor)
 const danger=engrave(parts.rotor,spots=>{skulls=spots;numbers(spots);reveal?.(spots)})
 // The numbers and signs of a dial draw back under the hub, and those of the next one come out
 const turning=relay(chart=>isolated(()=>changeDial(chart)))
 function changeDial(chart){
  const sea=afloat(chart)
  uniforms.sea.value=sea
  for(const obj of emblems.children)obj.geometry.dispose()
  emblems.clear()
  reveal=chart?inlay(emblems,chart):null
  reveal?.(skulls)
  extras.lay(chart)
  parts.hub.visible=!sea
  if(boss)boss.visible=false
  if(sea){
   boss=chart.kraken?(monster??=kraken()):(shipWheel??=helm())
   if(!boss.parent)nave.add(boss)
   boss.visible=true
  }
  past?.dispose();past=ink;ink=null
  uniforms.dialWas.value=past??tex
  if(sea){
   ink=new T.CanvasTexture(seaDial(chart))
   ink.anisotropy=tex.anisotropy
  }
  uniforms.dialMap.value=ink??tex
  for(const obj of digits.children)obj.geometry.dispose()
  digits.clear()
  numbers=attachNumbers(digits,chart?.values,finishes)
  numbers(skulls)
  dirty=true
 }
 parts.flipper.position.y=3.318
 // Light halos are a single instanced draw call, positioned on the actual lamp sockets.
 const lampMat=new T.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 tex;varying float angle;
   void main(){
    tex=uv-.5; vec4 v=instanceMatrix*vec4(position,1.);
    angle=atan(instanceMatrix[3].x,instanceMatrix[3].y);
    gl_Position=projectionMatrix*modelViewMatrix*v;
   }`,
  fragmentShader:`varying vec2 tex;varying float angle;uniform float time,speed,win;
   void main(){float c=.5+.5*cos(angle*8.+time*(3.+speed*6.));
   float r=length(tex);float t=exp(-r*r*22.)*(.25+.6*c+.32*win);
   gl_FragColor=vec4(1.,.51,.11,t);}`
 })
 const bulbs=new T.InstancedMesh(new T.PlaneGeometry(.745,.745),lampMat,48)
 for(let i=0;i<48;i++){let a=Math.PI*i/24;bulbs.setMatrixAt(i,new T.Matrix4().makeTranslation(3.038*Math.sin(a),3.038*Math.cos(a),.234))}
 parts.cabinet.add(bulbs)
 const due=pace()
 let extra,size=0,failed=false,drawn=-1
 function fail(e){
  failed=true;extra?.dispose();extra=null;dirty=true
  host.dataset.enhancement='disabled: '+e.message
 }
 function prepare(){
  if(!enabled||failed||backup||extra)return
  try{
   // esbuild resolves this lazy module inside the offline bundle. Its
   // static Three geometries are constructed inside the private RNG scope.
   extra=isolated(()=>require('./celebration.js').celebration(scene,root,camera,renderer,host))
   if(size)isolated(()=>extra.resize(size))
  }catch(e){fail(e)}
 }
 function draw(t,a,k,s,flash,win,beat,mouse,spots,style=-1,heat=0,next=null,fate=-1){
  if(backup)return backup(t,a,k,s,flash,win,beat,mouse,spots,style,heat,next,fate)
  // a wheel that turns or that nobody saw has its new dial at once
  const gate=turning(next,s>.02||now()-drawn>.1||undefined)
  drawn=now()
  if(gate.moving){
   if(boss?.visible&&afloat(next)&&boss!==(next.kraken?monster:shipWheel))trade=true
   nave.scale.setScalar(trade?Math.max(.01,gate.up):1);trade&&=gate.up<1||!gate.ink
   for(const part of [digits,emblems,extras.marks])part.scale.setScalar(Math.max(.02,gate.up))
   uniforms.fresh.value=gate.ink;dirty=true
  }
  if(danger(spots))dirty=true
  if(extras.foresee(fate,t))dirty=true
  if(resized){
   size=Math.max(1,Math.min(1900,Math.round(host.clientWidth*Math.max(1.24,devicePixelRatio))))
   renderer.setSize(size,size,false);resized=false;dirty=true
   if(extra)isolated(()=>extra.resize(size))
  }
  if(enabled&&(style>=0||extra?.needsDraw()))dirty=true
  if(!due(t,a,flash,win,beat,dirty))return
  dirty=false
  win+=beat*.18
  uniforms.time.value=t;uniforms.speed.value=s;uniforms.flash.value=flash;uniforms.win.value=win
  parts.flipper.rotation.z=-k
  parts.rotor.rotation.z=a
  ornamentTime(t)
  if(boss?.visible)boss.userData.tick(t,s)
  parts.hub.rotation.z=.035*Math.sin(t*1.5)-s*.36
  root.rotation.x=-.087-.046*s+mouse.y*.022
  root.rotation.y=mouse.x*.059+.019*Math.sin(.63*t)+s*.027*Math.sin(t*4)
  root.position.z=s*.48+flash*.27+win*.15
  if(enabled){
   prepare()
   try{extra?.tick(t,a,s,style,heat)}catch(e){fail(e)}
  }
  try{renderer.render(scene,camera)}catch(e){
   if(!extra)throw e
   fail(e)
   renderer.render(scene,camera)
  }
  if(enabled&&extra){
   try{isolated(extra.after)}catch(e){fail(e)}
  }
 }
 // Both ship wheels wait unseen, so the crossing only has to switch them on
 draw.prepare=function*(){
  const gems=new T.Group()
  for(const id of [1,2,3,4,'cache','cannon','saber'])yield ()=>isolated(()=>gems.add(ornament(id)))
  for(const make of [()=>shipWheel??=helm(),()=>monster??=kraken()])yield ()=>{
   const part=isolated(make)
   if(!part.parent){part.visible=false;nave.add(part)}
  }
  for(const part of [gems,root])yield ()=>renderer.compileAsync(part,camera,scene)
  yield ()=>renderer.initTexture(extras.ink)
 }
 draw.reset=()=>{if(extra){extra.reset();dirty=true}}
 draw.enable=on=>{draw.reset();enabled=on;if(on)prepare()}
 draw.cue=(...args)=>{
  if(!enabled)return
  prepare()
  try{extra?.cue(...args)}catch(e){fail(e)}
 }
 return draw
}
