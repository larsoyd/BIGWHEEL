"""Bake the same 3D skyline and reflected buildings used by the Three.js renderer."""
from deco_bake import ctx,geometry,gl,np,json,Image
root=json.load(open('art/strip.json'))
def shader(s,frag=False):
 return '#version 330\n'+('out vec4 color;\n' if frag else 'in vec3 position,normal;\n')+open('src/'+s).read().replace('attribute','in').replace('varying','in' if frag else 'out').replace('gl_FragColor','color').replace('texture2D(','texture(')
w,h=2700,1500
scene=ctx.program(vertex_shader=shader('coast.vert'),fragment_shader=shader('coast.frag',True))
frame=ctx.program(vertex_shader='#version 330\nin vec2 pt;out vec2 v;void main(){v=pt*.5+.5;gl_Position=vec4(pt,0.,1.);}',fragment_shader=shader('night.frag',True))
aa=ctx.simple_framebuffer((w,h),components=4,samples=4)
tex=ctx.texture((w,h),4);tex.repeat_x=tex.repeat_y=False
output=ctx.simple_framebuffer((w,h),components=4)
aa.use();aa.clear(0,0,0,0);ctx.enable(gl.DEPTH_TEST)
for name,_,_,n,l in root['frames']:
 v,idx=geometry('art/'+name+'.bin',n,root['palette'])
 vao=ctx.vertex_array(scene,[(ctx.buffer(v.tobytes()),'3f 3f 3f 1f','position','normal','ink','dye')],ctx.buffer(idx),index_element_size=4)
 for r in ([1.,0.] if name=='City' else [0.]):
  scene['water'].value=r;vao.render()
ctx.copy_framebuffer(ctx.framebuffer([tex]),aa)
output.use();ctx.disable(gl.DEPTH_TEST);tex.use()
vao=ctx.vertex_array(frame,[(ctx.buffer(np.float32([-1,-1,3,-1,-1,3]).tobytes()),'2f','pt')])
vao.render()
im=Image.frombytes('RGBA',(w,h),output.read(components=4)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
im.convert('RGB').save('art/promenade.webp',quality=94)
im.resize((1170,650),Image.Resampling.LANCZOS).save('../tests/coast.png')
