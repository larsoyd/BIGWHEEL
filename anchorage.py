"""Import the CC0 source meshes listed in art/Anchorage-CREDITS.md.
blender -b -t 6 --python-exit-code 1 -P anchorage.py -- /path/to/models
Without an argument, bake the saved .blend, including any artist edits.
"""
from pathlib import Path
import bpy,math,struct,json,sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
project=Path(__file__).resolve().parent
scene=project/'art/Anchorage.blend'
# Material flags in harbor.vert, shared between every object on a pivot.
models=['Ship_Large','Environment_House1','Environment_House2','Environment_Cliff1',
 'Environment_PalmTree_1','Environment_PalmTree_2','Prop_Chest_Gold','Prop_Barrel',
 'Prop_Cannon','Environment_Dock','tower-complete-large','flag-high-pennant',
 'rocks-a','Prop_Coins','Enemy_Tentacle','Prop_Bottle_2']
def load(f):
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=str(next(directory.glob(f+'.gl*')).resolve()))
 items=[o for o in bpy.context.selected_objects if o.type=='MESH']
 for o in items:
  m=o.matrix_world.copy();o.parent=None;o.matrix_world=type(m).Identity(4)
  o.modifiers.clear();o.data.transform(m)
  image=next(n.image for material in o.data.materials for n in material.node_tree.nodes if n.type=='TEX_IMAGE')
  w,h=image.size
  image.colorspace_settings.name='Non-Color'
  col=(np.array(image.pixels).reshape(h,w,4)*255+.5).astype(np.uint8)
  me=o.data
  uv=me.uv_layers.active.data
  colors={}
  for face in me.polygons:
   x,y=uv[face.loop_start].uv
   c=''.join('%02x'%a for a in col[int(y*h)%h,int(x*w)%w,:3])
   if 'Window' in me.materials[face.material_index].name:c='window'
   colors.setdefault(c,[]).append(face.index)
  yield o,colors
def finish(f,c,p):
 if c=='window':return 'ffbd59',4
 if f.startswith('tower'):
  if c in ['f96a41','ed6345','d6564d']:return 'ac163d',0
  if p.center.z>6.4 and abs(p.normal.z)<.45 and c in ['8b92af','aeb6da']:return 'efab53',5
  if 4.76<p.center.z<6.47:return '8a8eb4',0
  return ('7c7da1' if p.center.z<3 else 'bbb8c0'),0
 if f.startswith('flag'):
  return ('e21148',2) if p.center.z>2.7 and p.center.x>.06 else ('d99153',5)
 if f.startswith('rocks') or 'Cliff' in f:return ('414577' if p.center.z<1 else '665581'),0
 if c=='75ae33':return ('17b69b' if f.endswith('1') else '29d6a6'),8
 if c=='857b80' and f=='Prop_Barrel':return 'f4a635',5
 if c=='8d5f38' and 'House' in f and p.center.z>3:return 'd4334c',6
 if f=='Ship_Large':
  if c=='3a3739' and p.center.z>9:return 'ed1048',2
  if c in ['8b1e1f','c7c7c7']:return ('c91143' if c=='8b1e1f' else 'ffe0a2'),1
  if c=='a89a6a':return 'ffc556',5
  if c=='885e38':return '7a2f23',6
 if c in ['57412c','5c4034','885e38','8d5f38']:return ('853e2b' if c=='57412c' else 'b45f38'),6
 if c=='e6a945':return 'ffb623',7
 if c=='3a3739':return '282039',5
 if c in ['857b80','828c92','6e7683']:return '96a5ba',5
 if f=='Enemy_Tentacle':return {'a04b7b':'07768f','da71a2':'f69277','e790b1':'ac4689','ff9916':'8e1747'}[c],3
 return c,0
