varying vec3 N,P;
varying float id,captain;
uniform float angle;
float stripe(float a,float w){return exp(-(a*a)/(w*w));}
void main(){
 vec3 n=normalize(N);
 float key=dot(n,normalize(vec3(-.42,.57,.78)));
 float h=.63*n.y-.39*n.x+.32*n.z+sin(P.x*1.36+angle)*.17;
 float f=clamp(.4+.67*key,0.,1.);
 float shine=stripe(h-.86,.16)+.7*stripe(h-.33,.049)+.52*stripe(h+.39,.12);
 float sweep=stripe(P.x-.31*P.y+5.4-10.8*fract(angle/6.283185+.28),.44);
 float line=P.y-.052*P.x+.12*sin(P.x*1.23+angle);
 vec3 c;
 if(id<.5){
  c=mix(vec3(.45,.164,.054),vec3(1.,.938,.733),f);
  if(captain<.5&&P.y>-.29)c=mix(vec3(.3,.95,.898),vec3(.98,1.,.949),smoothstep(.43,.48,line));
  c+=shine*vec3(.15,.16,.32);
 }else if(id<1.5){
  c=mix(vec3(.98,.395,.017),vec3(1.,.91,.34),smoothstep(-1.27,-1.203,line));
  c+=vec3(.21,.39,.29)*stripe(line+1.64,.22)+shine*.21;
 }else if(id<2.5){
  c=mix(vec3(.39,.09,.026),vec3(1.,.68,.08),f)+shine*vec3(.56,.6,.59);
 }else if(id<3.5)c=vec3(.009,.05,.094)+vec3(.026,.39,.4)*(f+.21*shine);
 else if(id<4.5)c=vec3(.39,.01,.046)+vec3(.41,.068,.042)*(f+.32*shine);
 else if(id<5.5)c=vec3(.03,.69,.73)*f+.75*shine;
 else if(id<6.5)c=vec3(.39,.61,.8)+shine*.41;
 else c=vec3(.021,.025,.081)+.047*shine;
 gl_FragColor=vec4(c+vec3(.75,.82,.99)*sweep*(id<3.?1.:.13),1.);
}
