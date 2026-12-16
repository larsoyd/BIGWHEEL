"""Model and animate thirty-six individual tabletop prizes in Blender. All dimensions in local units."""
import bpy,math,os,struct,json
from math import sin,cos,pi,tau
from mathutils import Vector,Matrix
from collections import defaultdict
os.chdir(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.frame_start=1;sc.frame_end=48;sc.render.fps=24
sc.render.engine='CYCLES';sc.cycles.samples=6;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3
sc.view_settings.view_transform='Standard'
sc.render.resolution_x=1728;sc.render.resolution_y=1728;sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new("Midnight");sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.042,.009,.108,1)
pal=[('Gold','ffad0c'),('Light gold','ffdf38'),('Copper','aa420a'),('Candy','ed072e'),('Hot pink','ff1589'),('Blue topaz','0096ff'),('Ice','50eaff'),('Violet','9e22ff'),('Ivory','fff1d2'),('Midnight','270839'),('Fire','ff5203'),('Lemon','ffff56'),('Rose gold','ff8365')]
pal.extend([('Emerald','21e547'),('Turquoise','02d5ce'),('Chrome','ccdcff'),('Obsidian','120b23')])
materials=[]
for i,(k,h) in enumerate(pal):
 m=bpy.data.materials.new(k);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');color=tuple((int(h[j:j+2],16)/255)**2.2 for j in (0,2,4))+(1,)
 m.diffuse_color=color;p.inputs['Base Color'].default_value=color;p.inputs['Roughness'].default_value=.215;p.inputs['Metallic'].default_value=.68 if i<3 else .22
 p.inputs['Coat Weight'].default_value=.5;p.inputs['Coat Roughness'].default_value=.16
 if i in (10,11,6):
  p.inputs['Emission Color'].default_value=color;p.inputs['Emission Strength'].default_value=.54
 materials.append(m)
names=['Wild Card','Encore','High Roller','Skeleton Key','Bottoms Up','Opening Act','Final Call','House Edge','Crown Jewel','On Fire','Red Carpet','Blue Ice','Night Shift','Lucky Seven','Loaded Dice','VIP Pass','Quick Change','Sky High']
roots=[];limbs={};motions={}
def anchor(name,parent=None):
 o=bpy.data.objects.new(name,None);coll.objects.link(o);o.parent=parent;o.empty_display_type='PLAIN_AXES';o.empty_display_size=.14;return o
def select(i):
 global coll,G,root
 coll=bpy.data.collections.new('%02d '%(i+1)+names[i]);sc.collection.children.link(coll)
 root=anchor(names[i]);G=root;roots.append(root);limbs[i]=[root]
def limb(name):
 global G
 G=anchor(name,root);limbs[len(roots)-1].append(G);return G
def obj(name,v,f,mat,smooth=False,bev=0,par=None):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();me.materials.append(materials[mat])
 for p in me.polygons:p.use_smooth=smooth
 o=bpy.data.objects.new(name,me);coll.objects.link(o);o.parent=par or G
 if bev:
  m=o.modifiers.new('Soft cut','BEVEL');m.width=bev;m.segments=3;m.harden_normals=True
  m=o.modifiers.new('Face normals','WEIGHTED_NORMAL');m.keep_sharp=True
 return o
def lathe(prof,mat,loc=(0,0,0),n=32,vertical=True,smooth=True,name='Spun'):
 vs=[];fs=[];sz=len(prof)
 for j in range(n):
  a=j*tau/n;b=j*sz;d=(j+1)%n*sz
  for i,(r,z) in enumerate(prof):
   vs.append((r*cos(a),z,-r*sin(a)) if vertical else (r*cos(a),r*sin(a),z))
   if i:fs.append((b+i-1,d+i-1,d+i,b+i))
 o=obj(name,vs,fs,mat,smooth);o.location=loc;return o
def bead(x,y,z,r,mat,scale=(1,1,1),n=16):
 o=lathe([(r*cos(i*pi/10),r*sin(i*pi/10)) for i in range(-5,6)],mat,(x,y,z),n,name='Cabochon')
 o.scale=scale;return o
