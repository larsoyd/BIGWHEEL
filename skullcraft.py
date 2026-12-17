"""Build the captain and four raised suit pips in Blender.
Run blender -b -t 4 --python-exit-code 1 -P skullcraft.py from the project root.
"""
from pathlib import Path
source=Path('relics.py').read_text()
exec(compile(source.split('# 01.')[0],'relics.py','exec'))
def tricorn():
 # The crown, upturned brim and edge braid are one continuous CC0 hat.
 verts=[];faces=[];trim=[]
 for line in Path('art/Barbarossa-Hat.obj').read_text().splitlines():
  if line.startswith('v '):verts.append(tuple(map(float,line.split()[1:])))
  if line.startswith('g '):gold=line=='g piping'
  if line.startswith('f '):
   faces.append(tuple(int(k)-1 for k in line.split()[1:]));trim.append(gold)
 return verts,faces,trim
def captain(bones=True):
 # Untextured CC0 source, already Y-up. Separate material for the deep
 # socket walls so the eyes still read when the cabinet turns into the key.
 pts=[];parts=[];models=[]
 for row in Path('art/Quaternius-Skull.obj').read_text().splitlines():
  if row.startswith('v '):pts.append(Vector(tuple(map(float,row.split()[1:]))))
  if row.startswith('o '):parts.append([])
  if row.startswith('f '):parts[-1].append(tuple(int(k)-1 for k in row.split()[1:]))
 for i,faces in enumerate(parts):
  if i!=2 and not bones:continue
  ids=sorted({j for f in faces for j in f});flip={j:k for k,j in enumerate(ids)}
  verts=[]
  for j in ids:
   x,y,z=pts[j]
   if i==2:verts.append((x*5.21,(y-.358)*4.37,z*3.15))
   else:verts.append((x*3.26,(y-.164)*2.44-.72,z*2.74-.12))
  o=obj('Carved ivory' if i==2 else 'Crossbone',verts,[tuple(flip[j] for j in f) for f in faces],8,True)
  models.append(o)
  if i==2:
   o.data.materials.append(materials[16])
   for f in o.data.polygons:
    x,y,z=f.center;x=abs(x)
    orbit=((x-.252)/.162)**2+((y+.055)/.131)**2
    nostril=(x/.118)**2+((y+.323)/.083)**2
    if .122<z<.334 and (orbit<1.12 or nostril<1.1):
     f.material_index=1;f.use_smooth=False
 for d in [-1,1]:
  models.append(bead(.254*d,-.055,.283,.102,16,(1.48,1.12,.51)))
  models.append(bead(.254*d,-.051,.337,.062,3,(1.07,.97,.58)))
  models.append(bead(.244*d,-.033,.367,.034,11,(1,.86,.46),10))
  # Sharp brow over the socket, overhanging cheekbones.
  models.append(slab([(x*d,y) for x,y in [(.046,-.016),(.128,-.015),(.414,.101),(.474,.19),(.257,.172),(.082,.093)]],.08,8,(0,0,.324),.027))
  for j in [0,1]:
   models.append(box(.054,.083 if j==0 else .072,.062,8,(d*(.067+j*.128),-.526+j*.047,.357-j*.047),.025))
 models.append(slab([(0,-.225),(.095,-.364),(0,-.334),(-.095,-.364)],.04,16,(0,0,.382),.012))
 models.append(ring(.103,.029,0,(.492,-.332,.163),n=16))
 return models
if __name__=='__main__':
 names=['Captain','Heart','Diamond','Spade','Star']
 select(0);captain()
 for j,profile in enumerate([heart,diamond,[(-.30,-.79),(-.112,-.362),(-.39,-.48),(-.713,-.434),(-.886,-.171),(-.812,.193),(0,.945),(.812,.193),(.886,-.171),(.713,-.434),(.39,-.48),(.112,-.362),(.30,-.79)],star]):
  select(j+1)
  slab(profile,.145,2,bev=.049)
  jewel(shrink(profile,.956),[(1,.072),(.857,.15),(.72,.21)],1)
  slab(shrink(profile,.78),.082,8,(0,0,.21),.025)
 def origin(i):return Vector(((i%3-1)*2.34,(1-i//3)*2.61,0))
 def pose(i,a):return ((0,0,0),(.075*sin(a*2),.21*sin(a),0),(1,1,1))
 anim=source[source.index('def keys('):].replace('12.78','7.25').replace('NeonRelics.blend','Captain.blend')
 anim=anim.replace('art/relics.bin','art/captain.bin').replace('art/rig.json','art/captain.json')
 exec(compile(anim,'captain_export','exec'))
