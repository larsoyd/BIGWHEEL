"""Blender 4.3. Build the secret prizes and pair artifacts separately from the draft pool.
Run blender -b -t 4 --python-exit-code 1 -P artifacts.py from the repository root.
Uses the same meshes, normals, materials and pose format as relics.py.
"""
from pathlib import Path
source=Path('relics.py').read_text()
exec(compile(source.split('# 01.')[0],'relics.py','exec'))
exec(compile('def arc('+Path('vault.py').read_text().split('def arc(')[1].split('# 19 Orbiting')[0],'vault.py','exec'))
names=['Nudge','Spin','Reroll','Skeleton Crew','Black Hole','Supernova','Showtime','Arc Flash','Aurora']
def fixed(a):return (1,1,1)
def swing(o,x=0,y=0,z=0,amount=.1):
 motions[o]=lambda a:((x,y,z),(0,.17*sin(a),amount*sin(2*a)),fixed(a))
def band(r,w,a,b,m,z=0):
 n=26
 p=[((r+s*w)*cos(a+(b-a)*j/n),(r+s*w)*sin(a+(b-a)*j/n)) for s in [1,-1] for j in (range(n+1) if s==1 else range(n,-1,-1))]
 slab(p,.086,m,(0,0,z),.015)
def arrow(r,a,m,z):
 x=r*cos(a);y=r*sin(a)
 p=[(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)) for u,v in [(-.18,.095),(.18,.095),(0,-.21)]]
 slab(p,.125,m,(0,0,z),.028)
def sun(n,inner,outer,phi=0):
 return [(r*sin(phi+j*pi/n),r*cos(phi+j*pi/n)) for j in range(2*n) for r in [inner if j%2 else outer]]
def cab(r,m,x,y,z):
 cylinder(r*1.14,.05,0,(x,y,z),n=16)
 gem(x,y,z+.035,r,m)
def captain_relief(loc,scale):
 # Use the wheel's actual carving without its crossbones. Keep the ivory
 # on its own part so the gold mount can still use the metallic shader.
 global G
 shared=Path('skullcraft.py').read_text()
 exec(shared[shared.index('def tricorn('):shared.index('if __name__')],globals())
 mount=G
 head=limb('Captain relief')
 head.location=loc;head.scale=scale
 captain(False)
 G=mount
 verts,faces,trim=tricorn()
 brim=obj('Barbarossa tricorn',[(x,y,z+.027) for x,y,z in verts],faces,16,True)
 brim.data.materials.append(materials[0])
 for f,edge in zip(brim.data.polygons,trim):f.material_index=int(edge)
 pin=jewel(shrink(star,.118),[(1,0),(.85,.026),(.05,.082)],1,(0,.53,.442))
 for item in (brim,pin):item.matrix_basis=head.matrix_basis @ item.matrix_basis
def stand(y,w):
 cylinder(.77*w,.105,0,(0,y,0),True,36)
 cylinder(.73*w,.09,3,(0,y+.079,0),True,36)
 cylinder(.72*w,.055,1,(0,y+.137,0),True,36)
# Two independent nudge strokes in gold with faceted mint inlays.
select(0)
for sign in (-1,1):
 l=limb('Mint chevron')
 shape=[(-.46,0),(.073,.655),(.49,.655),(-.027,0),(.49,-.655),(.073,-.655)]
 slab(shape,.22,0,bev=.05)
 inside=[(-.34,0),(.114,.557),(.295,.557),(-.14,0),(.295,-.557),(.114,-.557)]
 slab(inside,.065,14,(0,0,.135),.019)
 for d in [-1,1]:
  slab([(-.34,0),(-.14,0),(.295,.557*d),(.114,.557*d)],.028,13 if d<0 else 14,(0,0,.177),.009)
  cab(.076,3,.179,.505*d,.193)
 motions[l]=lambda a,s=sign:((s*.348-.058*sin(2*a+s*.73),0,-.03*s),(0,-.25+.15*cos(a),0),(.96,1-.078*s,1))
