varying vec3 N,P;
void main(){
 N=normalMatrix*normal;
 P=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
