varying vec3 p,N,ink;
uniform float time;
void main(){
 vec3 n=normalize(N);
 if(n.z<0.)n=-n;
 float rim=pow(1.-clamp(n.z,0.,1.),3.);
 vec3 ivory=vec3(.44,.19,.14)+vec3(.68,.79,.7)*smoothstep(-.55,.95,dot(n,normalize(vec3(-.32,.59,.76))));
 ivory+=vec3(.27,.38,.51)*rim+vec3(.32,.12,.01)*max(0.,-n.y);
 if(ink.r<.38)ivory=vec3(.046,.004,.026)+.058*rim;
 else if(ink.g<.26)ivory=vec3(.96,.012,.004);
 else if(ink.b<.46)ivory=vec3(1.,.61+.29*n.y,.024)+vec3(.03,.31,.47)*pow(max(0.,n.z),5.);
 gl_FragColor=vec4(ivory*(1.+.044*sin(time*3.+p.x)),1.);
}
