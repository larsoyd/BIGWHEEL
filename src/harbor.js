// The scene shares one quantized Blender library. Expand each asset only
// once and merge its instances around the few pivots that actually move.
import * as T from 'three'
import library from '../art/anchorage.bin'
import catalog from '../art/anchorage.json'
import vertexShader from './harbor.vert'
import fragmentShader from './harbor.frag'
import horizon from './horizon.frag'
import swellVert from './swell.vert'
import swellFrag from './swell.frag'
import {ornament} from './prizes.js'
import {move,through} from './flow.js'

const V=T.Vector3,pi=Math.PI,{lerp}=T.MathUtils
// Deep enough to hide the fort and the monster under the water
const DEEP=9
const oak=0x57242a,plank=0x934735,rope=0x2e162b,gilt=0xffb54a,iron=0x19152d,
 glass=[1.44,.87,.34]
const rgb=h=>Array.isArray(h)?h:[(h>>16)/255,((h>>8)&255)/255,(h&255)/255]
function atelier(){
 const data=new DataView(library.buffer,library.byteOffset,library.byteLength)
 const cache=new Map()
 let offset=0
 for(const [name,[n,l]] of Object.entries(catalog)){
  const start=offset
  offset+=n*14+l*2
  cache.set(name,()=>{
   const g=new T.BufferGeometry(),pos=new Float32Array(n*3),nor=new Float32Array(n*3),ink=new Float32Array(n*3),kind=new Float32Array(n)
   for(let i=0,k=start;i<n;i++,k+=14){
    kind[i]=data.getUint8(k+12)
    const shade=data.getUint8(k+13)/(255*255)
    for(let j=0;j<3;j++){
     pos[i*3+j]=data.getInt16(k+2*j,true)/2048
     nor[i*3+j]=data.getInt8(k+6+j)/127
     ink[i*3+j]=data.getUint8(k+9+j)*shade
    }
   }
   for(const [key,a] of Object.entries({position:pos,normal:nor,ink,motion:kind}))
    g.setAttribute(key,new T.BufferAttribute(a,a===kind?1:3))
   g.setIndex(new T.BufferAttribute(new Uint16Array(library.buffer,library.byteOffset+start+n*14,l),1))
   cache.set(name,()=>g)
   return g
  })
 }
 return name=>cache.get(name)()
}
function sculpture(material,assets){
 const parts=[]
 let total=0,count=0
 function append(g,c,x,y,z,q,m=0,s=1){
  parts.push({g,c,x,y,z,q,m,s})
  total+=g.attributes.position.count
  count+=g.index?.count??g.attributes.position.count
 }
 function place(name,x,y,z,scale=1,yaw=0,roll=0){
  append(assets(name),null,x,y,z,new T.Quaternion().setFromEuler(new T.Euler(0,yaw,roll)),0,scale)
 }
 function block(c,x,y,z,w,h,d,a=0){
  append(new T.BoxGeometry(w,h,d).rotateZ(a),c,x,y,z,null,c===plank||c===oak?6:0)
 }
 function pillar(c,x,y,z,r,h,top=r,sides=12){
  append(new T.CylinderGeometry(top,r,h,sides),c,x,y,z,null,c===gilt?5:0)
 }
 function stone(c,x,y,z,w,h,d,twist=0,mode=0){
  append(new T.DodecahedronGeometry(1).scale(w,h,d).rotateZ(twist),c,x,y,z,null,mode)
 }
 function tie(c,x,y,z,X,Y,Z,r,top=r){
  const axis=new V(X-x,Y-y,Z-z)
  append(new T.CylinderGeometry(top,r,axis.length()+.005,6),c,(x+X)/2,(y+Y)/2,(z+Z)/2,new T.Quaternion().setFromUnitVectors(new V(0,1,0),axis.normalize()))
 }
 function cloth(c,x,y,z,w,h,mode=1){
  const cloth=new T.PlaneGeometry(1,1,24,14),v=cloth.attributes.position
  for(let i=0;i<v.count;i++){
   const u=v.getX(i),a=.5-v.getY(i)
   const bow=Math.sin(pi*a)
   v.setXYZ(i,u*w*(1-.08*a-.05*bow),-a*h+.34*a*(.5-2*u*u)+.08*a*Math.sin(u*29),
    bow*(.64-1.48*u*u)+.24*u+.057*Math.sin(u*32))
  }
  cloth.computeVertexNormals()
  append(cloth,c,x,y,z,null,mode)
 }
 function finish(name){
  const g=new T.BufferGeometry(),p=new V(),n=new V()
  const points=new Float32Array(total*3),normals=new Float32Array(total*3),ink=new Float32Array(total*3),motion=new Float32Array(total)
  const idx=total>65535?new Uint32Array(count):new Uint16Array(count)
  let at=0,head=0
  for(const {g,c,x,y,z,q,m,s} of parts){
   const a=g.attributes,constant=c===null?null:rgb(c),start=at
   for(let i=0;i<a.position.count;i++,at++){
    p.fromBufferAttribute(a.position,i).multiplyScalar(s)
    n.fromBufferAttribute(a.normal,i)
    if(q){p.applyQuaternion(q);n.applyQuaternion(q)}
    p.x+=x;p.y+=y;p.z+=z;p.toArray(points,at*3);n.toArray(normals,at*3)
    if(constant){ink.set(constant,at*3);motion[at]=m}
    else{n.fromBufferAttribute(a.ink,i).toArray(ink,at*3);motion[at]=a.motion.getX(i)}
   }
   if(g.index)for(const i of g.index.array)idx[head++]=i+start
   else for(let i=start;i<at;i++)idx[head++]=i
  }
  for(const [key,a] of Object.entries({position:points,normal:normals,ink,motion}))
   g.setAttribute(key,new T.BufferAttribute(a,a===motion?1:3))
  g.setIndex(new T.BufferAttribute(idx,1))
  const mesh=new T.Mesh(g,material);mesh.name=name;return mesh
 }
 return {place,append,block,pillar,stone,tie,cloth,finish}
}

