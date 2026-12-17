"""Build Blacktide's nine animated treasures using the common Blender rig exporter.
blender -b -t 4 --python-exit-code 1 -P blacktide.py
"""
from pathlib import Path
source=Path('relics.py').read_text()
exec(compile(source.split('# 01.')[0],'relics.py','exec'))
names=['Doubloon','Dead Man’s Chest','Broadside','True North','Helmsman','Kraken Pearl','Cutlass','Sea Anchor','Red Rum']
unit=(1,1,1)
shared=Path("skullcraft.py").read_text()
exec(shared[shared.index("def tricorn("):shared.index("if __name__")])
def skull(z):
 for item in captain(False):
  item.location=Vector((0,-.041,z)) + Vector((item.location.x*.59,item.location.y*.59,item.location.z*.355))
  item.scale.x*=.59;item.scale.y*=.59;item.scale.z*=.355
 verts,faces,trim=tricorn()
 hat=obj('Barbarossa',[(x*.527,y*.545-.05,z+.02+d*.41) for x,y,d in verts],faces,16,True)
 hat.data.materials.append(materials[0])
 for f,edge in zip(hat.data.polygons,trim):f.material_index=int(edge)
 jewel(shrink(star,.094),[(1,0),(.85,.016),(.05,.06)],1,(0,.225,z+.201))
def studs(r,z,n):
 for i in range(n):
  a=tau*i/n
  bead(r*cos(a),r*sin(a),z,.045,1,n=8)
def compass(r):
 for j in range(8):
  a=j*pi/4
  for d in [-1,1]:
   o=slab([(0,0),(.115*d,.153),(0,r*(.94 if j%2==0 else .65))],.023,2 if d==1 else 0,(0,0,.151),.005)
   o.rotation_euler.z=a
# 1. A milled, two-sided coin with a tricorn and a compass reverse.
select(0)
cylinder(.842,.186,0,n=16)
ring(.775,.065,1,(0,0,.074),n=16)
ring(.756,.055,1,(0,0,-.09),n=16)
for d in (-1,1):
 ring(.569,.026,2,(0,0,d*.101))
 studs(.662,d*.102,16)
skull(.158)
jewel(shrink(star,.575),[(1,0),(.8,.035),(.1,.122)],1,(0,0,-.105)).rotation_euler.y=pi
# 2. Riveted treasure chest with a hinged lid, coins and sapphires.
select(1)
box(.73,.268,.405,2,(0,-.307,0),.07)
for y in [-.53,-.047]:box(.764,.056,.429,0,(0,y,0),.029)
for d in [-1,1]:
 box(.061,.25,.434,0,(d*.534,-.294,0),.019)
 for y in [-.47,-.24,-.09]:bead(.534*d,y,.448,.035,1,n=8)
