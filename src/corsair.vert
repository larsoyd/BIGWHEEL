attribute float finish;
uniform float angle;
varying vec3 N,P;
varying float id,captain;
void main(){
 float a=.235*sin(angle),b=.087*sin(angle*2.),r=.028+.019*cos(angle);
 mat3 ry=mat3(cos(a),0.,-sin(a), 0.,1.,0., sin(a),0.,cos(a));
 mat3 rx=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b));
 mat3 rz=mat3(cos(r),sin(r),0.,-sin(r),cos(r),0.,0.,0.,1.);
 vec3 p=position;
 p.y-=.26;
 if(finish>7.)p.y+=.047*(1.-cos(angle*2.));
 P=rz*ry*rx*p;
 N=rz*ry*rx*normal;
 captain=step(7.5,finish);id=mod(finish,8.);
 gl_Position=vec4(P.x/4.75,P.y/3.3,-P.z*.38,1.);
}
