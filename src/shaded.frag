uniform sampler2D icon;
uniform vec4 shadeInk,glowInk;
uniform vec3 reach;
uniform float side;
varying vec2 spot;
float near(vec2 at,float spread){return textureLod(icon,at,max(0.,log2(spread*side*.8))).a;}
float shade(vec2 at){
 float sum=0.,all=0.;
 for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
  float w=exp(-.5*float(i*i+j*j));
  sum+=w*near(at+vec2(i,j)*reach.y*.94+vec2(0.,reach.x),reach.y);all+=w;
 }
 return sum/all;
}
float glow(vec2 at){
 float sum=0.,all=0.;
 for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
  float w=exp(-.5*float(i*i+j*j));
  vec2 here=at+vec2(i,j)*reach.z*.94;
  float body=near(here,reach.z);
  sum+=w*(body+(1.-body)*shadeInk.a*near(here+vec2(0.,reach.x),reach.z));all+=w;
 }
 return sum/all;
}
void main(){
 vec4 c=texture2D(icon,spot);
 if(c.a<.998){
  c+=(1.-c.a)*vec4(shadeInk.rgb,1.)*shadeInk.a*shade(spot);
  c+=(1.-c.a)*vec4(glowInk.rgb,1.)*glowInk.a*glow(spot);
 }
 gl_FragColor=c;
}