def ring(r,w,mat,xyz=(0,0,0),vertical=False,n=40):
 return lathe([(r+w*cos(i*tau/10),w*sin(i*tau/10)) for i in range(11)],mat,xyz,n,vertical,name='Rolled edge')
def cylinder(r,th,mat,xyz=(0,0,0),vertical=False,n=48):
 e=min(.035,r*.18,th*.24)
 return lathe([(0,-th/2),(r-e,-th/2),(r,-th/2+e),(r,th/2-e),(r-e,th/2),(0,th/2)],mat,xyz,n,vertical,name='Stamp')
def slab(pts,th,mat,loc=(0,0,0),bev=.028,name='Inlay'):
 if sum(p[0]*q[1]-p[1]*q[0] for p,q in zip(pts,pts[1:]+pts[:1]))<0:pts=pts[::-1]
 n=len(pts);v=[(x,y,z) for z in (-th/2,th/2) for x,y in pts]
 f=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,i+n) for i in range(n)]
 o=obj(name,v,f,mat,bev=bev);o.location=loc;return o
def box(w,h,d,m,loc=(0,0,0),b=.04):return slab([(-w,-h),(w,-h),(w,h),(-w,h)],2*d,m,loc,b,'Chamfered block')
def jewel(pts,rings,m,loc=(0,0,0),name='Brilliant cut'):
 if sum(p[0]*q[1]-p[1]*q[0] for p,q in zip(pts,pts[1:]+pts[:1]))<0:pts=pts[::-1]
 n=len(pts);v=[(x*s,y*s,z) for s,z in rings for x,y in pts];f=[]
 for j in range(len(rings)-1):
  for i in range(n):
   a=n*j+i;b=n*j+(i+1)%n
   f+=[(a,b,b+n),(a,b+n,a+n)]
 f+=[tuple(reversed(range(n))),tuple(range(n*(len(rings)-1),len(v)))]
 o=obj(name,v,f,m);o.location=loc;return o
def xy(n,r):return [(r*sin(i*tau/n),r*cos(i*tau/n)) for i in range(n)]
def shrink(p,s):return [(x*s,y*s) for x,y in p]
star=[((.87 if i%2==0 else .44)*sin(i*pi/5),(.87 if i%2==0 else .44)*cos(i*pi/5)) for i in range(10)]
heart=[(.052*16*sin(a)**3,.051*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))+.107) for a in [tau*i/48 for i in range(48)]]
spade=[(-x,-y+.066) for x,y in heart]
diamond=[(0,.847),(.73,0),(0,-.847),(-.73,0)]
def setgem(p,m):
 slab(p,.16,0,bev=.046,name='Gold setting')
 for d in [1,-1]:
  o=jewel(p,[(.903,.071),(.828,.177),(.59,.248),(.36,.266)],m)
  if d<0:o.rotation_euler.y=pi
# 01. Two independently fanning, two-sided cards.
select(0)
for k in [-1,1]:
 l=limb('Queen' if k<0 else 'Ace')
 box(.436,.609,.049,0,b=.049)
 for side in (-1,1):
  box(.396,.568,.018,8,(0,0,side*.048),.016)
  slab(shrink(heart,.342),.036,3,(0,0,side*.077),.009)
  for sign in (-1,1):
   box(.362,.009,.009,1,(0,.527*sign,side*.072),.007)
   box(.009,.531,.009,1,(.362*sign,0,side*.072),.007)
  for sign in [-1,1]:slab(shrink(heart,.095),.032,3,(.261*sign*k,.436*sign,.072*side),.008)
 motions[l]=lambda a,k=k:((k*(.197+.065*sin(a)),-k*.041,k*.115),(0,.14*sin(a),-k*(.255+.17*sin(a))),(1,1,1))
