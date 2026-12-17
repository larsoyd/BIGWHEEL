varying vec3 N,P;
varying float id,captain;
uniform float angle;
float stripe(float a,float w){return exp(-(a*a)/(w*w));}
void main(){
 vec3 n=normalize(N);
 float key=dot(n,normalize(vec3(-.42,.57,.78)));
 float h=.68*n.y-.39*n.x+.32*n.z+sin(P.x*1.36+angle)*.17;
 float f=clamp(.45+.67*key,0.,1.);
 float shine=stripe(h-.86,.16)+.7*stripe(h-.33,.049)+.52*stripe(h+.39,.12);
 float sweep=stripe(P.x-.31*P.y+5.4-10.8*fract(angle/6.283185+.28),.38);
 vec3 c;
 if(id<.5){
  c=mix(vec3(.45,.164,.054),vec3(1.,.938,.733),f);
  if(captain<.5)c=mix(vec3(1.,.69,.18),vec3(1.,.99,.88),smoothstep(-.32,.16,P.y));
  c+=shine*vec3(.15,.16,.32);
 }else if(id<2.5)c=mix(vec3(.46,.12,.012),vec3(1.,.71,.095),f)+shine*vec3(.56,.6,.59);
 else if(id<3.5)c=vec3(.22,.01,.05);
 else if(id<4.5)c=vec3(.46,.002,.037)+vec3(.48,.048,.102)*(f+.32*shine)*(.7+.3*cos(P.x*3.));
 else if(id<5.5)c=vec3(.03,.69,.93)*f+.75*shine;
 else c=vec3(.022,.019,.066)+vec3(.06,.09,.178)*f+.052*shine;
 gl_FragColor=vec4(c+vec3(.75,.82,.99)*sweep*(id<3.?1.:.13),1.);
}