function galleon(mat,assets){
 const {place,tie,block,stone,cloth,finish}=sculpture(mat,assets)
 place('Ship_Large',0,0,0)
 // Draw the two yards and rigging in the mast's coordinates.
 for(const [x,top,w] of [[-3.02,7.69,3.82],[1.78,7.72,4.84]]){
  for(const d of [-1,1]){
   const edge=x+d*w*.55
   tie(rope,x,top+.33,0,edge,top-.54,.31,.029)
   tie(rope,edge,top-.54,.31,x+d*1.74,1.74,1.72,.026)
   tie(gilt,edge,top-.57,.31,edge,top-.38,.31,.071)
  }
  tie(plank,x-w*.58,top-.48,.31,x+w*.58,top-.48,.31,.093)
  cloth(x<0?0xab163a:0x241c3c,x,top-.59,.361,w,4.55)
  for(const d of [-1,1])tie(rope,x,top,.02,x+d*.86,1.23,-1.62,.034)
 }
 tie(rope,-9.37,2.83,0,-3.02,7.94,0,.032)
 tie(rope,-3.02,7.86,0,1.8,9.32,0,.034)
 tie(rope,5.68,2.67,0,1.8,9.54,0,.032)
 for(let i=0;i<4;i++){
  const x=3.53+i*.535
  block(gilt,x,1.34,2.02,.44,.72,.21)
  block(glass,x,1.34,2.15,.31,.55,.052)
  block(iron,x,1.34,2.19,.37,.044,.063)
  stone(glass,x,2.57,1.6,.11,.153,.11)
 }
 const ship=finish('The Red Wake')
 const sail=ornament(0)
 sail.scale.set(1.83,1.62,.57);sail.position.set(1.83,5.38,1.24)
 ship.add(sail)
 return ship
}
function outpost(mat,assets){
 const {place,pillar,finish}=sculpture(mat,assets)
 for(const [x,y,z,s,a] of [[0,-1,0,1.6,.11],[-3.9,-.78,1,1.07,1.87],[4.1,-.65,.45,1.18,2.9]]){
  place('Environment_Cliff1',x,y,z,s,a)
 }
 for(let j=-4;j<=4;j++)place('rocks-a',1.47*j,-.29,3.82+.31*Math.sin(j*3.43),.43+.13*Math.cos(j),j*1.78)
 place('Environment_House1',-.64,1.19,2.1,.59,-.26)
 place('Environment_House2',-3.34,1.19,-1.2,.62,.09)
 place('Environment_House2',3.45,1.57,-1.21,.56,-.39)
 place('tower-complete-large',.44,2.01,-.96,.734,-.49)
 place('flag-high-pennant',.44,8.63,-.96,.64,-.35)
 // Lantern gallery wrapped around the existing stone tower.
 for(const h of [6.48,7.38])pillar(gilt,.44,h,-.96,1.33,.117)
 pillar(glass,.44,6.94,-.96,1.204,.872,1.23,12)
 for(let j=0;j<12;j++){
  const a=j*pi/6,x=.44+1.247*Math.sin(a),z=-.96+1.247*Math.cos(a)
  pillar(iron,x,6.94,z,.066,.91)
 }
 for(const [x,y,z,s,a] of [[-4.32,.97,2.4,1.08,3.3],[-3.7,.93,3.18,1.11,-2.2],[3.06,1.2,2.3,1.25,-.6],[4.58,.83,1.51,1.1,.32],[-2.6,.91,3.27,.89,0]]){
  place(s>1.1?'Environment_PalmTree_1':'Environment_PalmTree_2',x,y,z,s,a)
 }
 for(let j=0;j<3;j++)place('Environment_Dock',-.33,.025,3.34+j*1.16,.61,-.12)
 return finish('Beacon Point')
}
function rail(mat,assets,right){
 const {place,block,pillar,stone,tie,finish}=sculpture(mat,assets)
 for(let j=0;j<21;j++)block(j%2?plank:oak,j*.39-.55,-.206-(right?.012:0),.16,.385,.17,3.72)
 for(let i=0;i<6;i++){
  const x=i*.827
  pillar(oak,x,.221,-1.47,.114,.74)
  pillar(gilt,x,.49,-1.47,.128,.062)
  for(let j=0;j<4;j++)pillar(0xd18c52,x,.26+.049*j,-1.47,.129,.041)
  if(i<5)for(let j=0;j<8;j++){
   const h=k=>.399-.159*Math.sin(pi*k/8)
   tie(0xd9a365,x+j*.1034,h(j),-1.47,x+(j+1)*.1034,h(j+1),-1.47,.032)
  }
 }
 // Glass enclosed by an octagonal brass cage.
 const x=.13,z=-1.44
 pillar(iron,x,.66,z,.233,.12)
 pillar(glass,x,.957,z,.169,.526,.178,8)
 pillar(gilt,x,1.231,z,.23,.054)
 pillar(iron,x,1.385,z,.247,.249,.071,8)
 for(let j=0;j<8;j++)pillar(iron,x+.19*Math.sin(j*pi/4),.956,z+.19*Math.cos(j*pi/4),.017,.536)
 stone(gilt,x,1.54,z,.064,.085,.064)
 if(right){
  place('Prop_Barrel',.33,-.123,-.91,1.39,.14)
  place('Prop_Barrel',1.06,-.122,-1.11,1.04,.51)
  place('Prop_Chest_Gold',1.08,-.118,-.28,.72,.34)
  place('Prop_Bottle_2',1.84,-.118,-.25,.72,-.33)
 }else{
  place('Prop_Barrel',.11,-.123,-.78,1.44)
  place('Prop_Cannon',1.17,.249,-.57,.78,-2.54)
  place('Prop_Coins',1.72,-.095,-.22,.82)
 }
 return finish(right?'Starboard treasure':'Port battery')
}
function monster(mat,assets,head){
 const {append,finish}=sculpture(mat,assets)
 for(let j=0;j<3;j++){
  const arm=assets('Enemy_Tentacle').clone(),a=arm.attributes.position
  const curve=new T.CatmullRomCurve3([
   new V(j*.99-.63,-1,0),new V(j*.81-.98,1.67,.09),new V(-1.63+j*1.48,3.16+.62*j,.18),
   new V(-1.83+j*1.39,4.25+j-.32*j*j,.03),new V(-1.11+j*1.44,5.08+j-.29*j*j,.03),
   new V(-.26+j*1.32,4.92+j-.29*j*j,.39),new V(-.34+j*1.34,4.42+j-.29*j*j,.43)
  ])
  const frames=curve.computeFrenetFrames(96,false),p=new V()
  for(let k=0;k<a.count;k++){
   const u=T.MathUtils.clamp(a.getY(k)/6.073,0,1),v=curve.getPointAt(u)
   const i=Math.min(95,Math.floor(u*96))
   p.copy(frames.tangents[i]).lerp(frames.tangents[i+1],u*96-i)
   const width=a.getX(k)*1.53
   a.setXYZ(k,v.x+width*p.y,v.y-width*p.x,v.z+a.getZ(k)*1.62)
  }
  arm.computeVertexNormals()
  append(arm,null,0,0,0)
 }
 if(!head)return finish('Port tentacles')
 // Recessed, slanted orbital ridges with a wet cornea and a slit pupil.
 const globe=(c,x,y,z,w,h,d,angle=0)=>append(new T.SphereGeometry(1,36,22).scale(w,h,d).rotateZ(angle),c,x,y,z)
 globe(0x076078,.26,.34,1.19,2.22,2.67,1.56)
 globe(0x103048,-.31,1.45,2.36,1.14,.636,.37,.32)
 globe(0xb72d50,-.31,1.43,2.48,.991,.505,.414,.32)
 globe([1.43,.55,.053],-.31,1.42,2.546,.912,.425,.391,.32)
 globe([1.38,.93,.38],-.346,1.42,2.65,.407,.399,.341,.1)
 globe(0x120e2b,-.35,1.433,2.861,.144,.428,.174,.17)
 globe([1.7,1.5,1.25],-.49,1.62,3.012,.106,.086,.044)
 globe([1.3,.95,.66],-.62,1.54,2.969,.049,.04,.02)
 for(let j=0;j<12;j++){
  const a=j*.52
  globe(0x258c91,-.25+1.32*Math.cos(a),1.47+.78*Math.sin(a)+.334*Math.cos(a),2.26-.26*Math.sin(a),.099,.079,.135)
 }
 return finish('Kraken')
}
export function harbor(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.1,136)
 let seed=839
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const noise=Uint8Array.from({length:256*256},()=>rand()*256)
 const mist=new T.DataTexture(noise,256,256,T.RedFormat)
 mist.magFilter=mist.minFilter=T.LinearFilter
 mist.wrapS=mist.wrapT=T.RepeatWrapping;mist.needsUpdate=true
 const uniforms={mist:{value:mist},clock:{value:0},aspect:{value:1},resolution:{value:new T.Vector2()},drift:{value:new T.Vector2()},
  moon:{value:new V()},horizon:{value:new V()},storm:{value:0},fire:{value:0}}
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide})
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthWrite:false,fragmentShader:horizon,
  vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,1.,1.);}'}))
 // Draw the far plane after opaque geometry. Depth rejects the sky
 // behind water and scenery before shading clouds. Lights still go last.
 sky.frustumCulled=false;sky.renderOrder=1
 const plane=new T.PlaneGeometry(178,76,162,104).rotateX(-pi/2).translate(0,0,-32)
 const water=new T.Mesh(plane,new T.ShaderMaterial({uniforms,vertexShader:swellVert,fragmentShader:swellFrag,side:T.DoubleSide}))
 water.renderOrder=-1
 const assets=atelier()
 const ship=galleon(mat,assets),fort=outpost(mat,assets),left=rail(mat,assets,false),right=rail(mat,assets,true)
 const kraken=monster(mat,assets,true),arms=monster(mat,assets,false)
 const {place,stone,finish}=sculpture(mat,assets)
 for(let i=-15;i<=15;i++){
  const x=i*4.68,z=-41-rand()*9
  place('rocks-a',x,-3,z,1.48+rand()*1.04,rand()*6.28,rand()*1.55-.65)
  stone(0x262553,x,-2,z-6,6,3.63+rand()*7.3,4.2,rand()*.93-.4)
 }
 scene.add(sky,water,ship,fort,left,right,kraken,arms,finish('Outer islands'))
 ship.scale.setScalar(.829)
 function lamp(parent,x,y,z,size){
  const light=new T.Mesh(new T.PlaneGeometry(size,size),new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;uniform float clock;void main(){float r=dot(v,v);gl_FragColor=vec4(1.,.49,.087,(.84+.1*sin(clock*6.1))*(.51*exp(-r*87.)+.28*exp(-r*21.)));}'
  }))
  light.position.set(x,y,z);parent.add(light)
 }
 lamp(left,.13,.96,-1.19,2.43);lamp(right,.13,.96,-1.19,2.43)
 lamp(kraken,-.34,1.43,3.07,2.84)
 lamp(fort,.33,6.94,.38,6.24);lamp(ship,4.28,1.43,2.26,4.1)
 lamp(fort,-1.22,3.92,3.12,3.4);lamp(fort,1.2,2.24,3.4,3.2)
 const emblem=ship.children[0]
 const ports=[[0xe17358,0xffedbd],[0xff602b,0xffcd57],[0x09c5ad,0xb7ffeb],[0xf14770,0xffbf91],[0x604de4,0x82ecff],[0xb81954,0xff7232]].map(pair=>pair.map(rgb))
 // How far the run has come along the coast, and how far the monster is out of the sea
 const coast={at:0,up:0}
 through(coast,values=>Object.assign(coast,values))
 let floor=-1
 const between=(k,lane)=>lerp(ports[Math.floor(coast.at)][k][lane],ports[Math.ceil(coast.at)][k][lane],coast.at%1)
 function port(renderer,canvas,t,mouse,index,heat,beat){
  if(index!==floor){
   const on=floor>=0;floor=index
   move(coast,{at:index},{span:on?.9:0,slow:true});move(coast,{up:+(index===5)},{span:on?1.4:0,slow:true})
  }
  const a=innerWidth/Math.max(1,innerHeight),up=coast.up
  if(camera.aspect!==a){camera.aspect=a;camera.updateProjectionMatrix()}
  const dx=mouse.x*.26+.067*Math.sin(t*.57),dy=mouse.y*.23+.076*Math.cos(t*.71)
  camera.position.set(dx,2.46+dy,10-.21*heat)
  camera.lookAt(0,2.42,-13)
  uniforms.clock.value=t;uniforms.drift.value.set(mouse.x,mouse.y);uniforms.aspect.value=a
  uniforms.resolution.value.set(canvas.width,canvas.height)
  uniforms.horizon.value.set(...[0,1,2].map(lane=>between(0,lane)))
  uniforms.moon.value.set(...[0,1,2].map(lane=>between(1,lane)))
  uniforms.storm.value=coast.at*.19;uniforms.fire.value=heat*.5+beat*.16
  const x=.808*a
  // Frame the sail emblem between the screen edge and the score counter.
  const wide=T.MathUtils.smoothstep(a,1.79,2.37)
  emblem.scale.set(1.04+.79*wide,.94+.68*wide,.57)
  ship.position.set(-x*18*(.501-.066*wide),.104*Math.cos(t*1.57)-DEEP*up,-8)
  ship.rotation.set(.039*Math.sin(t*1.47),.15+.054*Math.sin(t*.54),.045*Math.cos(t*1.1))
  fort.position.set(x*22*(.462-.055*wide),-.2-DEEP*up,-12)
  fort.rotation.y=-.53
  ship.visible=fort.visible=up<1
  kraken.visible=arms.visible=up>0
  // Raise the eye above the lantern and frame it beside the suit panel
  // as the available space on either side of the cabinet narrows.
  const tight=a>1.1?T.MathUtils.clamp((2.36-a)*1.73,0,1):0
  kraken.position.set(x*14*(.368+.095*tight),.11*Math.sin(t*1.18)+1.2*tight-DEEP*(1-up),-4)
  kraken.rotation.y=-.426
  arms.position.set(-x*16*.411,.22*Math.cos(t*1.18)-1-DEEP*(1-up),-6)
  arms.scale.set(-1.1,1.033,1);arms.rotation.y=.31;arms.rotation.z=-.21
  left.visible=right.visible=a>1.1
  left.position.set(-x*6.33*.458,.413,5.1)
  right.position.set(x*6.33*.458,.413,5.1)
  left.rotation.y=.14;right.rotation.y=-.14;right.scale.x=-1
  renderer.render(scene,camera)
 }
 port.compile=renderer=>renderer.compileAsync(scene,camera)
 return port
}