# 02. Milled coin with inset stars.
select(1);cylinder(.788,.168,0)
for side in [-1,1]:
 ring(.73,.06,1,(0,0,.074*side));ring(.591,.019,2,(0,0,.095*side))
 o=jewel(shrink(star,.64),[(1,.088),(.91,.139),(.01,.201)],1)
 if side<0:o.rotation_euler.y=pi
for d in [-1,1]:
 for j in range(10):
  a=d*(.191+.219*j)
  bead(.642*sin(a),-.642*cos(a),.101,.033,1,(.789,1.76,.735),10).rotation_euler.z=a-d*.918
for i in range(42):
 a=i*tau/42;box(.017,.041,.067,1,(.755*sin(a),.755*cos(a),0),.009).rotation_euler.z=-a
# 03. Cut topaz with staggered triangular facets.
select(2)
v=[];f=[];n=12
for j,(r,y) in enumerate([(.001,-.716),(.874,.183),(.85,.244),(.526,.573)]):
 for i in range(n):
  a=tau*(i+.48*(j==3))/n;v.append((r*cos(a),y,-r*sin(a)))
  if j:
   a=(j-1)*n+i;b=(j-1)*n+(i+1)%n;f.extend([(a,b,b+n),(a,b+n,a+n)])
f.append(tuple(range(36,48)))
o=obj('Twelve cut topaz',v,f,5);o.data.materials.append(materials[6])
for j,p in enumerate(o.data.polygons):p.material_index=int(j%3==1 or j%5==1)
# 04. Clover key.
select(3)
for x,y in [(0,.612),(-.208,.364),(.208,.364)]:ring(.182,.076,0,(x,y,0),n=24)
cylinder(.078,.945,0,(0,-.277,0),True)
for y in (-.69,-.61,-.004,.068):ring(.093,.032,1,(0,y,0),True,n=20)
box(.133,.069,.061,0,(.177,-.663,0),.027);box(.084,.047,.061,0,(.134,-.46,0),.024)
bead(0,.303,.028,.132,4)
# 05. Martini and animated parasol.
select(4)
lathe([(.001,-.731),(.369,-.731),(.357,-.679),(.068,-.57),(.049,-.055),(.705,.417),(.70,.453),(.655,.453),(.001,.057)],1)
lathe([(.001,-.026),(.668,.407),(.644,.424),(.001,.424)],4)
ring(.687,.032,0,(0,.439,0),True)
cylinder(.639,.019,4,(0,.444,0),True)
lim=limb('Cocktail parasol')
cylinder(.018,.582,2,(0,.271,0),True,12)
lathe([(.001,.521),(.38,.477),(.008,.696)],4,n=10,smooth=False)
bead(0,.696,0,.033,1);motions[lim]=lambda a:((.225,.115,.008),(0,a,-.36+.19*sin(2*a)),(1,1,1))
# 06. Star.
select(5);jewel(star,[(.001,-.299),(.96,-.099),(1,.006),(.953,.116),(.001,.347)],0)
# 07. Hotel bell with pendulum.
select(6)
lathe([(.01,.601),(.27,.596),(.418,.48),(.491,.211),(.519,-.109),(.675,-.372),(.688,-.44),(.618,-.46),(.478,-.223),(.35,.25),(.001,.4)],0)
for r,y,w in [(.673,-.411,.055),(.517,-.008,.024),(.393,.491,.024)]:ring(r,w,1,(0,y,0),True)
ring(.119,.053,0,(0,.664,0))
for d in [-1,1]:
 for k in range(2):
  r=.493+k*.141
  for j in range(5):
   a=-.42+.175*j
   o=box(.024,.081,.026,1,(d*(.102+r*cos(a)),.154+r*sin(a),0),.023)
   o.rotation_euler.z=d*a
l=limb('Clapper');cylinder(.039,.573,2,(0,-.259,0),True);bead(0,-.567,0,.182,1)
motions[l]=lambda a:((0,.091,0),(0,0,-.52*sin(a*2-.68)),(1,1,1))
# 08. Poker chip.
select(7);cylinder(.788,.222,4)
for i in range(8):
 a=i*tau/8;box(.103,.144,.123,8,(.634*sin(a),.634*cos(a),0),.022).rotation_euler.z=-a