# Wheel and arrow rotate around their own axle. Base stays planted.
select(1)
stand(-.80,.72)
cylinder(.16,.27,0,(0,-.61,0),True)
band(.799,.059,.57,2.69,0,.13);arrow(.799,.56,1,.136)
l=limb('Prize wheel drum')
cylinder(.649,.19,2,n=48);ring(.625,.052,0,(0,0,.096))
for j in range(8):
 a=j*pi/4
 p=[(0,0)]+[(.59*cos(a+.785*k/6),.59*sin(a+.785*k/6)) for k in range(7)]
 slab(p,.045,[5,14][j%2],(0,0,.11),.012)
 o=box(.302,.018,.018,0,(.305*cos(a),.305*sin(a),.15),.008);o.rotation_euler.z=a
 bead(.618*cos(a),.618*sin(a),.157,.075,1,n=10)
 bead(.618*cos(a),.618*sin(a),.192,.052,8,n=10)
cylinder(.211,.10,0,(0,0,.19));ring(.204,.019,1,(0,0,.23))
jewel(shrink(star,.198),[(1,0),(.84,.042),(.1,.092)],1,(0,0,.245))
motions[l]=lambda a:((0,0,0),(0,0,-a+.37*sin(a)),fixed(a))
# Two real rounded dice with inset pip clusters on all six faces.
select(2)
band(.78,.05,-2.58,-1.22,0,.51);arrow(.78,-2.61,1,.525)
ring(.853,.028,0,(0,0,-.17),True).rotation_euler=(.55,0,.46)
for sign in (-1,1):
 l=limb('Violet die' if sign==1 else 'Ivory die')
 box(.35,.35,.35,7 if sign==1 else 8,b=.089)
 for axis in range(3):
  for face in [-1,1]:
   count=[3,5,2][axis];count=count if face==1 else 7-count
   pattern=([(-1,-1),(1,1)] if count>=2 else [])+([(-1,1),(1,-1)] if count>=4 else [])+([(0,0)] if count%2 else [])+([(1,0),(-1,0)] if count==6 else [])
   for u,v in pattern:
    pos=[0.,0.,0.];pos[axis]=.35*face;pos[(axis+1)%3]=u*.164;pos[(axis+2)%3]=v*.164
    o=cylinder(.059,.025,1 if sign==1 else 2,pos,n=12)
    o.rotation_euler=(pi/2 if axis==1 else 0,pi/2 if axis==0 else 0,0)
 motions[l]=lambda a,s=sign:((s*.319,-s*.251+.065*sin(2*a+s),s*.224),(.4+s*.43*sin(a),-.53+s*a,-s*.25+.13*cos(a)),fixed(a))
# A brass helm rotates behind the fixed face and hat.
select(3)
cylinder(.563,.104,16,(0,0,-.102))
captain_relief((0,-.061,.114),(.86,.86,.75))
l=limb('Eight spoke helm');ring(.654,.065,0)
ring(.59,.021,1)
for j in range(8):
 a=j*pi/4
 o=box(.053,.406,.064,0,(.45*sin(a),.45*cos(a),0),.027);o.rotation_euler.z=-a
 bead(.834*sin(a),.834*cos(a),0,.089,1,n=12)
 bead(.645*sin(a),.645*cos(a),.07,.045,2,n=10)
motions[l]=lambda a:((0,0,-.21),(0,0,a),fixed(a))
# An inclined accretion disc and three orbiting brass-set moons.
select(4)
bead(0,0,0,.435,16,n=32)
ring(.42,.026,4)
l=limb('Accretion disc')
for r,w,m in [(.49,.045,8),(.56,.048,4),(.62,.024,3),(.69,.055,7),(.78,.041,4),(.846,.038,0)]:
 ring(r,w,m,vertical=True,n=48)
motions[l]=lambda a:((0,0,0),(.31+.083*sin(a*2),a,.52+.124*cos(a)),fixed(a))
l=limb('Satellites')
ring(.753,.011,0)
for j in range(3):
 a=j*tau/3
 cab(.078,7,.753*cos(a),.753*sin(a),0)
motions[l]=lambda a:((0,0,.043),(.43,0,a),fixed(a))
# Supernova has counter-rotating eight point gold and ruby stars.
select(5)
ring(.70,.022,0,(0,0,-.04))
for i in range(2):
 l=limb('Corona' if i==0 else 'Ruby star')
 for scale,m,z in ([(.93,0,0),(.756,8,.057)] if i==0 else [(.48,2,0),(.445,3,.044)]):
  jewel(sun(8,.55*scale,scale),[(1,0),(.93,.04),(.67,.105),(.07,.189)],m,(0,0,z))
 motions[l]=lambda a,i=i:((0,0,.187*i),(0,0,a*(1 if i else -1)),(1+.065*sin(3*a+i),)*3)
