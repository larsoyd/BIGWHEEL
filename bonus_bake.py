"""Generate views of the actual payout solids for GPUs with WebGL disabled."""
import numpy as np,moderngl as gl,math,json
from PIL import Image
ctx=gl.create_standalone_context(backend='egl')
v='#version 330\nuniform mat4 modelViewMatrix,projectionMatrix;uniform mat3 normalMatrix;in vec3 position,normal;\n'+open('src/bonus.vert').read().replace('varying','out')
f='#version 330\nout vec4 color;\n'+open('src/bonus.frag').read().replace('varying','in').replace('gl_FragColor','color')
p=ctx.program(vertex_shader=v,fragment_shader=f)
def model(v,idx):
 return ctx.vertex_array(p,[(ctx.buffer(np.asarray(v,'f4').tobytes()),'3f 3f','position','normal')],ctx.buffer(np.asarray(idx,'u2').tobytes()),index_element_size=2)
def settings(size,scale):
 global aa,out
 aa=ctx.simple_framebuffer((size,size),components=4,samples=4)
 out=ctx.simple_framebuffer((size,size),components=4)
 ctx.enable(gl.DEPTH_TEST)
 p['projectionMatrix'].write(np.diag([scale,scale,-.65,1]).astype('f4').tobytes())
def draw(vao,a,mode,color=(0,0,0)):
 aa.use();aa.clear(0,0,0,0,depth=1);p['tint'].value=color;p['mode'].value=mode;p['time'].value=.17
 c=math.cos(a);s=math.sin(a);m=np.array([[c,0,-s,0],[0,1,0,0],[s,0,c,0],[0,0,0,1]],dtype='f4')
 p['modelViewMatrix'].write(m.tobytes());p['normalMatrix'].write(m[:3,:3].copy().tobytes())
 vao.render();ctx.copy_framebuffer(out,aa)
 return Image.frombytes('RGBA',out.size,out.read(components=4)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
settings(192,1.71)
data=open('art/numbers.bin','rb').read()
tiles=Image.new('RGBA',(192*11,192*10))
for i,(ch,w,n,l) in enumerate(json.load(open('art/numbers.json'))):
 m=np.frombuffer(data[:n*12],dtype='<i2').reshape((n,6))
 o=model(np.concatenate([m[:,:3]/14000,m[:,3:]/31500],axis=1),np.frombuffer(data[n*12:n*12+l*2],dtype='<u2'))
 data=data[n*12+l*2:]
 for k in range(10):tiles.paste(draw(o,-k*.168,1),(i*192,k*192))
tiles.save('art/numeric.webp',quality=95)
v=[];idx=[];R=108
for i in range(R+1):
 for j in range(R+1):
  a=j*math.tau/R;b=i*math.pi/R
  q=[math.cos(a)*math.sin(b),math.sin(a)*math.sin(b),math.cos(b)]
  v.append(q+q)
  if i*j:
   k=i*(R+1)+j;idx.extend([k-R-2,k-1,k,k-R-2,k,k-R-1])
o=model(v,idx)
settings(512,.995)
a=Image.new('RGBA',(1024,1024))
for i,c in enumerate([(1,.004,.191),(0,.55,1),(.48,.04,1),(1,.505,.005)]):a.paste(draw(o,0,0,c),(i%2*512,i//2*512))
a.save('art/globes.webp',quality=96)
