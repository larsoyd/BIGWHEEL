"""Model the promenade and the cabinet. Blender 4.3. Local X/Y are the face of the cabinet."""
import bpy,math,random,os,struct,json
from math import sin,cos,pi,tau
from mathutils import Vector
os.chdir(os.path.dirname(os.path.abspath(__file__)))
random.seed(10093);u=random.uniform;choice=random.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
palette='d78b2b ffe092 734018 083b3d 061b23 fce5bc ad0b26 167573 391832 231833 ff4673 32e8ff ffb22a fff1ac 2b0d39 862c78 1d5560 199ad4 863bb2 e19117 101325 133051 321245 432455 072735 336282 6e2739 ff891f d4519d'.split()
materials=[]
for i,h in enumerate(palette):
 m=bpy.data.materials.new(('Brass','Champagne','Bronze','Enamel','Onyx','Ivory','Ruby','Jade')[i] if i<8 else 'Tint '+str(i))
 m.use_nodes=True;col=[(int(h[j:j+2],16)/255)**2.2 for j in (0,2,4)]+[1]
 m.diffuse_color=col;mat=m.node_tree.nodes.get('Principled BSDF');mat.inputs['Base Color'].default_value=col
 mat.inputs['Metallic'].default_value=.81 if i<3 else .22;mat.inputs['Roughness'].default_value=.216
 if i in (10,11,12,13,27,28):
  mat.inputs['Emission Color'].default_value=col;mat.inputs['Emission Strength'].default_value=3
 materials.append(m)
from collections import defaultdict
groups=defaultdict(list);objects={};views={};folder='art'
def start(name,w,h):
 global key
 key=name;views[name]=(w,h)
def mesh(v,f,m):
 groups[key].append((v,f,m))
def strip(a,b):return [(j,(j+1)%a,(j+1)%a+b,j+b) for j in range(a)]
def plate(pts,z,d,m,b=0):
 n=len(pts)
 cx=sum(p[0] for p in pts)/n;cy=sum(p[1] for p in pts)/n
 w=max(max(x for x,y in pts)-cx,.0001);h=max(max(y for x,y in pts)-cy,.0001)
 v=[(x,y,Z) for Z in [z-d,z-b] for x,y in pts];f=[tuple(range(n-1,-1,-1))]+strip(n,n)
 if b:
  v.extend((cx+(x-cx)*(1-b/w),cy+(y-cy)*(1-b/h),z) for x,y in pts)
  f+=[tuple(j+n for j in p) for p in strip(n,n)]
 f.append(tuple(range(len(v)-n,len(v))))
 mesh(v,f,m)
def pl(x,y,z,w,h,d,m,c=0,b=0,a=0):
 w*=.5;h*=.5;c=min(c,w*.93,h*.93)
 pts=[(-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),(w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c)] if c else [(-w,-h),(w,-h),(w,h),(-w,h)]
 plate([(x+p*cos(a)-q*sin(a),y+p*sin(a)+q*cos(a)) for p,q in pts],z,d,m,b)
def disk(x,y,z,r,d,m,b=0,n=48,sy=1):
 plate([(x+r*cos(a*tau/n),y+sy*r*sin(a*tau/n)) for a in range(n)],z,d,m,b)
def bar(a,b,z,w,m,bv=0):
 x,y=a;X,Y=b;pl((x+X)/2,(y+Y)/2,z,math.hypot(X-x,Y-y),w,max(w,.021),m,0,bv,math.atan2(Y-y,X-x))
def diamond(x,y,z,r,m):
 for j in range(4):
  a=j*pi*.5
  mesh([(x,y,z+r*.61),(x+r*cos(a),y+r*sin(a),z),(x-r*sin(a),y+r*cos(a),z)],[(0,1,2)],m)
def rivet(x,y,z,r=.047):
 disk(x,y,z,r*1.17,.029,2,.009,14);disk(x,y,z+.016,r,.03,1,r*.48,14);pl(x,y,z+.019,r*1.127,r*.18,.01,2,a=.63)
def surround(w,h,c,m=3):
 for i,(k,col,b) in enumerate([(0,2,.028),(.054,0,.026),(.095,1,.022),(.143,2,.014),(.189,m,.021)]):
  pl(0,0,i*.029,w-k,h-k,.066,col,c-k*.3,b)
def stepped(x,y,z,d,m):
 for j in range(4):
  pl(x+d*j*.046,y,z+.01*j,.058,.607-j*.096,.067,m if j%2==0 else 0,.012,.014)