for i in range(15):
 x=(i%5-2)*.249
 cylinder(.145,.055,1,(x,.02+.079*sin(i*1.27),i//5*.231-.219),True,12)
for j in [-1,0,1]:jewel(xy(7,.151),[(1,0),(.77,.062),(.41,.125)],6 if j else 3,(j*.39,.104+.086*cos(j*2),.188))
slab([(-.14,.127),(.14,.127),(.14,-.08),(0,-.169),(-.14,-.08)],.084,1,(0,-.2,.453))
cylinder(.052,.023,16,(0,-.176,.498),n=14)
box(.024,.052,.013,16,(0,-.233,.499),.009)
l=limb('Hinged lid')
box(.712,.152,.407,3,(0,.126,.404),.089)
for x in [-.537,.537]:box(.066,.181,.428,0,(x,.147,.41),.028)
box(.761,.035,.427,0,(0,-.006,.404),.019)
motions[l]=lambda a:((0,.011,-.414),(-.64-.41*cos(a),0,0),unit)
# 3. A recoiling bored barrel on a red carriage.
select(2)
box(.57,.195,.296,3,(-.065,-.238,0))
for d in [-1,1]:
 for x in [-.406,.326]:
  cylinder(.226,.142,2,(x,-.421,d*.344),n=18)
  ring(.184,.03,0,(x,-.421,d*.416),n=18)
  cylinder(.086,.037,1,(x,-.421,d*.448),n=12)
l=limb('Barrel')
lathe([(0,-.68),(.222,-.574),(.278,-.41),(.208,.628),(.213,.736),(.15,.763),(.152,.41),(0,.348)],16,n=28)
for y,r in [(-.433,.278),(-.238,.261),(.313,.23),(.684,.245)]:
 ring(r,.041,0,(0,y,0),True,24)
bead(0,-.662,0,.11,0)
motions[l]=lambda a:((.07-.18*max(0,sin(a))**10,.151,0),(.28,0,-1.095+.077*sin(a)),unit)
# 4. Compass with a freely swinging needle.
select(3)
cylinder(.727,.216,2,(0,-.07,0))
cylinder(.615,.06,8,(0,-.07,.095))
ring(.664,.079,0,(0,-.07,.077));ring(.56,.018,2,(0,-.07,.13))
ring(.143,.042,0,(0,.77,0),n=20)
l=limb('Rose')
compass(.538);studs(.668,.145,12)
motions[l]=lambda a:((0,-.07,0),(0,0,0),unit)
l=limb('Magnetic needle')
for d in [-1,1]:
 jewel([(0,0),(.101,.062*d),(0,.57*d),(-.101,.062*d)],[(1,0),(.8,.038),(.01,.085)],3 if d==1 else 5,(0,0,0))
bead(0,0,.081,.105,0)
motions[l]=lambda a:((0,-.07,.189),(0,0,.41*sin(a)+.09*sin(3*a)-.24),unit)
# 5. A varnished eight-spoke helm with brass ferrules.
select(4)
ring(.591,.081,2);ring(.534,.018,0,(0,0,.059));ring(.645,.021,0,(0,0,.061))
for i in range(8):
 a=i*pi/4
 for r,w,m,h in [(.363,.05,2,.535),(.708,.081,0,.073),(.81,.071,2,.177),(.898,.088,0,.037)]:
  cylinder(w,h,m,(r*sin(a),r*cos(a),0),True,12).rotation_euler.z=-a
 bead(.59*sin(a),.59*cos(a),.079,.057,1,n=10)
cylinder(.24,.251,0);ring(.191,.034,1,(0,0,.127))
jewel(xy(8,.159),[(1,0),(.88,.096),(.46,.119)],14,(0,0,.134))
# 6. Two tapered arms coil around a pearl, with individually placed suckers.
select(5)
bead(0,-.083,0,.455,16,n=32)
bead(-.16,.132,.37,.089,6)
bead(-.078,.206,.361,.048,8)
for d in [-1,1]:
 l=limb('Tentacle')
 for j in range(17):
  u=j/16;a=.81+3.22*u
  x,y=d*.634*sin(a),-d*.66*cos(a)
  r=.216-.148*u
  bead(x,y,.054,r,14 if d<0 else 13,n=12)
  if j%2==0:
   ring(r*.446,r*.139,1 if d>0 else 6,(x,y,.054+r*.91),n=10)
   bead(x,y,.054+r*.947,r*.327,9,(1,1,.17),8)
 motions[l]=lambda a,d=d:((0,0,0),(0,.173*sin(a+d),d*.18*cos(a)),unit)
# 7. Silver blade, gold basket guard and a ruby pommel.
select(6)
slab([(-.127,-.232),(.117,-.232),(.094,.184),(.01,.52),(-.31,.973),(-.253,.544),(-.232,.194)],.117,15,bev=.022)
slab([(-.119,-.164),(-.091,.255),(-.241,.787),(-.039,.479),(.046,.165),(.071,-.164)],.024,6,(0,0,.063),.01)
box(.081,.247,.083,3,(0,-.499,0))
for i in range(5):ring(.094,.019,2,(0,-.344-.079*i,0),True,12).rotation_euler.z=.22
ring(.238,.053,0,(.1,-.517,0),n=24)
box(.308,.054,.105,0,(0,-.239,0))
bead(0,-.786,0,.108,0);bead(0,-.238,.104,.114,1)
jewel(xy(6,.082),[(1,0),(.6,.046)],3,(0,-.238,.197))
# 8. Flukes and stock with a coiled rope.
select(7)
ring(.147,.065,0,(0,.688,0),n=28)
box(.091,.621,.094,16,(0,-.073,0))
box(.496,.083,.103,16,(0,.344,0))
for d in [-1,1]:
 box(.038,.113,.127,0,(d*.435,.344,0))
 slab([(0,-.856),(.49*d,-.583),(.68*d,-.278),(.80*d,-.323),(.62*d,.071),(.326*d,-.241),(.473*d,-.236),(.36*d,-.431),(0,-.594)],.178,15,bev=.029)
for i in range(24):
 a=i*.73
 bead(.133*sin(a),.221-.036*i,.14*cos(a),.059,0,n=9)
# 9. Corked bottle with a separate swinging wax seal.
select(8)
lathe([(0,-.68),(.477,-.68),(.576,-.58),(.629,-.23),(.554,.093),(.204,.403),(.183,.591),(.243,.637),(.227,.72),(0,.72)],2,n=12,smooth=False)
for r,y in [(.204,.478),(.247,.651),(.563,-.558),(.592,.014)]:
 ring(r,.042,0,(0,y,0),True,24)
cylinder(.153,.192,0,(0,.787,0),True,12)
l=limb('Wax seal')
for d in [-1,1]:box(.022,.214,.021,1,(d*.078,-.113,-.18),.012).rotation_euler.x=-1.03
cylinder(.233,.073,3);ring(.192,.019,0,(0,0,.041))
jewel(shrink(star,.178),[(1,0),(.75,.041),(.08,.085)],1,(0,0,.047))
motions[l]=lambda a:((.089*sin(a),.043,.613),(0,0,.191*sin(a)),unit)
def origin(i):return Vector(((i%3-1)*2.13,(1-i//3)*2.13,0))
def pose(i,a):
 x,y,z=.162+.09*cos(a),.29*sin(a),.061*sin(a)
 if i==0:y=a
 if i==1:x=.198;y=-.217+.265*sin(a)
 if i==2:y=-.49+.191*sin(a)
 if i==4:z=a+.13*sin(3*a)
 if i==6:z=-.81+.142*sin(2*a)
 if i==7:z=-.24+.223*cos(a)
 if i==8:z=.177+.161*cos(a)
 return ((0,.031*sin(a),0),(x,y,z),(.92,)*3)
anim=source[source.index('def keys('):].replace('12.78','6.39').replace('NeonRelics.blend','Blacktide.blend')
anim=anim.replace('art/relics.bin','art/treasures.bin').replace('art/rig.json','art/treasures.json')
exec(compile(anim,'treasure_export','exec'))
