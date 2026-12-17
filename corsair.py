"""Model the expansion badge. Both stages use the untouched art/logo.bin above it."""
from pathlib import Path
src=Path('marque.py').read_text()
exec(compile(src[:src.index('for sign in [1,-1]')],'marque.py','exec'))
root.name='Blacktide | Insignia'
crown.name='Captain seal'
for name,h in [('Cutlass',(.46,.78,.94)),('Midnight',(.012,.023,.084))]:
 m=bpy.data.materials.new(name);m.diffuse_color=(*h,1);mats.append(m)
# A bent double rim and swallowtails. Keep the lettering clear of both seals.
for d in [-1,1]:
 def tail(profile):return [(420+d*x,255+y) for x,y in profile]
 slab('Gilt tail',[tail([(282,-35),(419,-35),(389,11),(421,62),(265,62)])],1,4,-19,19)
 slab('Folds',[tail([(282,-31),(409,-31),(379,11),(410,58),(265,58)])],4,3,-11,14)
 slab('Return',[tail([(281,31),(345,33),(271,61)])],3,3,-4,15)
def arc(w,h):
 return [(420+x,255+y+(.000254*x*x-17)) for x,y in
         [(i,-h) for i in range(-w,w+1,8)]+[(i,h) for i in range(w,-w-1,-8)]]
slab('Gilt surround',[arc(336,55)],2,5,3,24)
slab('Carmine velvet',[arc(328,48)],4,2,10,15)
font=bpy.data.fonts.load(os.path.abspath('art/Anton.ttf'))
curve=bpy.data.curves.new('Inscription','FONT')
curve.font=font;curve.align_x='CENTER';curve.align_y='CENTER';curve.body='BLACKTIDE'
curve.space_character=1.29;curve.extrude=.055;curve.bevel_depth=.009;curve.bevel_resolution=2;curve.resolution_u=5
tmp=add('Letters',curve)
m=bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
bpy.data.objects.remove(tmp,do_unlink=True)
for mat in mats:m.materials.append(mat)
for f in m.polygons:f.material_index=0 if f.normal.z>.7 else 3
for k in [0,1]:
 lo,hi=[fn(v.co[k] for v in m.vertices) for fn in [min,max]]
 for v in m.vertices:v.co[k]=(v.co[k]-(lo+hi)/2)*[4.72,.699][k]/(hi-lo)
for v in m.vertices:
 v.co.x+=.295;v.co.y+=.17-.0254*v.co.x**2;v.co.z+=.215
m.update();add('Blacktide',m,root)
def crest(name,coords,faces,indices,smooth):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata([(-3.02+x*.94,y*.944-.062-.083*x,.37+z*.89) for x,y,z in coords],[],faces)
 for mat in mats:mesh.materials.append(mat)
 for f,ink in zip(mesh.polygons,indices):
  f.material_index=ink;f.use_smooth=smooth
 mesh.update();add(name,mesh,crown)
def roundel(name,x,y,r,z,ink):
 pts=[(x+cos(i*tau/56)*r,y+sin(i*tau/56)*r) for i in range(56)]
 slab(name,[pts],ink,3,z,10)
roundel('Seal',118,262,76,18,2)
roundel('Enamel',118,262,69,23,7)
# Ivory skull sculpt. The smaller crossbones stay on the actual wheel.
n,l=json.load(open('art/captain.json'))['meshes'][0][2:4]
buf=Path('art/captain.bin').read_bytes()
pts=list(struct.iter_unpack('<7h',buf[:n*14]))
faces=list(struct.iter_unpack('<3H',buf[n*14:n*14+l*2]))
# Grow the two connected components with tips below the chin.
bone={i for i,p in enumerate(pts) if p[1]<-14000}
while True:
 size=len(bone)
 for tri in faces:
  if not bone.isdisjoint(tri):bone.update(tri)
 if len(bone)==size:break
faces=[f for f in faces if bone.isdisjoint(f)]
crest('Captain',[(x/14000,y/14000,z/14000) for x,y,z,*_ in pts],faces,
      [{0:1,3:4,8:0,11:1,16:7}[pts[f[0]][6]] for f in faces],True)
shared=Path('skullcraft.py').read_text()
exec(shared[shared.index('def tricorn('):shared.index('def captain(')])
verts,tris,trim=tricorn()
crest('Barbarossa tricorn',[(x,y,z+.027) for x,y,z in verts],tris,[2 if edge else 7 for edge in trim],True)
# Offset red plume and a brass quill above the brim.
slab('Scarlet plume',[[(65,210),(33,211,14,181),(39,190),(17,169),(41,172,61,192),(58,182),(75,199)]],4,2,43,6,crown)
slab('Quill',[[(75,212),(51,185,30,178),(52,184,79,210)]],1,1,47,3,crown)
stone('Hat brooch',121,219,82,10,2)
stone('Sapphire',121,219,89,7,5)
# Brass compass rose on the starboard end.
roundel('Compass',728,262,27,18,2)
roundel('Lapis',728,262,22,23,7)
for j in range(4):
 a=pi*j/2
 slab('Needle',[[(728+cos(a)*x-sin(a)*y,262+sin(a)*x+cos(a)*y) for x,y in [(0,-6),(22,0),(0,6)]]],1,1,31,6)
out=src[src.index('# Separate material indices'):]
out=out.replace('art/logo.bin','art/corsair.bin').replace('BigWheel-Logo.blend\'))','Corsair.blend\'),compress=True)').replace('sc.frame_set(1)','sc.frame_set(1);bpy.ops.file.pack_all()')
out=out.replace('.095*(1-cos(a*2))','.019*(1-cos(a*2))').replace('.245*sin(a),.045+.023*cos(a)', '.12*sin(a),.012*sin(a)')
exec(out)
