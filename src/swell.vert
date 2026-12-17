uniform float clock,storm;
varying vec3 world,facet;
void main(){
 vec3 p=position;
 float t=clock;
 float a=p.x*.73+p.z*1.53+t*1.46;
 float b=p.z*2.71-.91*p.x+t*2.03;
 float c=p.x*2.29+p.z*4.65+t*2.32;
 float k=(.078+.038*storm)*smoothstep(-67.,-8.,p.z);
 p.y=k*(sin(a)+.46*sin(b)+.24*sin(c));
 facet=normalize(vec3(-k*(.73*cos(a)-.419*cos(b)+.55*cos(c)),1.,-k*(1.53*cos(a)+1.25*cos(b)+1.116*cos(c))));
 world=p;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
