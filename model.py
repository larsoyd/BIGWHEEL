"""Build the Big Wheel cabinet in Blender and export a lean indexed mesh for Three.js."""
import bpy,math,os,struct,json
from math import sin,cos,pi,tau
from mathutils import Vector
from collections import defaultdict
os.chdir(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.cycles.max_bounces=4
sc.render.resolution_x=sc.render.resolution_y=1100
sc.render.resolution_percentage=100
sc.render.film_transparent=True
sc.view_settings.view_transform='Standard'
sc.world=bpy.data.worlds.new("Vegas lights")
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.085,.38,1)
mats={}
def mat(name,color,metal=0,rough=.27,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1)
 p.inputs['Metallic'].default_value=metal
 p.inputs['Roughness'].default_value=rough
 if emit:
  p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emit
 m.diffuse_color=(*color,1);mats[name]=m
mat('Bullion',(1,.45,.04),.82,.185)
mat('Copper',(.42,.071,.01),.78)
mat('Berry',(.088,.001,.12),.47)
mat('Lamp',(1,.76,.26),.05,.15,4)
mat('Enamel',(.2,.011,.41),.45,.19)
mat('Ruby',(.86,.004,.046),.26,.15,.3)
mat('Dial',(1,1,1))
mat('Edge',(1,.806,.21),.55,.18,.45)
mat('HotPink',(1,.003,.23),.25,.25,1.3)
mat('Crown',(1,.57,.036),.67,.205,.28)
dial=mats['Dial'].node_tree
im=dial.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(os.path.abspath('art/dial.png'))
dial.links.new(im.outputs[0],dial.nodes.get('Principled BSDF').inputs['Base Color'])
dial.links.new(im.outputs[0],dial.nodes.get('Principled BSDF').inputs['Emission Color'])
dial.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.99
em=dial.nodes.new('ShaderNodeEmission')
dial.links.new(im.outputs[0],em.inputs[0]);dial.links.new(em.outputs[0],dial.nodes.get('Material Output').inputs[0])
groups={}
for name in ['cabinet','rotor','hub','flipper']:
 g=bpy.data.objects.new(name,None);sc.collection.objects.link(g);groups[name]=g
g='cabinet'
def mesh(name,verts,faces,material,smooth=False):
 m=bpy.data.meshes.new(name)
 m.from_pydata(verts,[],faces);m.materials.append(mats[material]);m.update()
 for f in m.polygons:f.use_smooth=smooth
 o=bpy.data.objects.new(name,m);sc.collection.objects.link(o);o.parent=groups[g]
 return o
def lathe(name,prof,mat,n=160,xy=(0,0),smooth=True):
 vs=[];fs=[];sz=len(prof)
 for j in range(n):
  a=j*tau/n;b=j*sz;d=(j+1)%n*sz
  for i,(r,z) in enumerate(prof):
   vs.append((xy[0]+r*cos(a),xy[1]+r*sin(a),z))
   if i:fs.append((b+i-1,d+i-1,d+i,b+i))
 return mesh(name,vs,fs,mat,smooth)
def ring(name,r,z,w,mat='Bullion',depth=1,n=160,xy=(0,0),steps=10):
 return lathe(name,[(r+w*cos(j*tau/steps),z+w*depth*sin(j*tau/steps)) for j in range(steps+1)],mat,n,xy)
def gem(name,r,z,material,xy=(0,0),n=18,h=.86):
 return lathe(name,[(r*cos(j*pi/10),z+h*r*sin(j*pi/10)) for j in range(6)],material,n,xy)
def shaped(name,coords,cx,cy,prof,material):
 v=[];f=[];n=len(coords)
 for j,(scale,z) in enumerate(prof):
  for i,(x,y) in enumerate(coords):
   v.append((cx+(x-cx)*scale,cy+(y-cy)*scale,z))
   a=j*n+i;b=j*n+(i+1)%n
   if j:f.append((a-n,b-n,b,a))
 return mesh(name,v,f,material)
def disk(name,r,z,material,n=160):
 o=mesh(name,[(0,0,z)]+[(r*cos(i*tau/n),r*sin(i*tau/n),z) for i in range(n)],[(0,i+1,(i+1)%n+1) for i in range(n)],material)
 uv=o.data.uv_layers.new()
 for l in o.data.loops:
  v=o.data.vertices[l.vertex_index].co;uv.data[l.index].uv=(v.x/(2*r)+.5,v.y/(2*r)+.5)
 return o
lathe('Lacquered case',[(0,-.52),(3.1,-.52),(3.26,-.46),(3.315,-.36),(3.315,-.06),(3.25,.012),(2.68,.012),(2.64,-.25),(0,-.3)],'Berry')
for r,z,w,material in [(3.30,-.30,.034,'Bullion'),(3.30,-.19,.04,'HotPink'),(3.28,-.05,.062,'Copper'),(3.235,.018,.098,'Bullion'),(3.224,.106,.017,'Edge'),(3.127,.074,.036,'Copper'),(2.917,.093,.041,'Copper'),(2.867,.121,.053,'Bullion'),(2.815,.122,.021,'Edge')]:
 ring('Turned rim',r,z,w,material)
