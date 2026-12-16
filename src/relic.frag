varying vec3 p,N,ink;
uniform float time;
float line(float u,float a,float w){float d=(u-a)/w;return exp(-d*d);}
void main(){
 vec3 n=normalize(N);
 if(n.z<0.)n=-n;
 vec3 e=normalize(vec3(-.14*p.xy,1.));
 vec3 r=reflect(-e,n);
 float key=max(0.,dot(n,normalize(vec3(-.42,.84,.59))));
 float fill=max(0.,dot(n,normalize(vec3(.71,.34,.45))));
 float edge=pow(1.-clamp(dot(n,e),0.,1.),2.);
 float k=.81*r.y-.31*r.x+.32*p.x+.16*p.y+.3*sin(time*1.7);
 float shine=line(k,.55,.18)+.6*line(k,.85,.042)+.57*line(k,-.4,.11);
 float gleam=pow(max(0.,dot(r,normalize(vec3(-.48,.61,.66)))),24.);
 float glint=pow(max(0.,dot(r,normalize(vec3(.89,.22,.46)))),10.);
 vec3 col=ink*(.39+.57*key+.18*fill+.24*shine+.092*p.y);
 col+=ink*ink*shine*.31;
 col+=vec3(.045,.018,.104)*fill;
 col+=vec3(1.,.98,.82)*(1.12*gleam+.79*glint+.56*edge+.31*pow(shine,4.));
 col+=vec3(.48,.25,.7)*max(-n.y*.35,0.);
 col+=ink*line(k,.29,.014)*.17;
 if(ink.g>.49&&ink.r>.87&&ink.b<.28){
  col.r+=.163;
  col.g+=.135*key-.148+.089*sin(6.*k)-.12*line(k,-.153,.11);
  col.b=col.b*.7+.095*shine;
 }
 gl_FragColor=vec4(col,1.);
}
