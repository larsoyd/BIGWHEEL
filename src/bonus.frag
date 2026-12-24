varying vec3 N,P;
uniform float time;
uniform vec3 tint;
uniform int mode;
float streak(float x,float w){return exp(-x*x/(w*w));}
void main(){
 vec3 n=normalize(N);
 float d=dot(n,normalize(vec3(-.43,.68,.62)));
 if(mode==0){
   float z=max(.0,n.z);
   vec3 refl=reflect(vec3(0.,0.,-1.),n);
   float b=abs(refl.y-.72+.19*refl.x);
   float u=pow(1.-z,2.);
   float a=atan(P.x,P.z);
   float s=sin(a*14.+P.y*4.+time*3.);
   float v=streak(refl.x+.4*refl.y+.53,.15);
   float rim=streak(z-.29,.162);
   float sky=smoothstep(.22,.241,n.y+n.x*.16+.32*n.x*n.x);
   vec3 c=vec3(.066,.008,.156)+tint*(.27+.29*z+.21*d+.37*sky+.085*s+.52*rim);
   c+=vec3(.07,.01,.16)*sky+vec3(.06,.018,.12)*v;
   c+=vec3(.42,.88,1.)*rim*.53;
   c+=tint*streak(z-.38,.025)*.5;
   c+=vec3(.38,.47,.69)*smoothstep(.835,1.,refl.y);
   c+=vec3(1.,.98,.93)*pow(max(0.,dot(n,normalize(vec3(-.4,.65,.59)))),86.);
   c+=vec3(.71,.95,1.)*pow(max(0.,dot(n,normalize(vec3(.86,.43,.32)))),115.);
   c+=vec3(1.,.8,.72)*streak(b,.045)*smoothstep(-.64,.09,-refl.x);
   c+=vec3(1.,.63,.88)*streak(z-.125,.041);
   c+=vec3(.49,.6,1.)*pow(max(0.,dot(n,normalize(vec3(.11,-.81,.49)))),21.);
   // a ball that has gone out keeps its shape and loses its colors
   if(tint.x<.4&&tint.z<.1){
    float l=dot(c,vec3(.34,.42,.24));
    c=mix(vec3(.035,.0,.006),vec3(.42,.045,.035),smoothstep(.02,.62,l))+vec3(.5,.24,.19)*smoothstep(.6,1.3,l);
   }
   gl_FragColor=vec4(c,1.);
 }else if(mode==1){
   float g=.44+.48*d+.19*cos(n.y*13.+n.x*5.);
   bool up=tint.x>.5&&tint.x<1.5,down=tint.x>1.5;
   vec3 dark=up?vec3(.004,.17,.07):down?vec3(.2,.0,.012):vec3(.51,.058,.018);
   vec3 metal=up?vec3(.04,.68,.22):down?vec3(.86,.05,.03):vec3(1.,.617,.01);
   vec3 shine=up?vec3(.86,1.,.8):down?vec3(1.,.74,.62):vec3(1.,1.,.73);
   vec3 body=mix(dark,metal,smoothstep(.08,.51,g));
   body=mix(body,shine,smoothstep(.56,.85,g));
   float e=clamp(.65+.9*P.y,0.,1.);
   vec3 face=mix(up?vec3(.03,.62,.2):down?vec3(.76,.02,.02):vec3(1.,.5,.008),up?vec3(.36,1.,.44):down?vec3(1.,.26,.16):vec3(1.,.935,.25),e);
   face+=(up?vec3(.16,.1,.18):down?vec3(.05,.1,.09):vec3(.04,.19,.4))*smoothstep(-.03,.001,P.y-.14*P.x);
   face+=vec3(.59)*streak(P.x+.36*P.y-.56*sin(time*6.),.1);
   gl_FragColor=vec4(mix(body,face,smoothstep(.75,.964,n.z)),1.);
 }else if(mode==2){
   // Keep the face luminous even when the wheel tilts away from the key light.
   vec3 ivory=mix(vec3(1.,.92,.73),vec3(1.),smoothstep(-.5,-.12,P.y));
   gl_FragColor=vec4(mix(vec3(.30,.047,.085),ivory,smoothstep(.4,.84,n.z)),1.);
 }else gl_FragColor=vec4(.184,.009,.145,1.);
}
