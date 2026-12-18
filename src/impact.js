import * as T from 'three'
import {EffectComposer,ShaderPass} from 'postprocessing'

// The cabinet writes display RGB directly to the premultiplied, antialiased
// default buffer. Work on a small resolved patch, retaining its alpha and
// original display transform. Never re-render the wheel or the UI.
const frag=`
uniform sampler2D sourceMap;
uniform vec2 centre;
uniform float strength,age;
varying vec2 pos;
vec3 light(vec2 p){
 vec3 c=texture2D(sourceMap,p).rgb;
 return c*smoothstep(.57,.93,dot(c,vec3(.35,.54,.11)));
}
void main(){
 vec2 d=pos-centre;
 float r=length(d);
 float mask=(1.-smoothstep(.28,.4,r))*strength;
 // A shallow ripple just below the flipper. Attenuate the sampling
 // displacement at both ends, well before reaching the patch border.
 float crest=1.-smoothstep(.0,.065,abs(r-.36*age));
 vec2 q=pos+.005*mask*crest*d/max(.001,r);
 vec4 base=texture2D(sourceMap,q);
 if(mask==0.||base.a==0.){gl_FragColor=base;return;}
 vec2 v=vec2(.009,.019);
 vec3 halo=light(q+v)+light(q-v)+light(q+vec2(-v.y,v.x))+light(q+vec2(v.y,-v.x));
 v=vec2(.037,.011);
 halo+=light(q+v)+light(q-v)+light(q+vec2(-v.y,v.x))+light(q+vec2(v.y,-v.x));
 float beam=1.-smoothstep(.07,.16,abs(d.x)+.07*d.y);
 vec3 add=vec3(1.,.64,.24)*(.061*halo+.17*beam+.12*crest);
 gl_FragColor=vec4(base.rgb+add*mask*base.a,base.a);
}`
export function impact(renderer,root,camera){
 const before=renderer.autoClear
 let composer
 try{composer=new EffectComposer(renderer,{depthBuffer:false})}
 finally{renderer.autoClear=before}
 const area=new T.Vector4(),clip=new T.Vector4(),origin=new T.Vector2(),hit=new T.Vector3()
 const uniforms={sourceMap:{value:null},centre:{value:new T.Vector2()},strength:{value:0},age:{value:0}}
 const material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
  vertexShader:`varying vec2 pos;void main(){pos=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:frag})
 const pass=new ShaderPass(material)
 composer.addPass(pass)
 let texture,width=0,size=0
 function resize(n){
  if(n===size)return
  size=n;width=Math.max(1,Math.round(n*.356))
  if(width>renderer.capabilities.maxTextureSize)throw Error('Impact patch exceeds texture limit')
  texture?.dispose()
  texture=new T.FramebufferTexture(width,width)
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.colorSpace=T.NoColorSpace
  renderer.initTexture(texture)
  uniforms.sourceMap.value=texture
 }
 function apply(age,power,warm=false){
  const auto=renderer.autoClear,scissor=renderer.getScissorTest(),target=renderer.getRenderTarget()
  renderer.getViewport(area);renderer.getScissor(clip)
  try{
   hit.set(0,2.38,.31).applyMatrix4(root.matrixWorld).project(camera)
   const x=(hit.x*.5+.5)*size,y=(hit.y*.5+.5)*size
   origin.set(Math.max(0,Math.min(size-width,Math.round(x-width/2))),size-width)
   uniforms.centre.value.set((x-origin.x)/width,(y-origin.y)/width)
   uniforms.strength.value=power;uniforms.age.value=age
   renderer.copyFramebufferToTexture(texture,origin)
   renderer.autoClear=false
   renderer.setViewport(origin.x,origin.y,width,width)
   renderer.setScissor(origin.x,origin.y,warm?1:width,warm?1:width)
   renderer.setScissorTest(true)
   composer.render(0)
   if(warm){
    // Shader link failure can leave the base draw valid with no JS exception.
    const programs=renderer.properties.get(material).programs
    if(programs&&[...programs.values()].some(p=>p.diagnostics?.runnable===false))
     throw Error('Impact shader link failed')
    const gl=renderer.getContext(),err=gl.getError()
    if(err!==gl.NO_ERROR)throw Error('Impact initialization GL error '+err)
   }
  }finally{
   renderer.autoClear=auto;renderer.setRenderTarget(target)
   renderer.setViewport(area);renderer.setScissor(clip);renderer.setScissorTest(scissor)
  }
 }
 return {apply,resize,dispose(){texture?.dispose();composer.dispose()}}
}
