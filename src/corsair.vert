attribute float finish;
uniform float angle;
varying vec3 N,P;
varying float id,captain;
void main(){
 float a=.12*sin(angle),b=.075*sin(angle*2.),r=.012*sin(angle);
 mat3 ry=mat3(cos(a),0.,-sin(a), 0.,1.,0., sin(a),0.,cos(a));
 mat3 rx=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b));
 mat3 rz=mat3(cos(r),sin(r),0.,-sin(r),cos(r),0.,0.,0.,1.);
 vec3 p=position;
 if(finish>7.)p.y+=.019*(1.-cos(angle*2.));
 P=rz*ry*rx*p;
 N=rz*ry*rx*normal;
 captain=step(7.5,finish);id=mod(finish,8.);
 gl_Position=vec4(P.x/5.,P.y,-P.z*.38,1.);
}
