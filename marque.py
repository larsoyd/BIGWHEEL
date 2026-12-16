"""Model the crown and each letter from the proportions of the original Big Wheel mark."""
import bpy,math,os,struct,json
from math import sin,cos,pi,tau
from mathutils import Vector
os.chdir(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=10;sc.cycles.max_bounces=4
sc.world=bpy.data.worlds.new("Plum");sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.042,.32,1)
sc.frame_start=1;sc.frame_end=96;sc.render.fps=30
sc.render.resolution_x=1440;sc.render.resolution_y=900;sc.render.resolution_percentage=100
def add(n,d=None,parent=None):
 o=bpy.data.objects.new(n,d);sc.collection.objects.link(o);o.parent=parent;return o
root=add('Big Wheel | Marquee')
crown=add('Crown hinge',None,root)
mats=[]
for name,color in [('Cream enamel',(1,.835,.48)),('Gold foil',(1,.6,.015)),('Polished edge',(1,.38,.01)),('Wine lacquer',(.53,.008,.003)),('Ruby wings',(1,.003,.218)),('Spinel',(.012,.5,1))]:
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=m.diffuse_color;p.inputs['Metallic'].default_value=.31 if not mats else .69;p.inputs['Roughness'].default_value=.19
 mats.append(m)
def poly(path):
 points=[]
 for cmd in path:
  if len(cmd)==2:points.append(cmd);continue
  start=points[-1]
  for j in range(1,11):
   t=j/10
   points.append(tuple((1-t)**2*start[k]+2*(1-t)*t*cmd[k]+t*t*cmd[k+2] for k in range(2)))
 if points[-1]==points[0]:points.pop()
 return points
def slab(name,paths,face,bevel=4,top=18,deep=25,parent=None,back=3):
 d=bpy.data.curves.new(name,'CURVE');d.dimensions='2D';d.fill_mode='BOTH';d.extrude=deep/200
 d.bevel_depth=bevel/100;d.bevel_resolution=4
 for path in paths:
  pts=poly(path)
  spline=d.splines.new('POLY');spline.points.add(len(pts)-1);spline.use_cyclic_u=True
  for q,(x,y) in zip(spline.points,pts):q.co=((x-420)/100,(255-y)/100,0,1)
 obj=add(name,d)
 mesh=bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
 bpy.data.objects.remove(obj,do_unlink=True)
 for m in mats:mesh.materials.append(m)
 for p in mesh.polygons:
  p.material_index=face if p.normal.z>.984 else 2 if p.normal.z>.085 else back
  p.use_smooth=.03<p.normal.z<.99
 for v in mesh.vertices:
  depth=(deep/200+bevel/100-v.co.z)
  v.co.x+=depth*.204;v.co.y-=depth*.38
  v.co.z+=(top-deep/2)/100
 mesh.update()
 return add(name,mesh,parent or root)
def stone(name,x,y,z,r,ix=2):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=14,radius=r/100,location=((x-420)/100,(255-y)/100,z/100))
 o=bpy.context.object;o.parent=crown;o.name=name;o.data.materials.append(mats[ix])
 for p in o.data.polygons:p.use_smooth=True
for sign in [1,-1]:
 for j in range(3):
  a=11+j*22;y=151+44*j
  pts=[(a,y),(a+63,y-17,200,y-22),(181,y+11),(a+106,y+16,a+39,y+23)]
  slab('Wing %d %d'%(j,sign),[[tuple(420+sign*(v-420) if k%2==0 else v for k,v in enumerate(p)) for p in pts]],4,5,-12,16)
