varying vec3 N,P;
#ifdef WHEEL_DIGITS
attribute float glyphY;
#endif
void main(){
 N=normalMatrix*normal;
 P=position;
 #ifdef WHEEL_DIGITS
 P.y=glyphY;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
