uniform float clock;
uniform float water;
varying vec3 C,N,P;
varying float M;
void main(){
 vec3 n=normalize(N);if(n.z<0.)n=-n;
 vec3 c=C;
 float beam=.45+.55*sin(.718*clock+P.x*.81);
 if(M<8.5&&P.z>2.91){
  float t=dot(n,normalize(vec3(-.72,.7,.42)));
  float band=sin(P.x*21.+P.y*2.+n.x*2.7+.17*clock)*.5+.5;
  float shine=max(0.,t*.82+.64*band);
  c=C*(.52+.86*shine)+vec3(1.,.51,.25)*pow(shine,4.)*.23;
  if(M<2.)c=mix(vec3(.24,.062,.015),vec3(1.,.68,.22),shine)+.58*pow(shine,6.);
 }else if(M>9.5&&M<13.5||M>26.5){
  c=C*(1.16+.19*beam);
  if(M<11.5)c+=vec3(.13,.01,.17);
 }else if(P.z>=2.2){
  c=C*vec3(.56,.59,.9)+vec3(.018,.012,.049);
  c+=vec3(.25,.023,.08)*pow(max(0.,dot(n,normalize(vec3(.6,-.2,.7)))),4.);
  if(M>24.5)c+=vec3(.35,.085,.11)*beam;
 }else{
  c=C*vec3(.71,.61,.725)+vec3(.036,.024,.083);
  c+=vec3(.19,.035,.23)*max(0.,.83-P.z);
  c+=vec3(.37,.105,.15)*pow(max(0.,1.-abs(P.y+3.38)*.7),2.);
 }
 if(water>.5)c=c*.66;
 gl_FragColor=vec4(c,P.z>2.91?.76:1.);
}
