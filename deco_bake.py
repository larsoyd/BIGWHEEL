"""Render the production brass and enamel mesh plates from Blender exports."""
import moderngl as gl,numpy as np,json,os
from PIL import Image
ctx=gl.create_standalone_context(backend='egl')
def geometry(path,n,pal):
 b=open(path,'rb').read()
 raw=np.frombuffer(b,dtype=[('p','3i2'),('n','3i1'),('c','u1')],count=n)
 c=np.array([[int(h[j:j+2],16)/255 for j in (0,2,4)] for h in pal])
 v=np.column_stack([raw['p']/900.,raw['n']/127.,c[raw['c']],raw['c']]).astype('f4')
 return v,b[n*10:]
def draw(o,label,width):
 name,w,h,n,l=o
 height=round(width*h/w)
 v,idx=geometry('../tests/deco/'+name+'.bin',n,root['palette'])
 program=ctx.program(vertex_shader="""#version 330
 uniform vec2 size;
 in vec3 pos,n,tint;in float mat;
 out vec3 P,N,C;flat out int M;
 void main(){P=pos;N=n;C=tint;M=int(mat);gl_Position=vec4(pos.xy*2./size,-pos.z,1.);}
 """,fragment_shader="""#version 330
 in vec3 P,N,C;flat in int M;
 out vec4 result;
 float sq(float x){return x*x;}
 float line(float x,float y,float s){return exp(-sq((x-y)/s));}
 float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43122.212);}
 void main(){
 vec3 n=normalize(N);
 if(n.z<0.)n=-n;
 float grain=rnd(floor(P.xy*135.))-.5;
 float key=max(0.,dot(n,normalize(vec3(-.5,.75,.59))));
 float fill=max(0.,dot(n,normalize(vec3(.81,-.38,.54))));
 vec3 r=reflect(normalize(vec3(.28*P.xy,-1.)),n);
 float v=.58*r.y-.28*r.x+.36*r.z+.09*P.x-.25*P.y;
 float g=sin(P.x*5.-P.y*1.7+.3*sin(6.*P.y)+r.x*4.);
 float h=sin(5.*P.x+2.6*P.y);
 float shine=1.2*line(v,.66,.09)+.82*line(v,.04,.113)+.61*line(v,-.2,.06)+.71*line(v,-.83,.21);
 vec3 c=C*(.52+.46*key+.11*fill);
 if(M<=2){
  float t=.54*key+.16*fill+.17*g+.07*h+.17*n.z+.48*shine+.16*r.y-.12*line(v,.44,.03);
  c=mix(vec3(.24,.065,.016),vec3(.99,.54,.11),smoothstep(.06,.68,t));
  c=mix(c,vec3(1.,.945,.703),smoothstep(.6,.9,t))+max(0.,t-.862);
  if(M==1)c+=vec3(.25,.21,.17);
  if(M==2)c*=vec3(.49,.356,.39);
 }else if(M==5){
  c=C*(.83+.24*key+.055*h+.024*g+.095*shine);
  if(P.z>.25)c*=.723+.31*smoothstep(.25,.35,P.z);
 }else if(M==6){
  c=vec3(.93,.026,.097)*(.42+.7*key+.254*h+.19*fill+.213*shine)+vec3(1.,.53,.39)*max(0.,shine-.23)*.481;
 }else{
  c=C*(.7+.25*key+.13*h+.13*shine)+vec3(.087,.117,.128)*shine*.351;
  if(M==3||M==4)c*=.91+.14*sin(P.x*16.)*sin(P.y*16.);
  if(M==19)c=vec3(.91,.303,.031)*(.88+.21*g);
 }
 c+=grain*(M==3?.047:.031);
 result=vec4(c,1.);
 }""")
 program['size'].value=(w,h)
 vao=ctx.vertex_array(program,[(ctx.buffer(v.tobytes()),'3f 3f 3f 1f','pos','n','tint','mat')],ctx.buffer(idx),index_element_size=4)
 aa=ctx.simple_framebuffer((width,height),components=4,samples=4);fb=ctx.simple_framebuffer((width,height),components=4)
 aa.use();aa.clear(0,0,0,0);ctx.enable(gl.DEPTH_TEST);vao.render()
 ctx.copy_framebuffer(fb,aa)
 out=Image.frombytes('RGBA',(width,height),fb.read(components=4)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
 out.save('art/'+label+'.webp',quality=95,method=5)
 aa.release();fb.release()
if __name__=='__main__':
 root=json.load(open('../tests/deco/models.json'))
 for o in root['frames']:draw(o,o[0],{'surround':1320,'seal':192,'button':848,'scorecase':848,'keycap':710,'fascia':710}.get(o[0],550))