def build():
 bpy.ops.wm.read_factory_settings(use_empty=True)
 palette={}
 for i,f in enumerate(models):
  for o,colors in load(f):
   o['part']=f
   me=o.data
   me.materials.clear()
   for c,ids in colors.items():
    for j in ids:
     p=me.polygons[j]
     color,mode=finish(f,c,p)
     key=color,mode
     if key not in palette:
      m=bpy.data.materials.new(color+' / '+str(mode))
      m.diffuse_color=tuple((v/255)**2.2 for v in bytes.fromhex(color))+(1.,)
      m['mode']=mode;palette[key]=m
     m=palette[key]
     if me.materials.find(m.name)<0:me.materials.append(m)
     p.material_index=me.materials.find(m.name)
   o.location=((i%4)*14,(i//4)*10,0)
   if f=='Ship_Large':
    # Keep the masts and crows' nest. The stock crossbars and furled
    # cloth are separate shells, replaced by moving cloth in harbor.js.
    import bmesh
    bm=bmesh.new();bm.from_mesh(me)
    bmesh.ops.delete(bm,geom=[face for face in bm.faces if me.materials[face.material_index]['mode']==1],context='FACES')
    todo=set(bm.verts);remove=[]
    while todo:
     start=todo.pop();group={start};stack=[start]
     while stack:
      v=stack.pop()
      for edge in v.link_edges:
       w=edge.other_vert(v)
       if w in todo:stack.append(w);todo.remove(w);group.add(w)
     if min(v.co.z for v in group)>3 and max(abs(v.co.y) for v in group)>1.13:remove.extend(group)
    bmesh.ops.delete(bm,geom=remove,context='VERTS')
    bm.to_mesh(me);bm.free()
   me.update()
 bpy.ops.wm.save_as_mainfile(filepath=str(scene),compress=True)

def bake():
 out=bytearray();catalog={}
 # Low-discrepancy hemisphere samples. Integrate contact shade once in
 # Blender, including the dark recesses between the boards and the decks.
 dirs=[Vector((math.cos(i*2.4)*math.sqrt(1-z*z),math.sin(i*2.4)*math.sqrt(1-z*z),z))
       for i in range(20) for z in [(i+.5)/10-1]]
 for name in models:
  objects=[o for o in bpy.context.scene.objects if o.get('part')==name]
  assert objects,name
  verts={};indices=[]
  for o in objects:
   m=o.data;m.calc_loop_triangles()
   bvh=BVHTree.FromPolygons([v.co for v in m.vertices],[p.vertices[:] for p in m.polygons])
   radius=min(1.2,max(o.dimensions)*.29)
   for tri in m.loop_triangles:
    ink=m.materials[tri.material_index]
    mode=ink['mode']
    c=tuple(round(v**(1/2.2)*255) for v in ink.diffuse_color[:3])
    for l in tri.loops:
     p=m.vertices[m.loops[l].vertex_index].co;n=m.corner_normals[l].vector
     key=tuple(round(v*2048) for v in [p.x,p.z,-p.y])+tuple(round(v*127) for v in [n.x,n.z,-n.y])+c+(mode,)
     if key not in verts:
      shade=0
      if mode not in [1,2,4]:
       for d in dirs:
        dot=d.dot(n)
        if dot<.02:continue
        dist=bvh.ray_cast(p+n*.004,d,radius)[3]
        if dist is not None:shade+=dot*(1-dist/radius)
      packed=struct.pack('<3h3b5B',*key,max(64,255-round(34*shade)))
      verts[key]=len(verts)
      out.extend(packed)
     indices.append(verts[key])
  assert 0<len(verts)<65536
  out.extend(struct.pack('<%dH'%len(indices),*indices))
  catalog[name]=[len(verts),len(indices)]
 (project/'art/anchorage.bin').write_bytes(out)
 (project/'art/anchorage.json').write_text(json.dumps(catalog,indent=1)+'\n')
 print(len(out),'bytes',catalog)
if '--' in sys.argv:
 directory=Path(sys.argv[sys.argv.index('--')+1]).resolve()
 build()
else:bpy.ops.wm.open_mainfile(filepath=str(scene))
bake()
