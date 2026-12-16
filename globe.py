"""Create extruded number geometry, an animated globe, and a wheel with physical numerals."""
import bpy,math,os,struct,json
from math import sin,cos,pi,tau
from mathutils import Vector
os.chdir(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=6;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3
sc.frame_start=1;sc.frame_end=60;sc.render.fps=30
sc.world=bpy.data.worlds.new("Night");sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.105,.022,.23,1)
font=bpy.data.fonts.load(os.path.abspath('art/Anton.ttf'))
def material(name,color,met=.5,shine=.2):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=m.diffuse_color;p.inputs['Metallic'].default_value=met;p.inputs['Roughness'].default_value=shine
 return m
yellow=material('18k',(1,.425,.014),.78);white=material('Enamel',(1,.91,.62),.19);red=material('Garnet',(.43,.025,.01))
blue=material('Diamond glass',(.004,.126,.84),.5,.1)
def empty(n,parent=None):
 o=bpy.data.objects.new(n,None);sc.collection.objects.link(o);o.parent=parent;return o
def tag(o,mat,parent):
 o.parent=parent;o.data.materials.append(mat)
 for p in o.data.polygons:p.use_smooth=True
 return o
def sphere(radius,mat,parent):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=72,ring_count=48,radius=radius)
 return tag(bpy.context.object,mat,parent)
def ring(r,z,th,material,parent,name):
 bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=th,major_segments=128,minor_segments=12,location=(0,0,z))
 o=tag(bpy.context.object,material,parent);o.name=name;return o
def type_mesh(letter):
 d=bpy.data.curves.new('Solid '+letter,'FONT')
 d.body=letter;d.align_x='CENTER';d.align_y='CENTER';d.font=font
 d.resolution_u=6;d.extrude=.058;d.bevel_depth=.012;d.bevel_resolution=3
 o=bpy.data.objects.new('Raised '+letter,d);sc.collection.objects.link(o)
 bpy.context.view_layer.update()
 data=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
 bpy.data.objects.remove(o,do_unlink=True)
 center=Vector([(max(v.co[i] for v in data.vertices)+min(v.co[i] for v in data.vertices))*.5 for i in range(3)])
 unit=max(v.co.y for v in data.vertices)-min(v.co.y for v in data.vertices)
 if letter=='+':unit*=1.13
 for v in data.vertices:v.co=(v.co-center)/unit
 data.update();data.materials.append(white);data.materials.append(yellow);data.materials.append(red)
 for poly in data.polygons:poly.material_index=0 if poly.normal.z>.96 else 1 if poly.normal.z>.15 else 2
 data.calc_loop_triangles()
 return data
digits={};metadata=[];out=bytearray()
for char in '0123456789+':
 m=type_mesh(char);digits[char]=m;idx=[];verts=[];ref={}
 for tri in m.loop_triangles:
  for l in tri.loops:
   pos=m.vertices[m.loops[l].vertex_index].co;n=m.corner_normals[l].vector
   key=tuple(round(q*14000) for q in pos)+tuple(round(q*31500) for q in n)
   if key not in ref:ref[key]=len(verts);verts.append(key)
   idx.append(ref[key])
 w=max(v.co[0] for v in m.vertices)*2
 metadata.append([char,w,len(verts),len(idx)])
 out.extend(b''.join(struct.pack('<6h',*k) for k in verts));out.extend(struct.pack('<%dH'%len(idx),*idx))
open('art/numbers.bin','wb').write(out)
json.dump(metadata,open('art/numbers.json','w'))
rig=empty('Suit match')
orb=sphere(1,blue,rig);orb.name='Sapphire globe'
ring(.972,.258,.025,yellow,rig,'Horizon');ring(.823,.569,.018,yellow,rig,'Inner trim')
for j in range(2):
 o=ring(1.195+j*.041,0,.017 if j else .027,yellow,rig,'Orbit')
 for frame in range(61):
  a=tau*frame/60
  o.rotation_euler=(1.03+.23*sin(a),.12*sin(a),a*(1 if j else -1)+.46);o.keyframe_insert(data_path='rotation_euler',frame=1+frame)
for j in range(32):
 a=j*tau/32
 o=sphere(.029,white,rig);o.location=(.915*sin(a),.915*cos(a),.41)
def digit(digit,parent,loc,sx,sy):
 o=bpy.data.objects.new('Numeral '+digit,digits[digit]);sc.collection.objects.link(o);o.parent=parent;o.location=loc;o.scale=(sx,sy,sy)
 return o
x=-.758
for j,(ch,w) in enumerate(zip('+150',[.45,.42,.55,.55])):
 o=digit(ch,rig,(x+w*.37,0,1.05),.715,.685);x+=.749*w+.025
 for frame in range(61):
  t=max(0,min(1,(frame-j*1.95-4)/12))
  o.rotation_euler.y=-pi/2*(1-t)**3;o.scale=(.69*max(.001,t),.672*max(.001,t),.69*max(.001,t));o.location.y=-.327*(1-t)**2-.073
  for prop in ['rotation_euler','scale','location']:o.keyframe_insert(data_path=prop,frame=frame+1)
for frame in range(61):
 t=frame/30;u=min(t/.45,1);scal=(1-((1-u)**3)*cos(u*7))*min(1,(60-frame)/8)
 rig.scale=(max(.001,scal),)*3;rig.rotation_euler.y=-3.48*(1-u)**3+.133*sin(t*4.8);rig.location.y=.15*sin(u*pi)
 for prop in ['scale','rotation_euler','location']:rig.keyframe_insert(data_path=prop,frame=frame+1)
for xy,col in [((-3,4,4),(1,.9,.75)),((4,2,1),(.41,.78,1)),((0,-1,-3),(1,.26,.4))]:
 d=bpy.data.lights.new('Softbox','AREA');d.size=2;d.energy=370;d.color=col
 o=bpy.data.objects.new('Softbox',d);sc.collection.objects.link(o);o.location=xy;o.rotation_euler=(-Vector(xy)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Globe Cam');cam.type='ORTHO';cam.ortho_scale=3.12
o=bpy.data.objects.new('Globe Cam',cam);sc.collection.objects.link(o);o.location.z=6;sc.camera=o
sc.render.resolution_x=sc.render.resolution_y=960;sc.frame_set(21)
for screen in bpy.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA';a.spaces.active.shading.color_type='MATERIAL'
for c,m in digits.items():m.name='Model '+c;m.use_fake_user=True
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/SuitMatch.blend'),compress=True)
