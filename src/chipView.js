import * as T from 'three'
import {capacity} from './cascade.js'

// One transparent instanced draw. Ridges, recessed enamel and the brass
// star share the same face, so the specular band stays still as a chip turns.
export function chipView(parent){
 const plane=new T.PlaneGeometry(.295,.295)
 const brass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,
  vertexShader:`varying vec2 p;varying float glint;
   void main(){
    p=uv*2.-1.;glint=instanceMatrix[0].y;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 p;varying float glint;
   void main(){
    float r=length(p),d=fwidth(r),a=atan(p.y,p.x);
    float l=.5+.5*cos(a-2.+glint);
    vec3 amber=vec3(.92,.42,.04),cream=vec3(1.,.99,.67);
    vec3 c=mix(amber,cream,l);
    if(r>.89)c*=.45+.52*l;
    if(r>.62&&r<.82)c=mix(vec3(.67,.055,.06),cream,smoothstep(.15,.38,cos(a*10.)));
    if(r<.59)c=mix(vec3(.86,.29,.012),vec3(1.,.84,.14),.5+.5*p.y);
    float star=.34+.139*cos(a*5.-1.57);
    c=mix(c,cream,1.-smoothstep(star-d,star+d,r));
    c+=vec3(.44,.41,.29)*smoothstep(.82,1.,sin(p.x*3.+p.y*2.+glint*4.));
    gl_FragColor=vec4(c,1.-smoothstep(.96-d,.96+d,r));
   }`
 })
 const mesh=new T.InstancedMesh(plane,brass,capacity),pose=new T.Object3D()
 mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=10
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parent.add(mesh)
 function draw(sim){
  const {mix,fade,count}=sim
  mesh.count=count;mesh.visible=count>0
  if(!count)return
  for(let i=0;i<count;i++){
   const b=sim.chips[i],p=b.positionPrev,q=b.position
   const angle=b.anglePrev+mix*(b.angle-b.anglePrev)
   pose.position.set((p.x+(q.x-p.x)*mix)*.01,-(p.y+(q.y-p.y)*mix)*.01,.49)
   pose.rotation.z=-angle
   pose.scale.set(fade,fade*(.55+.45*Math.abs(Math.cos(angle*.86))),1)
   pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
  }
  mesh.instanceMatrix.clearUpdateRanges()
  mesh.instanceMatrix.addUpdateRange(0,count*16)
  mesh.instanceMatrix.needsUpdate=true
 }
 function dispose(){mesh.removeFromParent();mesh.dispose();plane.dispose();brass.dispose()}
 return {mesh,draw,dispose}
}
