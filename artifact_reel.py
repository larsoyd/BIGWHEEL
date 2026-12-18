"""Render the production mesh buffers and Blender transforms with the same shaders as the game."""
import numpy as np,moderngl as gl,os,subprocess,sys,json
from PIL import Image,ImageDraw
ctx=gl.create_standalone_context(backend='egl')
pirate='--blacktide' in sys.argv
if pirate:sys.argv.remove('--blacktide')
captain='--captain' in sys.argv
stem='captain' if captain else 'treasures' if pirate else 'artifacts'
root=json.load(open('art/'+stem+'.json'));data=open('art/'+stem+'.bin','rb').read()
pal=np.array([[int(h[j:j+2],16)/255 for j in (0,2,4)] for h in root['pal']])
v='#version 330\nuniform mat4 modelViewMatrix,projectionMatrix;uniform mat3 normalMatrix;in vec3 position,normal;\n'+open('src/relic.vert').read().replace('varying','out').replace('attribute','in')
programs={}
def shader(ivory):
 if ivory not in programs:
  f='#version 330\nout vec4 color;\n'+open('src/ivory.frag' if ivory else 'src/relic.frag').read().replace('varying','in').replace('gl_FragColor','color')
  programs[ivory]=ctx.program(vertex_shader=v,fragment_shader=f)
 return programs[ivory]
entries=[]
for i,name,n,l,seq in root['meshes']:
 p=shader(captain or name=='Captain relief')
 m=np.frombuffer(data[:n*14],dtype='<i2').reshape((n,7))
 verts=np.concatenate([m[:,:3]/14000,m[:,3:6]/32000,pal[m[:,6]]],axis=1).astype('f4')
 vao=ctx.vertex_array(p,[(ctx.buffer(verts.tobytes()),'3f 3f 3f','position','normal','pigment')],ctx.buffer(data[n*14:n*14+l*2]),index_element_size=2)
 data=data[n*14+l*2:]
 entries.append((i,p,vao,np.array(seq,dtype='f4').reshape(-1,4,4)))
assert not data
size=320;w,h=size*3,size*3
aa=ctx.simple_framebuffer((w,h),components=4,samples=4)
out=ctx.simple_framebuffer((w,h),components=4)
ctx.enable(gl.DEPTH_TEST)
def frame(j):
 aa.use();aa.viewport=(0,0,w,h);aa.clear(0,0,0,0,depth=1)
 for i,p,vao,seq in entries:
  m=seq[j].copy();
  if captain and not i:m[3,1]+=.242;m[:3,:3]*=.94
  m[3,2]-=3
  p['time'].value=j/48*3.695991
  p['modelViewMatrix'].write(m.tobytes());p['normalMatrix'].write(np.linalg.inv(m[:3,:3]).T.copy().tobytes())
  p['projectionMatrix'].write(np.array([[.97,0,0,0],[0,.97,0,0],[0,0,-.27,0],[0,0,-.81,1]],dtype='f4').tobytes())
  aa.viewport=(i%3*size,(2-i//3)*size,size,size)
  vao.render()
 ctx.copy_framebuffer(out,aa)
 return Image.frombytes('RGBA',(w,h),out.read(components=4)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
def scene(img):
 yy,xx=np.mgrid[0:320,0:320];vt=np.sqrt((yy-160)**2+(xx-160)**2)/160
 light=np.maximum(0,1.21-vt[:,:,None])**1.5
 a=np.uint8(np.array([18,4,48])+light*np.array([56,18,93]))
 tile=Image.fromarray(a);stage=Image.new('RGB',(w,h))
 for i in range(9):stage.paste(tile,(i%3*size,i//3*size))
 stage.paste(img,mask=img.getchannel('A'));return stage
# Bake from evaluated 3D meshes and keyframes, independently of the concept art.
from pathlib import Path
if captain:
 tile=frame(0)
 tile.crop((0,0,size,size)).save('art/captain.webp',quality=97,method=5)
 # Bake the same four ivory pips and three loot emblems for non-WebGL players.
 d=160
 row=Image.new('RGBA',(7*d,d))
 for j in range(4):
  x=(j+1)%3*size;y=(j+1)//3*size
  row.paste(tile.crop((x,y,x+size,y+size)).resize((d,d),Image.Resampling.LANCZOS),(j*d,0))
 for j,k in enumerate([1,2,6]):
  item=Image.open('art/treasure0%d.webp'%k)
  row.paste(item.crop((0,0,d,d)),((4+j)*d,0))
 row.save('art/inlay.webp',quality=96,method=5)
 sys.exit()
directory=Path(sys.argv[1]) if len(sys.argv)>1 else None
if directory:directory.mkdir(parents=True,exist_ok=True)
atlas=[Image.new('RGBA',(160*6,160*4)) for i in range(9)]
for j in range(48):
 a=frame(j)
 if directory:scene(a).save(directory/('%02d.png'%j),compress_level=2)
 if j%2==0:
  for i,tile in enumerate(atlas):
   x=i%3*size;y=i//3*size
   crop=a.crop((x,y,x+size,y+size))
   bounds=crop.getbbox()
   assert bounds
   if min(bounds[:2])<2 or max(bounds[2:])>size-2:print('bounds',i,j,bounds)
   tile.paste(crop.resize((160,160),Image.Resampling.LANCZOS),(j//2%6*160,j//12*160))
for i,tile in enumerate(atlas):tile.save('art/'+('treasure' if pirate else 'artifact')+'%02d.webp'%i,quality=92,method=4)