slab('BIG / B',[[(158,125),(176,87),(334,35,358,97),(372,140,302,163),(364,175,334,226),(309,271,211,274),(126,283),(180,121)],[(250,116),(302,103,288,133),(278,151,234,157)],[(224,193),(285,181,266,216),(255,234,208,238)]],0,6,20,37)
slab('BIG / I',[[(346,270),(397,104),(429,94,465,99),(416,263)]],0,6,20,37)
slab('BIG / G',[[(684,134),(626,147),(646,102,589,116),(547,124,534,181),(519,242,568,233),(594,232,607,201),(565,202),(584,167),(681,167),(666,262,574,268),(418,274,472,153),(517,66,621,70),(664,71,694,99)]],0,6,20,37)
# The lower line is constructed on a slight arc.
def glyph(letter,x,profile,scale=1):
 outline=[]
 for u,v in profile:
  a=x+scale*u-.265*v
  curve=.00016*(a-422)**2
  outline.append((a,291+v+curve*(.42+.58*v/152)))
 slab('WHEEL / '+letter,[outline],1,5,27,42)
glyph('W',39,[(0,0),(46,0),(57,96),(92,0),(129,0),(155,96),(182,0),(227,0),(172,152),(117,152),(96,78),(67,152),(12,152)],1.024)
glyph('H',289,[(0,0),(46,0),(46,56),(84,56),(84,0),(129,0),(129,152),(84,152),(84,95),(46,95),(46,152),(0,152)])
for x in [442,572]:
 glyph('E',x,[(0,0),(108,0),(108,35),(44,35),(44,57),(100,57),(100,91),(44,91),(44,116),(111,116),(111,152),(0,152)])
glyph('L',706,[(0,0),(52,0),(52,109),(124,109),(124,152),(0,152)])
slab('Royal crest',[[(361,37),(398,57),(425,22),(456,56),(491,36),(478,79),(425,69,374,79)]],1,4,34,13,crown)
slab('Crown band',[[(375,78),(426,68,478,78),(477,88),(426,79,376,88)]],2,2,42,12,crown)
for i,(x,y) in enumerate([(359,36),(425,20),(493,35)]):stone('Finial',x,y,37,11)
stone('Crown sapphire',425,55,40,9,5)
# Separate material indices are retained in the real-time buffer.
verts=[];idx=[];ref={}
bpy.context.view_layer.update()
for o in list(sc.objects):
 if o.type!='MESH':continue
 data=o.data;data.calc_loop_triangles()
 for tri in data.loop_triangles:
  for l in tri.loops:
   pos=o.matrix_world@data.vertices[data.loops[l].vertex_index].co;n=data.corner_normals[l].vector
   key=tuple(round(q*6000) for q in pos)+tuple(round(q*32000) for q in n)+(mats.index(data.materials[tri.material_index])+8*int(o.parent==crown),)
   if key not in ref:ref[key]=len(verts);verts.append(key)
   idx.append(ref[key])
assert len(verts)<65535
print('Marquee',len(verts),len(idx)//3)
open('art/logo.bin','wb').write(struct.pack('<II',len(verts),len(idx))+b''.join(struct.pack('<7h',*k) for k in verts)+struct.pack('<%dH'%len(idx),*idx))
for f in range(1,98,4):
 a=(f-1)*tau/96
 root.rotation_euler=(.075*sin(a*2),.245*sin(a),.045+.023*cos(a))
 root.keyframe_insert(data_path='rotation_euler',frame=f)
 crown.location.y=.095*(1-cos(a*2));crown.keyframe_insert(data_path='location',frame=f)
sc.frame_set(1)
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for xyz,e,size,col in [((-3,4,6),1400,4,(1,.89,.76)),((4,1,6),850,3,(1,.92,.72)),((1,-4,4),950,4,(1,.3,.28)),((0,5,-3),1600,3,(1,.08,.56))]:
 l=bpy.data.lights.new('Softbox','AREA');l.energy=e;l.shape='RECTANGLE';l.size=size;l.size_y=.86;l.color=col
 a=add('Softbox',l);a.location=xyz;aim(a)
cam=add('Hero camera',bpy.data.cameras.new('Hero'));cam.location=(0,0,17);cam.data.type='ORTHO';cam.data.ortho_scale=9.16;sc.camera=cam
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA';a.spaces.active.overlay.show_overlays=False;a.spaces.active.shading.color_type='MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/BigWheel-Logo.blend'))
