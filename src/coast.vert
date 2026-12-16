attribute vec3 ink;
attribute float dye;
uniform vec2 travel;
uniform float water;
varying vec3 C,N,P;
varying float M;
void main(){
 P=position;N=normal;M=dye;C=ink;
 float z=position.z;
 vec2 p=position.xy+travel*z;
 if(water>.5){
   p.y=-6.805-p.y;
   p.x+=.029*sin(p.y*94.+p.x)*(1.-smoothstep(-4.95,-3.36,p.y));
 }
 gl_Position=vec4(p.x/9.,p.y/5.,-.081*z+.18*water,1.);
}
