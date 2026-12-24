import * as T from 'three'
import fragmentShader from './shaded.frag'
import {isolated} from './visualRandom.js'
// How much larger the picture is than the icon, so that the glow fits in
export const room=1.4
export const looks=[{down:.08,spread:.06,ink:'#200034',alpha:175/255},{down:0,spread:.11,ink:'#ff9930',alpha:89/255}]
const ink=({ink,alpha})=>new T.Vector4(...ink.match(/\w\w/g).map(h=>parseInt(h,16)/255),alpha)
// Paints the shadow and glow with the icon, a filter on each moving one drops frames
export const shader=(renderer,camera,side)=>isolated(()=>{
 const target=new T.WebGLRenderTarget(side,side,{samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const [shadow,glow]=looks,far=camera.clone(),flat=new T.Scene()
 far.zoom=1/room;far.updateProjectionMatrix()
 const material=new T.ShaderMaterial({fragmentShader,depthTest:false,depthWrite:false,blending:T.NoBlending,
  vertexShader:'varying vec2 spot;void main(){spot=uv;gl_Position=vec4(position.xy,0.,1.);}',
  uniforms:{icon:{value:target.texture},side:{value:side},shadeInk:{value:ink(shadow)},glowInk:{value:ink(glow)},
   reach:{value:new T.Vector3(shadow.down,shadow.spread,glow.spread).divideScalar(room)}}})
 const sheet=new T.Mesh(new T.PlaneGeometry(2,2),material)
 sheet.frustumCulled=false;flat.add(sheet)
 return {
  compile:()=>renderer.compileAsync(flat,far),
  paint(scene){
   renderer.setRenderTarget(target);renderer.render(scene,far)
   renderer.setRenderTarget(null);renderer.render(flat,far)
  }
 }
})