lathe('Marquee',[(3.19,.045),(3.18,.108),(2.88,.108),(2.88,.02)],'Berry')
ring('Marquee neon',3.042,.107,.022,'HotPink')
for i in range(48):
 a=tau*i/48;x=3.038*sin(a);y=3.038*cos(a)
 ring('Lamp bezel',.103,.118,.026,'Bullion',n=16,xy=(x,y),steps=6)
 gem('Pearl bulb',.092,.131,'Lamp',(x,y),n=16)
g='rotor'
disk('Silk screen',2.847,.061,'Dial',192)
for i in range(16):
 a=tau*(i+.5)/16
 def point(r,d):return (r*sin(a)+d*cos(a),r*cos(a)-d*sin(a))
 coords=[point(.76,-.015),point(.76,.015),point(2.817,.032),point(2.817,-.032)]
 shaped('Divider',coords,*point(1.8,0),[(1,.065),(1,.088),(.83,.115),(.01,.13)],'Bullion')
 x,y=point(2.69,0)
 ring('Peg base',.059,.124,.019,'Copper',n=12,xy=(x,y),steps=6)
 gem('Strike pin',.062,.137,'Edge',(x,y),12,1.35)
g='hub'
lathe('Axle',[(.92,.075),(.93,.18),(.86,.325),(.796,.34),(.65,.35),(.01,.35)],'Copper')
for r,z,w,material in [(.889,.175,.057,'Bullion'),(.832,.255,.029,'Edge'),(.772,.307,.056,'Bullion'),(.714,.332,.024,'Copper'),(.628,.369,.021,'Bullion')]:
 ring('Medallion',r,z,w,material,n=112)
gem('Purple glass',.718,.321,'Enamel',(0,0),96,.17)
for i in range(20):
 a=tau*i/20;gem('Inlay',.024,.374,'Edge',(.756*sin(a),.756*cos(a)),10,.86)
star=[]
for i in range(10):
 a=tau*i/10;r=.554 if i%2==0 else .293
 star.append((-sin(a)*r,cos(a)*r+.014))
shaped('Star bevel',star,0,.014,[(1.05,.432),(1.05,.491),(.946,.53)],'Bullion')
shaped('Lucky star',star,0,.014,[(.946,.53),(0,.705)],'Crown')
g='flipper'
points=[(0,2.597),(.296,3.223),(.246,3.419),(.122,3.519),(-.122,3.519),(-.246,3.419),(-.296,3.223)]
shaped('Ratchet shadow',points,0,3.239,[(1.065,.228),(1.065,.276),(.999,.291)],'Copper')
shaped('Ratchet edge',points,0,3.239,[(1,.292),(1,.36),(.901,.412),(.73,.412),(.701,.369)],'Bullion')
shaped('Ratchet jewel',points,0,3.239,[(.75,.397),(.60,.454),(.01,.53)],'Ruby')
ring('Pin collar',.119,.508,.024,'Bullion',xy=(0,3.273),n=36)
gem('Ratchet pin',.103,.518,'Crown',(0,3.273),32)
# The pointer rotates about its pin and the rotor about the shaft.
for o in groups['flipper'].children:
 for v in o.data.vertices:v.co.y-=3.273
groups['flipper'].location.y=3.318
def light(pos,color,w,h,energy):
 d=bpy.data.lights.new('Softbox','AREA');d.shape='RECTANGLE';d.size=w;d.size_y=h;d.color=color;d.energy=energy*.65
 o=bpy.data.objects.new('Softbox',d);sc.collection.objects.link(o);o.location=pos;o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
light((-4,4,5),(1,.92,.72),4,2,520)
light((4,-1,4),(1,.53,.27),2,3,325)
light((0,5,-1),(.89,.18,.94),6,1,490)
light((2,4,6),(.45,.71,1),2,6,240)
cam=bpy.data.cameras.new('Studio');cam.lens=54
camera=bpy.data.objects.new('Studio',cam);sc.collection.objects.link(camera);sc.camera=camera
camera.location=(0,-1.4,11.45);camera.rotation_euler=(Vector((0,.07,0))-camera.location).to_track_quat('-Z','Y').to_euler()
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA';area.spaces.active.shading.color_type='MATERIAL'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/BigWheel.blend'),compress=True)
# Encode signed positions, normals and triangle indices. UVs follow the printed dial's planar projection.
parts=defaultdict(lambda:[[],[],{}])
for part,par in groups.items():
 for o in par.children:
  m=o.data;m.calc_loop_triangles()
  vs,idx,ref=parts[part,m.materials[0].name]
  for tri in m.loop_triangles:
   for j in tri.loops:
    v=m.vertices[m.loops[j].vertex_index]
    normal=m.corner_normals[j].vector
    key=tuple(round(q*8000) for q in v.co)+tuple(round(q*32000) for q in normal)
    if key not in ref:ref[key]=len(vs);vs.append(key)
    idx.append(ref[key])
metadata=[];data=bytearray()
for (part,m),(vs,idx,_) in parts.items():
 metadata.append([part,m,len(vs),len(idx)])
 for v in vs:data+=struct.pack('<6h',*v)
 data+=struct.pack('<%dH'%len(idx),*idx)
open('art/parts.json','w').write(json.dumps(metadata))
open('art/geometry.bin','wb').write(data)
print('Exported %d indexed mesh groups, %d triangles'%(len(parts),sum(r[-1] for r in metadata)//3))
sc.render.filepath=os.path.abspath('../proof/Blender.png')
bpy.ops.render.render(write_still=True)