def card(rank):
 back=rank<0;col=3 if back else [16,17,18,19][rank]
 start('back' if back else 'foil'+str(rank),3,4.62)
 surround(2.98,4.59,.138,3 if back else 5)
 for d in [-1,1]:
  pl(1.307*d,0,.137,.021,4.127,.018,0)
  pl(0,2.067*d,.14,2.62,.023,.02,0)
  for e in [-1,1]:
   plate([(d*1.339,e*2.114),(d*.987,e*2.114),(d*1.339,e*1.765)],.154,.019,col,.02)
   diamond(1.231*d,1.992*e,.176,.082,0)
   diamond(1.231*d,1.992*e,.202,.048,6)
 if back:
  for i in range(40):
   a=tau*i/40;r=min(1.26/max(.001,abs(cos(a))),2.01/max(.001,abs(sin(a))))
   if a%pi>0:r=min(r,2.98/(abs(cos(a))+abs(sin(a))))
   bar((.58*cos(a),.58*sin(a)),(r*cos(a),r*sin(a)),.154,.016 if i%2 else .032,0,.005)
  for d in [-1,1]:
   for i in range(-3,4):
    pl(.101*i,d*(1.9-.154*abs(i))*.51,.198,.087,1.89-.152*abs(i),.068,0 if i%2 else 1,.018,.02)
  for j,(r,c) in enumerate([(.845,2),(.812,1),(.771,0),(.72,2),(.656,1),(.632,3)]):disk(0,0,.222+.034*j,r,.048,c,.021,72)
  for j in range(64):
   a=j*tau/64;disk(.693*cos(a),.693*sin(a),.373,.017,.024,1,.01,8)
  for j in range(10):
   def edge(k):
    ang=pi/2+k*tau/10;rad=.24 if k%2 else .531
    return (cos(ang)*rad,sin(ang)*rad-.025,.421)
   mesh([(0,0,.68),edge(j),edge(j+1)],[(0,1,2)],j%2)
  for d in [-1,1]:
   for j in range(7):
    a=j*.167-.021
    pl(.529*d*sin(a),-.545*cos(a),.421,.11,.041,.028,1,.02,.012,d*(.63+a))
 else:
  pl(0,.719,.136,2.647,2.646,.024,col,.188)
  for d in [-1,1]:
   stepped(d*1.174,.485,.18,-d,1)
   for e in [-1,1]:
    bar((d*.583,.57),(d*1.25,.57+e*.93),.16,.025,1,.008)
    diamond(1.204*d,.57+e*.888,.172,.07,0)
  for j,(r,m) in enumerate([(1.117,2),(1.082,0),(1.017,1),(.984,2),(.944,4),(.887,col)]):
   disk(0,.51,.167+.027*j,r,.046,m,.029,80)
  for j in range(36):
   a=tau*j/36
   bar((.11*cos(a),.51+.11*sin(a)),(.878*cos(a),.51+.878*sin(a)),.312,.014,0)
   diamond(1.048*cos(a),.51+1.048*sin(a),.231,.023,1)
  pl(0,1.839,.236,1.994,.463,.063,0,.11,.022);pl(0,1.839,.25,1.896,.379,.029,4,.09)
  for d in [-1,1]:pl(.57*d,-1.158,.183,.999,.018,.017,2)
  diamond(0,-1.158,.183,.047,6);diamond(0,-2.066,.18,.087,0)
def cabinet():
 for r in [-1,0,1,2,3]:card(r)
 start('scorecase',4.24,4.16)
 surround(4.187,4.07,.338)
 for d in [-1,1]:
  for e in [-1,1]:rivet(1.772*d,1.708*e,.164,.073)
  stepped(1.932*d,.385,.173,-d,1)
  pl(0,d*1.864,.158,3,.023,.016,0)
 for j,(w,h,m,b) in enumerate([(3.66,1.184,2,.035),(3.568,1.12,1,.035),(3.489,1.036,4,.04),(3.34,.922,5,.052)]):
  pl(0,.665,.144+.034*j,w,h,.067,m,.098,b)
 for j in range(7):
  x=(j-3)*.466
  for k in range(12):
   a=(k/12-.5)*1.76
   pl(x,.665+.536*sin(a+.074),.258+.36*(cos(a+.074)-.664),.448,.077*cos(a+.074),.108,5)
 for d in [-1,1]:
  pl(0,-1.126+.018*d,.211,3.567,.014,.028,0)
 start('keycap',4.16,1.29)
 surround(4.115,1.238,.146,5)
 for d in [-1,1]:
  for e in [-1,1]:rivet(1.841*d,.386*e,.13,.048)
 pl(-.803,0,.159,.025,.75,.039,0)
 start('fascia',4.38,1.72)
 surround(4.32,1.667,.185)
 for d in [-1,1]:
  for e in [-1,1]:rivet(1.907*d,.567*e,.138,.056)
 start('button',5.3,1.96)
 for j,(r,m,sy,b) in enumerate([(2.61,2,.339,.084),(2.587,0,.335,.072),(2.497,1,.331,.056),(2.406,2,.316,.044),(2.357,4,.305,.039),(2.246,6,.318,.096),(2.184,6,.317,.108)]):
  disk(0,-.093+j*.032,.038+j*.063,r,.108,m,b,96,sy)
 for d in [-1,1]:
  rivet(d*2.395,0,.352,.073)
  for i in range(3):pl(d*(1.655+.128*i),.093,.439,.052,.299-.062*i,.053,1,.015,.017)
 start('seal',2,2)
 for j,(r,m) in enumerate([(.98,2),(.948,0),(.884,1),(.826,2),(.762,3)]):disk(0,0,j*.057,r,.1,m,.05,60)
 start('surround',8,6)
 surround(7.98,5.976,.278,3)
 for d in [-1,1]:
  for e in [-1,1]:
   rivet(d*3.667,e*2.674,.145,.074)
   for j in range(3):
    a=3.844-j*.047;b=2.84-j*.047;ln=.68-.099*j
    bar((a*d,b*e),((a-ln)*d,b*e),.167,.026,1)
    bar((a*d,b*e),(a*d,(b-ln)*e),.167,.026,1)
