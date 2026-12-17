varying vec3 tint,normalV,pos;
uniform vec3 horizon,moon;
uniform float clock,fire;
void main(){
 vec3 n=normalize(normalV);
 vec3 eye=normalize(-pos);
 if(dot(eye,n)<0.)n=-n;
 float key=max(0.,dot(n,normalize(vec3(-.66,.78,.27))));
 float rim=pow(1.-max(0.,dot(n,eye)),2.1);
 float hot=max(0.,dot(n,normalize(vec3(.7,-.43,.37))));
 vec3 color=tint*(vec3(.42,.49,.69)+moon*key*.55+vec3(.53,.28,.054)*hot);
 color+=vec3(.081,.23,.28)*rim+.13*moon*max(0.,n.y);
 color+=vec3(.78,.32,.064)*pow(max(0.,dot(reflect(-eye,n),normalize(vec3(.81,.34,.5)))),18.);
 if(tint.r>1.)color=tint*(.95+.081*sin(clock*8.+pos.x*4.));
 float haze=smoothstep(14.,57.,-pos.z);
 color=mix(color,vec3(.066,.22,.36)+horizon*.26,.82*haze);
 color+=vec3(.45,.24,.08)*fire*max(0.,n.x);
 gl_FragColor=vec4(color,1.);
}
