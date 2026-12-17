"""Blacktide's carved, hinged marquee. Build after skullcraft.py."""
from pathlib import Path
src=Path('marque.py').read_text()
exec(compile(src[:src.index('for sign in [1,-1]')],'marque.py','exec'))
root.name='Big Wheel | Blacktide'
crown.name='Captain hinge'
for name,h in [('Cutlass',(.46,.78,.94)),('Obsidian',(.014,.026,.043))]:
 m=bpy.data.materials.new(name);m.diffuse_color=(*h,1);mats.append(m)
mats[3].diffuse_color=(.018,.079,.105,1)
mats[5].diffuse_color=(.012,.61,.57,1)
# Same recognizable hand-cut contours as the casino cabinet.
exec(src[src.index("slab('BIG / B"):src.index("slab('Royal crest'")])
for o in root.children:
 if o.type!='MESH':continue
 upper=o.name.startswith('BIG')
 for v in o.data.vertices:
  v.co.x*=.836 if upper else .96
  v.co.y=v.co.y*(.82 if upper else .86)+(.042 if upper else .28)
  v.co.z+=.39 if upper else .39
# Rounded wooden transom with gilt rim.
shield=[(87,235),(105,136),(226,99),(420,88),(614,99),(735,136),(753,235),(818,253),(795,414),(611,475),(420,489),(219,475),(45,414),(22,253)]
slab('Transom',[shield],2,7,-18,27)
slab('Teal lacquer',[[(420+(x-420)*.977,280+(y-280)*.946) for x,y in shield]],3,4,-8,15)
for d in [-1,1]:
 def mirror(profile):return [(420+d*x,y) for x,y in profile]
 slab('Swept silver blade',[mirror([(163,266),(270,194),(337,104),(384,32),(380,133),(337,221),(240,297)])],6,5,-14,22)
 slab('Fuller',[mirror([(274,201),(346,110),(376,53),(338,157),(298,206)])],5,2,-5,8)
 slab('Basket guard',[mirror([(281,137),(338,164),(382,174),(374,200),(314,183),(267,155)])],1,4,12,14)
 slab('Leather grip',[mirror([(314,190),(350,197),(331,257),(290,247)])],3,4,9,12)
 for y in [205,224,243]:
  x=330-(y-194)*.35
  slab('Wire wrap',[mirror([(x-17,y-7),(x+20,y),(x+17,y+6),(x-20,y-1)])],1,2,19,7)
 slab('Swallowtail',[mirror([(233,407),(390,429),(365,461),(398,505),(246,491)])],4,4,19,18)
# Swept ribbon with a custom bevel and raised type.
border=[(129,405),(420,383),(711,405),(699,497),(420,479),(141,497)]
slab('Scroll edge',[border],2,5,48,12)
slab('Scarlet scroll',[[(420+(x-420)*.977,441+(y-441)*.89) for x,y in border]],4,3,55,10)
font=bpy.data.fonts.load(os.path.abspath('art/Anton.ttf'))
curve=bpy.data.curves.new('Inscription','FONT')
curve.font=font;curve.align_x='CENTER';curve.align_y='CENTER';curve.body='BLACKTIDE'
curve.space_character=1.32;curve.extrude=.048;curve.bevel_depth=.009;curve.bevel_resolution=2;curve.resolution_u=5
tmp=add('Letters',curve)
m=bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(tmp,do_unlink=True)
for mat in mats:m.materials.append(mat)
for f in m.polygons:f.material_index=0 if f.normal.z>.7 else 3
for k in [0,1]:
 lo,hi=[fn(v.co[k] for v in m.vertices) for fn in [min,max]]
 for v in m.vertices:v.co[k]=(v.co[k]-(lo+hi)/2)*[4.76,.606][k]/(hi-lo)
for v in m.vertices:v.co.y-=1.762+.026*v.co.x**2;v.co.z+=.66
m.update();add('Blacktide',m,root)
for x in [164,676]:stone('Gilt pin',x,452,64,8,1)
# Reuse the ivory captain's sculpt and gemwork on a separate hinge.
n,l=json.load(open('art/captain.json'))['meshes'][0][2:4]
buf=Path('art/captain.bin').read_bytes()
pts=list(struct.iter_unpack('<7h',buf[:n*14]))
faces=list(struct.iter_unpack('<3H',buf[n*14:n*14+l*2]))
mesh=bpy.data.meshes.new('Captain')
mesh.from_pydata([(x/14000*1.30,y/14000*1.12+2.19,z/14000*.88+.42) for x,y,z,*_ in pts],[],faces)
for mat in mats:mesh.materials.append(mat)
for f,tri in zip(mesh.polygons,faces):
 f.material_index={0:1,3:4,8:0,11:1,16:7}[pts[tri[0]][6]]
mesh.update();add('Captain',mesh,crown)
def hat(name,points,mat,z):
 slab(name,[[(420+x,231-y) for x,y in points]],mat,3,z,12,crown)
hat('Gold braid',[(-126,265),(-73,262),(-42,285),(0,292),(42,285),(73,262),(126,265),(93,210),(0,222),(-93,210)],1,78)
hat('Tricorn',[(-116,259),(-72,255),(-40,279),(0,285),(40,279),(72,255),(116,259),(90,215),(0,226),(-90,215)],7,85)
hat('Sash',[(-84,217),(0,228),(84,217),(74,206),(0,214),(-74,206)],4,89)
stone('Emerald',420,-20,96,15,5)
# Normals use the evaluated Blender mesh. Buffer layout matches logo.js.
out=src[src.index('# Separate material indices'):]
out=out.replace('art/logo.bin','art/corsair.bin').replace('BigWheel-Logo.blend\'))','Corsair.blend\'),compress=True)').replace('sc.frame_set(1)','sc.frame_set(1);bpy.ops.file.pack_all()')
exec(out)
