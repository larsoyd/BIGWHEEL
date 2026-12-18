varying vec2 v;
uniform sampler2D city;
uniform float clock;
uniform vec2 shift;
float hash(vec2 p){return fract(sin(dot(p,vec2(151.3,25.79)))*23471.421);}
float gauss(float x){return exp(-x*x);}
float stars(vec2 p,float k){
 p*=k;float h=hash(floor(p));vec2 d=fract(p)-.5;
 return step(.918,h)*gauss(length(d)*17.)*(.62+.38*cos(clock*2.+h*481.));
}
void main(){
 vec2 uv=v;
 float y=uv.y;float x=uv.x*2.-1.;
 float t=clock;
 // The water replaces the sky. Fetch the center texel only once
 // except where refraction moves it. Keep the entire halo kernel.
 vec4 s=texture2D(city,v);
 bool chips=s.a>.65&&s.a<.85;
 vec3 c;
 if(y<.162){
  float j=hash(vec2(floor(y*810.),floor(x*17.+t*.32)));
  float f=(.162-y)/.162;
  uv.x+=(.003*sin(y*245.+t*1.35)+.004*(j-.5))*f;
  uv.y+=.007*(j-.5)*f;
  c=vec3(.047,.031,.116)+vec3(.18,.076,.085)*j*gauss(f*2.);
  if(chips)uv=v;
  else s=texture2D(city,uv);
 }else if(chips||s.a==1.){
  // Opaque city pixels replace the sky. Their halo still contributes.
  c=vec3(0.);
 }else{
 c=mix(vec3(.012,.036,.122),vec3(.016,.233,.317),gauss((y-.51)*3.1));
 c+=vec3(.53,.047,.327)*gauss((y-.27)*6.);
 c+=vec3(.55,.21,.128)*gauss((y-.20)*12.);
 c+=stars(uv*vec2(1.8,1.)+shift,64.)*.74;
 c+=stars(uv*vec2(1.8,1.)+shift,109.)*.32;
 float ridge=.274+.018*sin(17.*x)+.015*cos(8.*x)+.005*sin(45.*x)+.003*cos(x*132.);
 c=mix(c,vec3(.172,.058,.261),.72*(1.-smoothstep(ridge-.002,ridge+.002,y)));
 for(int i=0;i<6;i++){
  float f=float(i);
  float q=x-(f-2.5)*.352-(y-.16)*(.33+.56*sin(t*.31+1.93*f));
  c+=vec3(.45,.32,.16)*gauss(q/(.013+.071*y))*gauss((y-.21)*3.3);
 }
 }
 if(chips)s.a=1.;
 vec3 halo=vec3(0.);
 for(int i=0;i<12;i++){
  float a=float(i)*2.39996;float r=(.0011+.000106*float(i*i));
  vec3 b=texture2D(city,uv+vec2(.56*cos(a),sin(a))*r).rgb;
  halo+=max(vec3(0.),b-.38)*(.185-.006*float(i));
 }
 c=mix(c,s.rgb,s.a)+halo*vec3(1.,.79,.93);
 c+=vec3(.17,.067,.053)*gauss((y-.165)*21.);
 c+=.013*(hash(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);
}