for d in [-1,1]:
 ring(.533,.038,0,(0,0,.126*d));cylinder(.482,.038,4,(0,0,.114*d))
 ring(.399,.016,12,(0,0,.146*d))
# 09. Crown and its five jewelled arches.
select(8)
lathe([(.595,-.48),(.638,-.48),(.692,-.132),(.665,-.106),(.562,-.467)],0)
bead(0,.05,0,.648,3,(1,.821,1),28)
for r,y in [(.615,-.463),(.68,-.13),(.644,-.29)]:ring(r,.052,0,(0,y,0),True)
for i in range(10):
 a=tau*i/10
 bead(.678*sin(a),-.273,.678*cos(a),.088,7 if i%2 else 1)
 for j in range(7):
  b=pi/2*j/7;r=.66*cos(b)
  bead(r*sin(a),-.064+.61*sin(b),r*cos(a),.064,0,n=10)
bead(0,.56,0,.174,0);jewel(shrink(diamond,.21),[(1,-.1),(1,.1),(.55,.21)],7,(0,.699,0))
# 10. Separate flame tongues.
select(9)
for i,(col,s,h) in enumerate([(3,1,0),(10,.81,.145),(11,.558,.303)]):
 l=limb('Flame layer')
 pts=[(-.54,-.593),(-.696,-.177),(-.59,.257),(-.467,-.018),(-.234,.306),(-.196,.578),(-.26,.851),(.112,.648),(.34,.202),(.535,.41),(.68,-.117),(.538,-.55),(.24,-.747),(-.22,-.747)]
 jewel(shrink(pts,s),[(.79,-.245),(1,0),(.93,.083),(.03,.24)],col)
 motions[l]=lambda a,i=i,h=h:((0,(1-[1,.81,.558][i])*(-.71),h),(0,0,.091*sin(3*a-i)),(1+.033*sin(5*a),1+.069*sin(4*a+i),1))
select(10);setgem(heart,3)
select(11);setgem(diamond,5)
select(12);setgem(spade,7)
slab([(-.105,-.276),(-.29,-.737),(.29,-.737),(.105,-.276)],.28,0,(0,0,.019),.04)
slab([(-.05,-.28),(-.18,-.679),(.18,-.679),(.05,-.28)],.31,7,(0,0,.03),.037)
# 14. Lucky seven. Waterfall highlights run down the spine.
select(13)
p=[(-.649,.693),(-.451,.642),(-.159,.697),(.283,.596),(.542,.698),(.725,.507),(.292,-.268),(.175,-.75),(-.432,-.75),(-.305,-.351),(.141,.269),(-.302,.269),(-.425,.099),(-.711,.099)]
slab(p,.26,0,bev=.057)
for z in [-.148,.148]:slab(shrink(p,.85),.116,3,(0,0,z),.043)
# 15. Die with all 21 pips.
select(14);box(.554,.554,.554,3,b=.127)
for face,(normal,axis) in enumerate([((0,0,1),(1,0,0)),((0,1,0),(1,0,0)),((1,0,0),(0,0,1)),((-1,0,0),(0,0,1)),((0,-1,0),(1,0,0)),((0,0,-1),(1,0,0))]):
 n=Vector(normal);u=Vector(axis);v=n.cross(u);count=face+1
 pips=([(0,0)] if count%2 else [])+([(-1,1),(1,-1)] if count>=2 else [])+([(-1,-1),(1,1)] if count>=4 else [])+([(-1,0),(1,0)] if count==6 else [])
 for x,y in pips:
  px=n*.552+(u*x+v*y)*.291
  bead(*px,.087 if count>1 else .141,8,tuple(.214 if a else 1 for a in n),n=14)
