"""A three-depth Art Deco promenade. Run from deco.py to use the cabinet mesh library."""
groups.clear();objects.clear();views.clear()
for ob in list(sc.objects):bpy.data.objects.remove(ob,do_unlink=True)
random.seed(1707)
def quad(x,y,z,w,h,m):
 mesh([(x-w,y-h,z),(x+w,y-h,z),(x+w,y+h,z),(x-w,y+h,z)],[(0,1,2,3)],m)
def hotel(x,y,z,w,h,roof,main):
 base=choice([21,22,23,24,25,26])
 pl(x,y+h/2,z,w,h,.29,base,.014,.026)
 pl(x-w*.384,y+h*.482,z+.038,w*.149,h*.943,.054,20)
 pl(x+w*.431,y+h*.482,z+.041,w*.113,h*.943,.082,20)
 for j in range(2):
  pl(x,y+h-j*.086,z+.052,w+.057,.029,.052,roof,.008)
 for d in [-1,1]:
  quad(x+d*.472*w,y+h*.551,z+.074,.009,.37*h,roof)
 cols=max(3,round(w/.128));rows=max(3,round((h-.15)/.179))
 for i in range(cols):
  for j in range(rows):
   if u(0,1)>.781:continue
   col=choice([12,13,13,27,0,2,28])
   quad(x+(.5-(i+.5)/cols)*w*.823,y+.061+(j+.5)/rows*(h-.237),z+.051,.016 if main else .022,.042,col)
 if main:
  for j in [-2,-1,0,1,2]:
   t=h+.72-abs(j)*.23
   a=x+j*.134
   pl(a,y+t*.5,z+.105,.141,t,.18,2,.014,.026)
   quad(a,y+t*.63,z+.119,.017,t*.364,13)
   pl(a,y+t+.057,z+.126,.062,.16,.073,roof,.013)
  pl(x,y+h+.95,z+.096,.038,.44,.066,1)
  disk(x,y+h+1.15,z+.121,.043,.05,12,n=8)
def palm(x,y,z,h,bend,detail):
 # Tapered curved trunks. Each arched frond carries pairs of angled leaflets.
 pts=[]
 for j in range(19):
  a=j/18;w=h*(.014-.008*a)
  pts.extend([(x+bend*a*a+d*w,y+h*a,z+.015*a) for d in [-1,1]])
 mesh(pts,[(j,j+1,j+3,j+2) for j in range(0,36,2)],20)
 if detail:
  for d in [-1,1]:
   for k in range(14):
    f=k/14;g=f+.059
    def trunk(t):return (x+bend*t*t+d*h*(.014-.008*t),y+h*t)
    bar(trunk(f),trunk(g),z+.022,.013,25 if d<0 else 26)
 for j in range(10 if detail else 6):
  side=(-1)**j
  a=(j//2)*.45-.711+u(-.11,.12)
  leng=h*u(.224,.367)
  def point(t):
   return (x+bend+side*leng*t*cos(a),y+h+leng*t*(sin(a)+.371-t*.781),z+.05+j*.008+sin(t*pi)*.136)
  count=22 if detail else 5
  for k in range(count):
   v=k/count;q=(k+1)/count
   cx,cy,cz=point(v);X,Y,Z=point(q)
   width=leng*(.011+.031*sin(v*pi))
   mesh([(cx,cy-width*.59,cz),(X,Y-width*.59,Z),(X,Y+width*.59,Z),(cx,cy+width*.59,cz)],[(0,1,2,3)],21 if j%3 else 22)
   if not detail:continue
   for d in [-1,1]:
    size=leng*(.053+.091*sin(v*pi))*(1-v**6)
    ex=cx+side*size*(.62+v*.31);ey=cy+size*(d*.72-v*.46-.38);ez=cz+.043+d*.051
    col=choice([20,21,24,22])
    mesh([(cx,cy,cz),(X,Y,Z),(ex,ey,ez),(cx+.6*(ex-cx),cy+.6*(ey-cy)+d*.018,ez+.1)],[(0,1,3),(1,2,3)],col)
    if d>0:mesh([(cx,cy+.011,cz+.02),(cx,cy,cz),(ex,ey,ez+.01)],[(0,1,2)],choice([15,25,26]))
start('City',18,10)
for j in range(3):
 y=-3.19-.047*j
 for k in range(24):
  x=(k-11.5)*.88+u(-.18,.18)
  w=u(.58,1.15)
  height=(.951+.63*j)*u(.42,1.13)+max(0,abs(x)-5)*.18
  if j==2:height*=.57
  hotel(x,y,j*.72-.5,w,height,choice([11,10,27]),False)
for side in [-1,1]:
 for k,x in enumerate([2.24,4.81,6.998,8.6]):
  hotel((x+.187*side)*side,-3.38,1.36,1.329,[1.76,2.52,3.291,2.28][k]-(.33 if side==1 else 0),10 if (k+side//2)%2 else 11,True)
 for j in range(12):
  x=(j*.84+.215)*side
  palm(x,-3.372,1.61,u(.44,1.01),u(-.062,.062),False)
pl(0,-3.375,1.773,21,.086,.093,2)
pl(0,-3.34,1.834,21,.029,.053,12)
start('Palms',18,10)
for d in [-1,1]:
 palm(9.68*d,-3.41,2.58,5.331,.48*-d,True)
 palm(8.92*d,-3.41,2.262,6.78+d*.41,-d*.728,True)
 palm(8.58*d,-3.41,2.721,4.72,-d*.946,True)
start('Tables',18,10)
# Stacks of lathed chips with recessed inlays on the front rail.
def chip(x,y,z,r,col):
 def rim(r,y,z,m):
  disk(x,y,z,r,.092,m,.017,32,.285)
 rim(r,y-.134,z,col)
 for i in range(5):
  ang=(i-2)*.592
  pl(x+r*.923*sin(ang),y-.076-.25*r*cos(ang),z+.018,.136*max(.31,cos(ang)),.133,.063,0,.009,.009)
 rim(r,y,z+.046,0)
 rim(r*.922,y,z+.061,col)
 rim(r*.796,y,z+.082,1)
 rim(r*.741,y,z+.084,col)
for d in [-1,1]:
 for j,(x,y,count,col) in enumerate([(8.819,-4.38,8,6),(8.163,-4.562,5,3),(8.926,-4.84,3,4),(7.463,-4.893,1,0),(7.766,-4.73,1,1)]):
  for k in range(count):
   chip(d*(x+u(-.024,.024)),y+k*.168,3+.982*j+k*.103,.594 if count>1 else .462,col)
metrics=[build(k,(0,0,0)) for k in groups]
light();setcam(0,0,23,18)
sc.render.resolution_y=1080;sc.render.resolution_x=1944
for name,amt in [('Palms',.051),('Tables',.11)]:
 obj=objects[name]
 for t,offset in [(1,0),(31,amt),(91,-amt),(121,0)]:
  obj.location.x=offset;obj.keyframe_insert(data_path='location',frame=t)
sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/Midnight-Strip.blend'),compress=True)
print(metrics)
json.dump(dict(palette=palette,frames=metrics),open('art/strip.json','w'))