# Curtain, art deco proscenium and a suspended, swinging star.
select(6)
stand(-.735,1.06)
box(.62,.477,.133,9,(0,-.09,0))
cylinder(.625,.23,9,(0,.077,0))
for d in [-1,1]:
 for j in range(4):
  bead(d*(.5-.105*j),.322,.133,.21,3,(1,1,.38),12)
  bead(d*(.45+.045*j),-.039,.162,.133,3,(.93,4.17,.78),12)
 box(.065,.367,.12,0,(d*.665,-.25,.15),.03)
 for j in range(4):bead(d*.668,-.48+.156*j,.278,.047,11,n=10)
arc(0,.088,.156,.664,.073,0,pi,0)
for i in range(13):
 a=i*pi/12
 bead(.665*cos(a),.088+.665*sin(a),.235,.047,11,n=10)
cab(.112,3,0,.746,.293)
l=limb('Showtime pendant')
box(.014,.174,.02,0,(0,-.131,.018),.007)
jewel(shrink(star,.306),[(1,0),(.84,.048),(.08,.129)],1,(0,-.466,.035))
motions[l]=lambda a:((0,.438,.269),(0,.42*sin(a),.34*sin(2*a)),fixed(a))
# Twin coils, turning current and a strobing enamel lightning bolt.
select(7)
stand(-.691,1.08)
for d in (-1,1):
 x=d*.469
 cylinder(.178,.883,5,(x,-.011,0),True,20)
 for y in [-.47,.412]:cylinder(.243,.102,0,(x,y,0),True,24)
 for y in [-.358,-.203,-.048,.107,.262]:
  ring(.19,.029,6,(x,y,0),True,20).rotation_euler.z=.17
 bead(x,.584,0,.153,0,n=18)
cab(.122,3,0,-.528,.735)
l=limb('Discharge');bolt(0,0,0,.54)
motions[l]=lambda a:((0,.032,.286),(0,.42*sin(3*a),-.064*sin(4*a)),(.86+.15*cos(5*a),)*3)
l=limb('Arc')
for j in range(6):
 box(.079,.014,.025,6,((j-2.5)*.13,0,0),.007).rotation_euler.z=.47*(-1)**j
motions[l]=lambda a:((0,.597+.028*sin(a*4),0),(a*4,0,0),fixed(a))
# A cutaway globe with ridged peaks, luminous aurora and a cut emerald.
select(8)
stand(-.749,.96)
bead(0,.073,0,.726,9,(1,1,.43),32)
ring(.738,.042,15,(0,.073,0),n=48)
for d in [-1,1]:
 x=.244*d
 slab([(-.394,-.244),(.394,-.244),(0,.208)],.105,7,(x,-.28-.044*d,.256),.009)
 slab([(-.133,.057),(0,.21),(.133,.057),(.054,.088),(.022,.04),(-.04,.091)],.025,8,(x,-.28-.044*d,.325),.008)
for x,y in [(-.48,.282),(-.14,.601),(.36,.526),(.473,.007)]:
 slab(sun(4,.018,.078),.03,11,(x,y,.316),.007)
cab(.126,14,0,-.589,.718)
for d in (-1,1):
 l=limb('North lights')
 for j in range(11):
  u=j/10
  h=.086+.055*cos(u*6)
  box(.039,h,.035,[6,14,13][min(2,j//4)],((u-.5)*.705,.125*sin(6*u+.7)+u*.275,0),.014)
 motions[l]=lambda a,d=d:((d*.125,.089+.154*d+.033*cos(2*a+d),.344),(.086*cos(a),.22*sin(a+d),.177+.09*sin(a+d)),fixed(a))
def origin(i):return Vector(((i%3-1)*2.13,(1-i//3)*2.13,0))
def pose(i,a):
 x,y,z,dy=.096*cos(a),.235*sin(a),.04*sin(a),.037*sin(a)
 if i==0:y+=.057
 if i==2:x=.055*cos(a)
 if i==4:x=.073*sin(a);y=.18*cos(a)
 if i in [1,6,7,8]:x=.166+.058*sin(a);y=.29*sin(a)
 return ((0,dy,0),(x,y,z),(.955,)*3)
# Use the original authoring pipeline's keyframe and modifier exporter.
anim=source[source.index('def keys('):]
anim=anim.replace('12.78','6.39').replace('NeonRelics.blend','NeonArtifacts.blend')
anim=anim.replace('art/relics.bin','art/artifacts.bin').replace('art/rig.json','art/artifacts.json')
exec(compile(anim,'artifact_export','exec'))