# 16. Ticket with cutouts and two foil strips.
select(15)
p=[(-.871,-.368),(-.7,-.519),(.7,-.519),(.871,-.368),(.871,-.127),(.771,0),(.871,.127),(.871,.368),(.7,.519),(-.7,.519),(-.871,.368),(-.871,.127),(-.771,0),(-.871,-.127)]
slab(p,.103,0,bev=.041)
for k in [-1,1]:
 for j,col in enumerate((2,1,0)):slab(shrink(p,.9-.058*j),.035,col,(0,0,k*(.05+j*.021)),.014)
 slab(shrink(star,.369),.043,1,(0,0,k*.128),.014)
# 17. Bolt.
select(16)
p=[(-.177,.79),(.623,.79),(.09,.183),(.617,.183),(-.51,-.85),(-.214,-.155),(-.665,-.155)]
slab(p,.153,0,bev=.043);slab(shrink(p,.84),.243,1,bev=.035)
# 18. Rocket body, engine and fins.
select(17)
lathe([(.02,-.51),(.218,-.453),(.335,.064),(.292,.385),(.225,.52),(.021,.764)],3)
lathe([(.317,.337),(.278,.49),(.048,.771),(.001,.79)],0)
ring(.312,.032,1,(0,.352,0),True)
for sign in [1,-1]:slab([(x*sign,y) for x,y in [(.16,-.368),(.524,-.617),(.501,-.323),(.256,.018)]],.165,0,bev=.052)
cylinder(.189,.147,2,(0,-.473,0),True)
ring(.177,.048,1,(0,-.522,0),True)
ring(.191,.054,0,(0,.061,.285));bead(0,.061,.28,.174,5,(1,1,.75))
l=limb('Jet exhaust');lathe([(.001,-.53),(.138,-.125),(.118,0),(.001,0)],10,n=16);lathe([(.001,-.369),(.088,-.142),(.069,0)],11,(0,0,.065),n=12)
motions[l]=lambda a:((0,-.531,0),(0,0,.077*sin(a*6)),(1,.74+.21*cos(a*7),1))
# Sculpt the remaining designs from the lower three rows of Relic-Reference.png.
exec(compile(open('vault.py').read(),'vault.py','exec'))
# Animate transform hierarchies. Every loop closes on frame 49.
def pose(i,a):
 sn=sin(a);cs=cos(a)
 x=.193*cos(a);y=.49*sn;z=0;dy=.047*sn;s=1
 if i==0:y=.225*sn
 if i==1:y=a;x=.19+.095*sn
 if i==2:y=a;x=.282+.089*sn
 if i==3:z=-.767+.131*sn;y=.56*cs
 if i==4:x=.195;y=.31*cs
 if i==5:z=-a;x=.254*sin(2*a);y=.27*cs
 if i==6:z=.442*sin(2*a);x=-.369+.129*sn;s=.96
 if i==7:x=.53+.25*cs;z=a;y=.39*sn
 if i==8:y=-a;x=.25+.088*sn
 if i==9:y=.21*sn;s=.922+.034*sin(3*a)
 if i==10:s=.92+.093*(max(0,sin(2*a))**4)+.04*max(0,sin(2*a-1))**4
 if i==11:y=.68*sin(a);z=.1*cs
 if i==12:y=-.67*sn;z=.108*sn
 if i==13:y=.49*cs;z=-.116+.09*sn
 if i==14:y=.572+a;x=.598-a;z=-.12*cos(a);dy=.058*sn;s=.944
 if i==15:z=.29+.13*sn;y=.41*cs;x=.24*sn
 if i==16:y=.32*sn;z=-.051+.108*sin(a*3);s=.914+.08*max(0,sin(a*2))**2
 if i==17:z=-.689+.115*sn;x=.14*cs;y=.148*sn;dy=.115*sn
 if i>=18:
  x=.123*cs;y=.36*sn;z=.063*cs;dy=.048*sn;s=.954
 if i==18:y=.14*sn;x=.042*cs
 if i==21:z=-.06*sn
 if i==23:x=.183;y=.314*sn
 if i==25:z=.226*sin(a)
 if i==27:z=a-.46*sin(2*a);y=.156*sn;s=.931
 if i==29:x=.34+.067*sn;y=3*a;z=-.31+.146*cs
 if i==30:z=-.736+.093*cs;s=.866
 if i==31:y=.175*sn;s=.872
 if i==32:z=.144*sin(a*2)
 if i==33:x=.364+.105*sin(a*4);y=a;z=.112*sn;s=.93+.072*max(0,sin(a*4))**5
 if i==34:y=.145*sn
 if i==35:y=.14*sn;x=.123*cs
 return ((.086*sn if i==17 else 0,dy,0),(x,y,z),(s,s,s))
