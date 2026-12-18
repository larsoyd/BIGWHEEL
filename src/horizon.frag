varying vec2 uv0;
uniform sampler2D mist;
uniform float clock,aspect;
uniform vec3 horizon,moon;
uniform vec2 drift;
float haze(vec2 p){return texture2D(mist,p).r;}
void main(){
 vec2 p=vec2((uv0.x-.5)*aspect,uv0.y)+drift*.005;
 float t=clock;
 float y=clamp((p.y-.474)*1.91,0.,1.);
 vec3 c=mix(vec3(.02,.065,.166),vec3(.074,.375,.56),pow(1.-y,2.));
 c+=horizon*exp(-y*4.65);
 float r=length(p-vec2(-aspect*.42,.779));
 vec3 glow=moon*(.64*exp(-r*9.)+.38*exp(-r*3.));
 c+=glow;
 vec2 st=p*vec2(93.,91.);
 float k=haze((floor(st)+.5)/256.);
 vec2 d=fract(st)-.5;
 c+=smoothstep(.91,.985,k)*exp(-dot(d,d)*44.)*(.53+.19*sin(t*2.+k*220.));
 if(r<.104){
  vec2 v=p-vec2(-aspect*.42,.779);
  float rock=haze(v*.135+.71)*.28+haze(v*.061)*.15;
  c=mix(c,moon*(1.36-rock)+.1,1.-smoothstep(.102,.104,r));
 }
 c+=.22*moon*exp(-abs(r-.103)*105.);
 // Low cumulus bands, silver-lined on the moon side.
 vec2 q=p*vec2(.028,.074)+vec2(t*.00094,0.);
 float body=haze(q)*.57+haze(q*2.48-vec2(t*.0017,0.))*.26+haze(q*5.8)*.12+haze(q*15.)*.05;
 float cut=body-.496-y*.165;
 c=mix(c,vec3(.038,.1,.239)+horizon*.27*(1.-y)+glow*.45+.125*exp(-abs(cut)*38.),smoothstep(-.037,.072,cut)*.69);
 c+=.18*horizon*exp(-abs(y)*12.);
 gl_FragColor=vec4(c,1.);
}
