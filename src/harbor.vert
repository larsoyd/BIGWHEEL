attribute vec3 ink;
attribute float motion;
uniform float clock;
varying vec3 tint,normalV,pos;
void main(){
 vec3 p=position;
 if(motion>0.){
  if(motion<3.)p.z+=motion*.087*sin(p.x*3.8+clock*3.13+p.y*1.9);
  else{
   p.x+=.32*sin(clock*1.27+p.y*.88)*smoothstep(.2,3.,p.y);
   p.z+=.46*sin(clock*1.95+p.x*.8+p.y*.43)*smoothstep(.4,3.,p.y);
  }
 }
 normalV=normalize(normalMatrix*normal);
 tint=ink;pos=(modelViewMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*vec4(pos,1.);
}
