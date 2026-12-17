"""Render the production Blender mesh in EGL to supply low-power browsers."""
import numpy as np,moderngl as gl,os,struct,sys,math
from PIL import Image
ctx=gl.create_standalone_context(backend='egl')
name='corsair' if '--corsair' in sys.argv else 'logo'
raw=open('art/'+name+'.bin','rb').read()
n,l=struct.unpack('<II',raw[:8])
m=np.frombuffer(raw[8:8+n*14],dtype='<i2').reshape(n,7)
vertices=(m/np.array([6000]*3+[32000]*3+[1])).astype('f4')
v='#version 330\nin vec3 position,normal;\n'+open('src/'+name+'.vert').read().replace('varying','out').replace('attribute','in')
f='#version 330\nout vec4 color;\n'+open('src/'+name+'.frag').read().replace('varying','in').replace('gl_FragColor','color')
p=ctx.program(vertex_shader=v,fragment_shader=f)
vao=ctx.vertex_array(p,[(ctx.buffer(vertices.tobytes()),'3f 3f 1f','position','normal','finish')],ctx.buffer(raw[8+n*14:]),index_element_size=2)
ctx.enable(gl.DEPTH_TEST)
w,h=(1120,780) if name=="corsair" else (960,606)
aa=ctx.simple_framebuffer((w,h),components=4,samples=4)
out=ctx.simple_framebuffer((w,h),components=4)
def frame(i):
 aa.use();aa.clear(0,0,0,0,depth=1);p['angle'].value=i/32*math.tau
 vao.render();ctx.copy_framebuffer(out,aa)
 return Image.frombytes('RGBA',(w,h),out.read(components=4)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
img=frame(0)
if name=='corsair':
 img.save('art/corsair.webp',quality=96,method=5)
 sys.exit()
img.save('../tests/emblem.png')
if 'sample' in sys.argv:sys.exit()
strip=Image.new('RGBA',(8*448,4*282))
for i in range(32):
 f=frame(i)
 strip.paste(f.resize((448,282),Image.Resampling.LANCZOS),(i%8*448,i//8*282))
strip.save('art/marque.webp',quality=89,method=4)
