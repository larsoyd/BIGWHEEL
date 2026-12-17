// All dimensions are scene units. Batch rigid details by pivot so rigging,
// windows, planking, pennants and rocks stay out of the draw-call budget.
import * as T from 'three'
import vertexShader from './harbor.vert'
import fragmentShader from './harbor.frag'
import horizon from './horizon.frag'
import swellVert from './swell.vert'
import swellFrag from './swell.frag'
import {ornament} from './prizes.js'

const V=T.Vector3,pi=Math.PI
const oak=0x57242a,plank=0x934735,rope=0x31192c,gilt=0xffa64a,iron=0x1b1831,red=0xd2133d,
 glass=[1.44,.87,.34],white=0xffefce,teal=0x086f79
const rgb=h=>Array.isArray(h)?h:[(h>>16)/255,((h>>8)&255)/255,(h&255)/255]
function sculpture(material){
 const points=[],tint=[],idx=[],normals=[],kind=[]
 const p=new V(),n=new V(),up=new V(0,1,0)
 function append(g,c,x,y,z,q,m=0){
  const start=kind.length,ink=rgb(c),a=g.attributes
  for(let j=0;j<a.position.count;j++){
   p.fromBufferAttribute(a.position,j);n.fromBufferAttribute(a.normal,j)
   if(q){p.applyQuaternion(q);n.applyQuaternion(q)}
   points.push(p.x+x,p.y+y,p.z+z);normals.push(n.x,n.y,n.z)
   tint.push(...ink);kind.push(m)
  }
  if(g.index)for(const i of g.index.array)idx.push(i+start)
  else for(let i=start;i<kind.length;i++)idx.push(i)
 }
 function block(c,x,y,z,w,h,d,a=0){
  append(new T.BoxGeometry(w,h,d).rotateZ(a),c,x,y,z)
 }
 function pillar(c,x,y,z,r,h,top=r,sides=10){
  append(new T.CylinderGeometry(top,r,h,sides),c,x,y,z)
 }
 function stone(c,x,y,z,w,h,d,twist=0,mode=0){
  append(new T.DodecahedronGeometry(1).scale(w,h,d).rotateZ(twist),c,x,y,z,null,mode)
 }
 function tie(c,x,y,z,X,Y,Z,r,top=r,mode=0){
  const axis=new V(X-x,Y-y,Z-z)
  append(new T.CylinderGeometry(top,r,axis.length()+.005,7),c,(x+X)/2,(y+Y)/2,(z+Z)/2,new T.Quaternion().setFromUnitVectors(up,axis.normalize()),mode)
 }
 function cloth(c,x,y,z,w,h,mode=1){
  const cloth=new T.PlaneGeometry(1,1,12,8),v=cloth.attributes.position
  for(let i=0;i<v.count;i++){
   const u=v.getX(i),a=.5-v.getY(i)
   const bow=Math.sin(pi*a)
   v.setXYZ(i,u*w*(1+.26*a-.05*bow),-a*h+.26*a*(.5-2*u*u),bow*(.37-.78*u*u)+.17*u+.046*Math.sin(u*32))
  }
  cloth.computeVertexNormals()
  append(cloth,c,x,y,z,null,mode)
 }
 function finish(name){
  const g=new T.BufferGeometry()
  for(const [k,b] of Object.entries({position:points,normal:normals,ink:tint,motion:kind}))g.setAttribute(k,new T.Float32BufferAttribute(b,k==='motion'?1:3))
  g.setIndex(idx)
  const o=new T.Mesh(g,material);o.name=name
  return o
 }
 return {tie,pillar,block,stone,cloth,append,finish}
}

