varying vec3 N,P;
varying float id;
uniform float angle;
float strip(float s,float center,float dist){return exp(-pow(abs((s-center)/dist),2.));}
void main(){
 vec3 n=normalize(N);
 float h=dot(n,normalize(vec3(-.25,.44,.82)));
 float gloss=.63+.28*sin(9.*n.y+4.*n.x+P.x*1.95)+.09*sin(2.*P.x+angle);
 float rim=.55*strip(n.x,-.4,.15)+.66*strip(n.y,.55,.09)+.72*strip(n.y,-.35,.1);
 float sweep=strip(P.x-.33*P.y,-7.+14.*fract(angle/6.283185+.26),.34);
 float band=P.y-.105*P.x+.12*sin(P.x*1.2+angle)+.13*sin(angle*2.);
 vec3 col;
 if(id<.5){
  col=mix(vec3(1.,.73,.27),vec3(1.,.97,.91),1.-smoothstep(1.05,2.1,band));
  col-=vec3(.008,.08,.157)*(1.-smoothstep(.88,.92,band));
  col+=.14*strip(band,.46,.32);
 }else if(id<1.5){
  col=mix(vec3(1.,.56,.005),vec3(1.,.988,.45),smoothstep(-1.48,-1.38,band));
  col-=vec3(0.,.155,.43)*smoothstep(-1.09,-.54,band);
  col+=vec3(.14,.37,.31)*strip(band,-2.03,.22);
  if(P.y>0.)col=vec3(1.,.71,.025)+vec3(.1,.34,.63)*strip(P.x,0.,.19);
 }else if(id<2.5){
  col=mix(vec3(.71,.222,.006),vec3(1.,.79,.075),clamp(gloss*.61+.59*h,0.,1.));
  col+=vec3(.23,.48,.9)*(rim+.5*strip(h,.99,.058));
 }else if(id<3.5){
  col=vec3(.26,.008,.075)+vec3(.57,.056,.025)*max(0.,gloss*.85+.36*h);
 }else if(id<4.5){
  col=vec3(.78,.005,.24)+vec3(.29,.2,.39)*gloss;
 }else col=vec3(.02,.25,.71)+vec3(.48,.69,.32)*max(0.,h+rim);
 gl_FragColor=vec4(col+vec3(.68,.75,.91)*sweep,1.);
}
