varying vec3 tint,normalV,pos,local;
varying float surface;
uniform vec3 horizon,moon;
uniform float clock,fire;
uniform sampler2D mist;
void main(){
 vec3 n=normalize(normalV),eye=normalize(-pos);
 if(dot(eye,n)<0.)n=-n;
 float key=max(0.,dot(n,normalize(vec3(-.58,.82,.26))));
 float rim=pow(1.-clamp(dot(n,eye),0.,1.),2.6);
 float hot=max(0.,dot(n,normalize(vec3(.69,-.25,.47))));
 vec3 base=tint;
 if(surface>5.5&&surface<6.5){
  vec2 uv=vec2(local.x*.029+local.z*.016,local.y*.41+local.z*.052);
  float grain=texture2D(mist,uv).r;
  base*=.83+.3*grain+.065*cos(uv.y*163.+grain*4.);
 }
 float metal=1.-step(.4,min(abs(surface-5.),abs(surface-7.)));
 vec3 color=base*(vec3(.42,.48,.73)+moon*key*.54+vec3(.44,.22,.1)*hot);
 vec3 env=reflect(-eye,n);
 color+=vec3(.074,.147,.209)*rim+.081*moon*max(0.,n.y);
 color+=(.09+.51*metal)*vec3(.9,.66,.34)*pow(max(0.,dot(env,normalize(vec3(.81,.34,.5)))),17.);
 color+=metal*(vec3(.86,.52,.19)*pow(max(0.,1.-abs(env.y-.21)),12.)+.19*vec3(.48,.74,1.)*rim);
 if(surface>6.5&&surface<7.5)color+=vec3(.27,.128,.019);
 float flicker=.92+.075*sin(clock*4.7+local.x*1.27)+.052*cos(clock*11.1);
 if(-pos.z<10.){
  vec3 delta=vec3(.13,.96,-1.44)-local;
  color+=vec3(1.,.45,.097)*flicker*(.085+.42*max(0.,dot(n,normalize(delta))))/(.35+dot(delta,delta));
 }
 if(tint.r>1.||abs(surface-4.)<.5)color=(tint.r>1.?tint*vec3(1.2,1.13,1.):vec3(1.78,1.11,.43))*flicker;
 float haze=smoothstep(16.,56.,-pos.z);
 color=mix(color,vec3(.071,.18,.34)+horizon*.37,.82*haze);
 color+=vec3(.45,.24,.08)*fire*max(0.,n.x);
 gl_FragColor=vec4(color,1.);
}