function galleon(material){
 const {tie,pillar,block,stone,cloth,finish}=sculpture(material)
 // Swept gunwales. Each strake tapers to the prow and rises at the stern.
 for(let j=0;j<18;j++){
  const x=(j-8.5)*.38,u=x/3.42,y=.45+u*u*.61
  const width=1.14*(1-.79*u**4)
  block(oak,x,y-.67,0,.402,2,width*1.94)
  for(let row=0;row<4;row++)block(row%2?plank:oak,x,.15+row*.218+y*.54,0,.401,.211,width*2.05)
  for(const h of [.02,.61])block(gilt,x,y*.54+.24+h,0,.41,.069,width*2.14)
  if(j%2===1){
   block(iron,x,.615+y*.54,width,.251,.254,.142)
   tie(iron,x,.616+y*.54,width,x,.616+y*.54,width+.21,.082)
   block(glass,x,.925+y*.54,width,.151,.097,.068)
  }
 }
 block(oak,-2.43,1.66,0,1.72,.95,1.64)
 for(let i=0;i<5;i++)block(glass,-3.04+i*.293,1.715,.824,.195,.32,.029)
 for(let i=0;i<2;i++)block(gilt,-2.43,1.46+i*.59,0,1.85,.087,1.72)
 tie(oak,2.32,.87,0,4.95,2.41,0,.12,.055)
 for(const [x,height,width] of [[-2.03,6.38,1.62],[.16,8.29,2.61],[2.06,6.61,1.47]]){
  pillar(oak,x,height/2,0,.106,height,.056)
  pillar(gilt,x,height-.68,0,.189,.124,.217)
  stone(gilt,x,height,0,.13,.13,.13)
  cloth(red,x-.676,height-.074,.06,1.34,.54,2)
  for(const d of [-1,1]){
   tie(rope,x,height-.9,-.031,x+d*width*.73,1.35,.34,.023)
   tie(rope,x,height-.89,-.031,x+d*width*.51,height-1.52,.06,.019)
  }
  for(const j of [0,1]){
   const y=height-1.48-j*(height*.295),w=width*(1+j*.16)
   tie(gilt,x-w*.59,y,0,x+w*.59,y,0,.059)
   cloth(x===.16?j?0x1a2040:0xa81338:j?0x9e1f37:0xffbf91,x,y-.043,.073,w,height*.27)
  }
 }
 tie(rope,-3.35,2.09,0,.16,7.96,0,.021)
 tie(rope,4.9,2.38,0,.16,7.96,0,.022)
 for(let i=0;i<6;i++)stone(glass,-3.21+(i%3)*.18,2.29,((i%2)*2-1)*.73,.064,.12,.064)
 const ship=finish('Red Wake · rigged galleon')
 const flag=ornament(0)
 flag.scale.set(.93,.82,.46);flag.position.set(.16,3.518,.59)
 ship.add(flag)
 return ship
}
function outpost(material,rand){
 const {stone,pillar,block,tie,cloth,finish}=sculpture(material)
 for(let i=0;i<54;i++){
  const u=rand()*2-1,x=u*6.7
  stone(i%2?0x293652:0x563858,x,.035,rand()*3,1.08+rand(),(.32+rand())*(3.1-2.6*u*u),1.51,rand()*.58)
 }
 for(const [x,y,r] of [[-2.44,3.88,.79],[-1.05,4.55,.85],[2.16,3.88,1.1],[3.47,2.27,.74],[.51,6.95,.95]]){
  pillar(0x995448,x,y*.5,0,r,y,r*.62,12)
  for(let k=0;k<3;k++)pillar(k===1?red:oak,x,y-k*.411,0,r*.76,k===1?.5:.12,r*.76)
  for(let j=0;j<5;j++){
   const a=(j-2)*.563
   block(glass,x+Math.sin(a)*r*.715,y-.426,Math.cos(a)*r*.683,.183,.29,.132)
   block(plank,x+Math.sin(a)*r*.78,y+.135,Math.cos(a)*r*.78,.224,.27,.19)
  }
  if(y>5){
   pillar(glass,x,y+.496,0,.405,.851)
   pillar(red,x,y+1.264,0,.862,.912,.03)
   pillar(oak,x,y+1.969,0,.047,1.24)
   cloth(red,x-.573,y+2.56,.05,1.14,.523,2)
   for(let j=-2;j<=2;j++)pillar(iron,x+Math.sin(j*1.45)*.449,y+.49,Math.cos(j*1.45)*.449,.028,.84)
  }else if(y>4)pillar(0x312143,x,y+.72,0,r,1.42,.06)
 }
 for(let j=0;j<7;j++){
  const x=(j-3)*1.94,y=1.3+rand()*2.72,z=1.43+rand(),lean=(rand()-.5)*2.58
  tie(plank,x,0,z,x+lean,y,z,.16,.072)
  for(let i=0;i<9;i++){
   const a=2*pi*i/9,b=Math.cos(a),d=Math.sin(a)
   tie(0x08756a,x+lean,y,z,x+lean+b*.74,y+.32,z+d*.74,.048,.187)
   tie(i%2?0x18a480:0x096361,x+lean+b*.74,y+.32,z+d*.74,x+lean+b*1.49,y-.254,z+d*1.49,.182,.016)
  }
 }
 return finish('Lantern fort')
}
function rail(material){
 const {block,tie,pillar,stone,finish}=sculpture(material)
 for(let j=0;j<14;j++)block(j%2?plank:oak,j*.42,-.225,.16,.407,.17,3.72)
 for(const h of [.12,.58])block(plank,2.1,h,-1.43,5.71,.16,.214)
 for(let i=0;i<6;i++){
  const x=i*.884
  pillar(oak,x,.36,-1.42,.15,1.08)
  pillar(gilt,x,.778,-1.42,.154,.068)
  if(i>0)continue
  // Storm lantern with a glowing core set in a metal cage.
  pillar(iron,x,.943,-1.42,.294,.126)
  pillar(glass,x,1.27,-1.42,.176,.61,.202,6)
  pillar(gilt,x,1.584,-1.42,.274,.068)
  pillar(iron,x,1.72,-1.42,.28,.264,.068)
  for(let j=0;j<6;j++){
   const a=j*pi/3
   pillar(iron,x+.221*Math.cos(a),1.24,-1.42+.221*Math.sin(a),.018,.69)
  }
  stone(gilt,x,1.92,-1.42,.082,.093,.082)
 }
 for(let j=0;j<3;j++){
  const x=.147+j*.832,z=-.92+(j%2)*.67,h=j===1?.84:.99
  pillar(plank,x,h*.197,z,.34,h*.58,.406,12)
  pillar(oak,x,h*.753,z,.406,h*.565,.338,12)
  for(const y of [.079,.463,.942])pillar(y===.463?iron:gilt,x,y*h,z,y===.463?.421:.371,.074,(y===.463?.421:.371),12)
  for(let i=0;i<12;i++){
   const a=i*pi/6
   tie(oak,x+.356*Math.sin(a),.028,z+.356*Math.cos(a),x+.414*Math.sin(a),h*.477,z+.414*Math.cos(a),.014)
  }
 }
 for(let j=0;j<9;j++){
  const x=2.39+.385*Math.sin(j*2.3),z=-.44+.284*Math.cos(j)
  for(let k=0;k<=j%5;k++){
   pillar(k%2?0xffca42:gilt,x+.014*k,-.106+.064*k,z,.137,.057)
   pillar(0xffe69f,x+.014*k,-.079+.064*k,z,.139,.009)
  }
 }
 return finish('Quarterdeck')
}
function monster(material,head){
 const {stone,append,finish}=sculpture(material)
 const skin=0x0d8589
 for(let j=0;j<3;j++){
  const curve=new T.CatmullRomCurve3([
   new V(j*.72,-1,0),new V(j*.72-.3,1.67,.08),new V(-.8+j,3.2+j,.14),
   new V(-1.53+j,4.31+j,.01),new V(-1.07+j,5.06+j,.004),
   new V(-.35+j,5.023+j,.43),new V(-.14+j,4.68+j,.31)
  ])
  // One tapered, continuous arm. The cups follow the same displacement
  // field as the skin, so the joints never break open at full curl.
  const tube=new T.TubeGeometry(curve,48,1,12,false)
  const attr=tube.attributes.position,v=new V()
  for(let k=0;k<=48;k++){
   const u=k/48,mid=curve.getPointAt(u)
   for(let i=0;i<13;i++){
    const id=13*k+i
    v.fromBufferAttribute(attr,id).sub(mid).multiplyScalar(.595-.59*u).add(mid)
    attr.setXYZ(id,v.x,v.y,v.z)
   }
  }
  tube.computeVertexNormals()
  append(tube,j===2?teal:skin,0,0,0,null,3)
  for(let k=0;k<39;k++){
   const u=k/39,p=curve.getPointAt(u),r=.595-.59*u
   if(k%2||k>34)continue
   for(const d of [-1,1]){
    const x=p.x+d*r*.38,y=p.y,z=p.z+.874*r
    append(new T.TorusGeometry(.208*r,.09*r,5,9),0xff9966,x,y,z,null,3)
    stone(0x592146,x,y,z,.139*r,.139*r,.053*r,0,3)
   }
  }
 }
 if(!head)return finish('Port tentacles')
 stone(0x0a5966,.26,.47,1.23,2.12,2.43,1.5)
 stone(0x152038,-.31,1.45,2.36,1.11,.605,.37,.29)
 stone([1.57,.443,.063],-.31,1.42,2.51,.84,.412,.42,.29)
 stone([1.65,.815,.134],-.38,1.42,2.642,.455,.408,.303,.15)
 stone(iron,-.39,1.433,2.864,.152,.44,.149,.17)
 stone(glass,-.53,1.61,3.02,.107,.094,.03)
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
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,fragmentShader:horizon,
  vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,1.,1.);}'}))
 sky.frustumCulled=false;sky.renderOrder=-3
 const plane=new T.PlaneGeometry(178,76,162,104).rotateX(-pi/2).translate(0,0,-32)
 const water=new T.Mesh(plane,new T.ShaderMaterial({uniforms,vertexShader:swellVert,fragmentShader:swellFrag,side:T.DoubleSide}))
 water.renderOrder=-1
 const ship=galleon(mat),fort=outpost(mat,rand),left=rail(mat),right=left.clone(),kraken=monster(mat,true),arms=monster(mat,false)
 const {stone,finish}=sculpture(mat)
 for(let i=-20;i<=20;i++)stone(0x242a52,i*3.4,-2,-41-rand()*9,6.48,3+rand()*6,3.41,rand()-.5)
 scene.add(sky,water,ship,fort,left,right,kraken,arms,finish('Outer islands'))

 function lamp(parent,x,y,z,size){
  const light=new T.Mesh(new T.PlaneGeometry(size,size),new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;uniform float clock;void main(){float r=dot(v,v);gl_FragColor=vec4(1.,.49,.087,(.84+.1*sin(clock*6.1))*(.51*exp(-r*87.)+.28*exp(-r*21.)));}'
  }))
  light.position.set(x,y,z);parent.add(light)
 }
 lamp(left,0,1.26,-1.13,2.56);lamp(right,0,1.26,-1.13,2.56)
 lamp(kraken,-.34,1.43,3.07,3.21)
 lamp(fort,.51,7.44,.53,6.18);lamp(ship,-2.57,1.76,.92,2.82)
 const ports=[[0xe17358,0xffedbd],[0xff602b,0xffcd57],[0x09c5ad,0xb7ffeb],[0xf14770,0xffbf91],[0x604de4,0x82ecff],[0xb81954,0xff7232]]
 return (renderer,canvas,t,mouse,index,heat,beat)=>{
  const a=innerWidth/Math.max(1,innerHeight),boss=index===5
  if(camera.aspect!==a){camera.aspect=a;camera.updateProjectionMatrix()}
  const dx=mouse.x*.35+.067*Math.sin(t*.57),dy=mouse.y*.23+.076*Math.cos(t*.71)
  camera.position.set(dx,2.46+dy,10-.21*heat)
  camera.lookAt(0,2.42,-13)
  uniforms.clock.value=t;uniforms.drift.value.set(mouse.x,mouse.y);uniforms.aspect.value=a
  uniforms.resolution.value.set(canvas.width,canvas.height)
  uniforms.moon.value.fromArray(rgb(ports[index][1]))
  uniforms.horizon.value.fromArray(rgb(ports[index][0]))
  uniforms.storm.value=index*.19;uniforms.fire.value=heat*.5+beat*.16
  const x=.808*a
  ship.position.set(-x*18*(a<2?.454:.411),.104*Math.cos(t*1.57),-8)
  ship.rotation.set(.039*Math.sin(t*1.47),.56+.072*Math.sin(t*.54),.045*Math.cos(t*1.1))
  fort.position.set(x*22*(a<2?.453:.406),-.42,-12)
  ship.visible=fort.visible=!boss
  kraken.visible=arms.visible=boss
  // Raise the eye above the lantern and frame it beside the suit panel
  // as the available space on either side of the cabinet narrows.
  const tight=a>1.1?T.MathUtils.clamp((2.36-a)*1.73,0,1):0
  kraken.position.set(x*14*(.368+.095*tight),.11*Math.sin(t*1.18)+1.2*tight,-4)
  kraken.rotation.y=-.426
  arms.position.set(-x*16*.431,.22*Math.cos(t*1.18)-1,-6)
  arms.scale.set(-1,1.146,1);arms.rotation.y=.31;arms.rotation.z=-.21
  left.visible=right.visible=a>1.1
  left.position.set(-x*6.33*.458,.413,5.1)
  right.position.set(x*6.33*.458,.413,5.1)
  left.rotation.y=.14;right.rotation.y=-.14;right.scale.x=-1
  renderer.render(scene,camera)
 }
}
