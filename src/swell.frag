varying vec3 world,facet;
uniform float clock,aspect;
uniform vec3 moon,horizon;
uniform sampler2D mist;
uniform vec2 resolution;
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 float t=clock,dist=1.-smoothstep(-42.,6.,world.z);
 vec2 u=world.xz*.0047;
 float noise=texture2D(mist,u+vec2(.002,-.004)*t).r;
 float ripple=texture2D(mist,u*vec2(1.7,2.68)+vec2(t*.003,.018*t)).r;
 vec3 n=normalize(facet+vec3(noise-.5,0.,(ripple-.5)*.8));
 float ridge=smoothstep(.14,.36,n.z+noise*.21);
 vec3 c=mix(vec3(.014,.058,.154),vec3(.02,.45,.55),ridge*.68+.18*noise);
 vec3 eye=normalize(cameraPosition-world);
 float spec=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.46,.32,-.86)))),10.);
 float x=(uv.x-.08)*aspect+(noise-.5)*.152;
 float beam=exp(-abs(x)*14.);
 c+=moon*(spec*.37+beam*(.1+.61*smoothstep(.41,.88,ripple+n.z)));
 c+=vec3(1.,.57,.154)*exp(-abs(x-.84*aspect)*20.)*smoothstep(.52,.81,noise-n.z);
 c+=vec3(.23,.44,.416)*smoothstep(.866,.982,ripple*.51+ridge*.49);
 c=mix(c,horizon*.323+vec3(.09,.14,.31),.86*dist);
 gl_FragColor=vec4(c,1.);
}
