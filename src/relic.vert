attribute vec3 pigment;
varying vec3 p,N,ink;
void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 p=v.xyz;N=normalMatrix*normal;ink=pigment;
 gl_Position=projectionMatrix*v;
}
