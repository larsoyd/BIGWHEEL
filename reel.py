"""Render the production mesh buffers and Blender transforms with the same shaders as the game."""
import numpy as np,moderngl as gl,os,subprocess,sys,json
from PIL import Image,ImageDraw
ctx=gl.create_standalone_context(backend='egl')
root=json.load(open('art/rig.json'));data=open('art/relics.bin','rb').read()
pal=np.array([[int(h[j:j+2],16)/255 for j in (0,2,4)] for h in root['pal']])
v='#version 330\nuniform mat4 modelViewMatrix,projectionMatrix;uniform mat3 normalMatrix;in vec3 position,normal;\n'+open('src/relic.vert').read().replace('varying','out').replace('attribute','in')
f='#version 330\nout vec4 color;\n'+open('src/relic.frag').read().replace('varying','in').replace('gl_FragColor','color')
p=ctx.program(vertex_shader=v,fragment_shader=f)
entries=[]
for i,name,n,l,seq in root['meshes']:
 m=np.frombuffer(data[:n*14],dtype='<i2').reshape((n,7))
 verts=np.concatenate([m[:,:3]/14000,m[:,3:6]/32000,pal[m[:,6]]],axis=1).astype('f4')
 vao=ctx.vertex_array(p,[(ctx.buffer(verts.tobytes()),'3f 3f 3f','position','normal','pigment')],ctx.buffer(data[n*14:n*14+l*2]),index_element_size=2)
 data=data[n*14+l*2:]
 entries.append((i,vao,np.array(seq,dtype='f4').reshape(-1,4,4)))
assert not data
size=320;w,h=size*6,size*6
aa=ctx.simple_framebuffer((w,h),components=4,samples=4)
out=ctx.simple_framebuffer((w,h),components=4)
ctx.enable(gl.DEPTH_TEST)
def frame(j):
 aa.use();aa.viewport=(0,0,w,h);aa.clear(0,0,0,0,depth=1)
 for i,vao,seq in entries:
  m=seq[j].copy();m[3,2]-=3
  p['time'].value=j/48*3.695991
  p['modelViewMatrix'].write(m.tobytes());p['normalMatrix'].write(np.linalg.inv(m[:3,:3]).T.copy().tobytes())
  p['projectionMatrix'].write(np.array([[.97,0,0,0],[0,.97,0,0],[0,0,-.27,0],[0,0,-.81,1]],dtype='f4').tobytes())
  aa.viewport=(i%6*size,(5-i//6)*size,size,size)
  vao.render()
 ctx.copy_framebuffer(out,aa)
 return Image.frombytes('RGBA',(w,h),out.read(components=4)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
def scene(img):
 yy,xx=np.mgrid[0:320,0:320];vt=np.sqrt((yy-160)**2+(xx-160)**2)/160
 light=np.maximum(0,1.21-vt[:,:,None])**1.5
 a=np.uint8(np.array([18,4,48])+light*np.array([56,18,93]))
 tile=Image.fromarray(a);stage=Image.new('RGB',(w,h))
 for i in range(36):stage.paste(tile,(i%6*size,i//6*size))
 stage.paste(img,mask=img.getchannel('A'));return stage
if 'sample' in sys.argv:
 scene(frame(2)).resize((1260,1260),Image.Resampling.LANCZOS).save('../proof/prizes.png');exit()
os.makedirs('../tests/turntable',exist_ok=True)
atlas=[Image.new('RGBA',(160*6,160*4)) for i in range(36)]
for j in range(48):
 a=frame(j)
 scene(a).save('../tests/turntable/%02d.png'%j,compress_level=2)
 if j%2==0:
  for i,tile in enumerate(atlas):
   x=i%6*size;y=i//6*size
   crop=a.crop((x,y,x+size,y+size))
   bounds=crop.getbbox()
   if bounds and (min(bounds[:2])<2 or max(bounds[2:])>size-2):print('bounds',i,j,bounds)
   tile.paste(crop.resize((160,160),Image.Resampling.LANCZOS),(j//2%6*160,j//12*160))
for i,tile in enumerate(atlas):tile.save('art/relic%02d.webp'%i,quality=89,method=4)