def origin(i):return Vector(((i%6-2.5)*2.12,(2.5-i//6)*2.12,0))
def keys(o,p,frame):
 o.location,o.rotation_euler,o.scale=p
 for k in ('location','rotation_euler','scale'):o.keyframe_insert(data_path=k,frame=frame)
for j in range(49):
 a=j*tau/48
 for i,o in enumerate(roots):
  loc,rot,s=pose(i,a);keys(o,(origin(i)+Vector(loc),rot,s),j+1)
 for ob,fn in motions.items():keys(ob,fn(a),j+1)
sc.frame_set(1)
def studio():
 for loc,energy,col,size in [((-3,6,6),1100,(1,.86,.61),6),((5,1,6),850,(1,.71,.87),4),((-6,-3,3),720,(.38,.66,1),5),((0,-2,-4),1120,(.92,.17,.43),8)]:
  light=bpy.data.lights.new('Softbox','AREA');light.energy=energy;light.color=col;light.shape='DISK';light.size=size
  o=bpy.data.objects.new('Softbox',light);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
 cam=bpy.data.cameras.new('Gallery');cam.type='ORTHO';cam.ortho_scale=12.78
 o=bpy.data.objects.new('Gallery',cam);sc.collection.objects.link(o);o.location.z=13;sc.camera=o
 for screen in bpy.data.screens:
  for a in screen.areas:
   if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA';a.spaces.active.shading.color_type='MATERIAL'
studio()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/NeonRelics.blend'),compress=True)
# Bake modifiers once. Retain all animated object transforms at 24 fps.
deps=bpy.context.evaluated_depsgraph_get();out=bytearray();store=[]
for i,parts in limbs.items():
 for part in parts:
  v=[];idx=[];unique={}
  for ob in part.children:
   if ob.type!='MESH':continue
   temp=ob.evaluated_get(deps);me=temp.to_mesh();me.calc_loop_triangles()
   mat=ob.matrix_local;nrm=mat.to_3x3().inverted_safe().transposed()
   for tri in me.loop_triangles:
    col=[m.name for m in materials].index(me.materials[me.polygons[tri.polygon_index].material_index].name)
    for l in tri.loops:
     p=mat@me.vertices[me.loops[l].vertex_index].co;n=(nrm@me.corner_normals[l].vector).normalized()
     key=tuple(round(q*14000) for q in p)+tuple(round(q*32000) for q in n)+(col,)
     if key not in unique:unique[key]=len(v);v.append(key)
     idx.append(unique[key])
   temp.to_mesh_clear()
  if not idx:continue
  store.append([i,part.name,len(v),len(idx),[]])
  out.extend(b''.join(struct.pack('<7h',*k) for k in v))
  out.extend(struct.pack('<%dH'%len(idx),*idx))
for j in range(48):
 sc.frame_set(j+1)
 for i,name,n,l,mats in store:
  m=Matrix.Translation(-origin(i))@bpy.data.objects[name].matrix_world
  mats.append([round(x,5) for row in m.transposed() for x in row])
open('art/relics.bin','wb').write(out)
json.dump({'names':names,'pal':[m[1] for m in pal],'meshes':store},open('art/rig.json','w'),separators=(',',':'))
print('Rig:',len(roots),'relics',len(store),'animated parts',len(out),'bytes',flush=True)