def build(name,shift):
 v=[];f=[];ids=[]
 for vs,fs,col in groups[name]:
  n=len(v);v+=vs
  f.extend(tuple(a+n for a in row) for row in fs);ids.extend([col]*len(fs))
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
 for m in materials:me.materials.append(m)
 me.polygons.foreach_set('material_index',ids)
 obj=bpy.data.objects.new(name,me);sc.collection.objects.link(obj)
 obj.location=shift;objects[name]=obj
 me.calc_loop_triangles()
 data=bytearray();idx=[];unique={}
 for t in me.loop_triangles:
  c=ids[t.polygon_index];n=me.polygons[t.polygon_index].normal
  for k in t.vertices:
   key=(k,c,round(n.x*127),round(n.y*127),round(n.z*127))
   if key not in unique:
    unique[key]=len(unique);data.extend(struct.pack('<hhhbbbB',*(round(a*900) for a in v[k]),*key[2:],c))
   idx.append(unique[key])
 data.extend(struct.pack('<%dI'%len(idx),*idx))
 out='art/' if name in ['City','Palms','Tables'] else '../tests/deco/'
 open(out+name+'.bin','wb').write(data)
 return [name,*views[name],len(unique),len(idx)]
def setcam(x,y,z,w):
 c=bpy.data.cameras.new('Studio');c.type='ORTHO';c.ortho_scale=w
 sc.camera=o=bpy.data.objects.new('Front elevation',c);sc.collection.objects.link(o);o.location=(x,y,z)
 for screen in bpy.data.screens:
  for a in screen.areas:
   if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA';a.spaces.active.shading.color_type='MATERIAL'
def light():
 sc.world=bpy.data.worlds.new('Midnight');sc.world.color=(.008,.031,.052)
 for x,y,c in [(-6,7,(1,.91,.7)),(5,-3,(1,.68,.27)),(5,9,(.38,.8,1))]:
  l=bpy.data.lights.new('Stage','AREA');l.energy=1324;l.size=7;l.color=c
  ob=bpy.data.objects.new('Reflector',l);sc.collection.objects.link(ob);ob.location=(x,y,11)
os.makedirs('../tests/deco',exist_ok=True)
cabinet()
pos=[(-6.6,3.7),(-3.3,3.7),(0,3.7),(3.3,3.7),(6.6,3.7),(-6,-1.17),(-6,-4.18),(-1.28,-1.889),(-1.46,-4.014),(-1.28,.116),(5.5,-1.921)]
manifest=[build(k,(*pos[j],0)) for j,k in enumerate(groups)]
light();setcam(.57,.4,25,19.81)
sc.render.resolution_x=1920;sc.render.resolution_y=1180
sc.frame_start=1;sc.frame_end=120
for j in range(5):
 o=objects['back' if not j else 'foil'+str(j-1)]
 for t,a in [(1,0),(16+j*12,0),(24+j*12,-.46),(38+j*12,.09),(52+j*12,0)]:
  o.rotation_euler.y=a;o.keyframe_insert(data_path='rotation_euler',frame=t)
sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/Cabinet.blend'),compress=True)
json.dump(dict(palette=palette,frames=manifest),open('../tests/deco/models.json','w'))
exec(compile(open('strip.py').read(),'strip.py','exec'))
