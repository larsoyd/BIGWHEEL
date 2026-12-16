"""Eighteen additional articulated prizes. Executed by relics.py in the same Blender scene."""
names.extend(['Gravity Well','Storm Cell','Déjà Vu','Crossfire','Color Rush','Aftershock','Cherry Bomb','Lucky Loop','Four Leaf','Borrowed Time','Moonshot','Top Spin','Polar Pull','Sun Scarab','Double Dose','Drum Roll','Oracle','Eclipse'])
# Extruded tubes built around an open arc. Its section rolls around the curve.
def arc(cx,cy,z,r,t,a,b,m,n=32,depth=1):
 v=[];f=[]
 for j in range(n+1):
  u=a+(b-a)*j/n
  for k in range(10):
   rr=r+t*cos(k*tau/10)
   v.append((cx+rr*cos(u),cy+rr*sin(u),z+t*depth*sin(k*tau/10)))
   if j:
    d=j*10+k;l=j*10+(k+1)%10;f.append((d-10,d,l,l-10))
 f+=[tuple(range(10)),tuple(reversed(range(10*n,10*n+10)))]
 return obj('Arc',v,f,m,True)
def bob(x=0,y=0,z=0,tilt=0,rate=1,amp=.16):
 return lambda a:((x,y,z),(0,0,tilt+amp*sin(rate*a)),(1,1,1))
def gem(x,y,z,r,m):
 jewel(xy(8,r),[(.8,-r*.55),(1,0),(.68,r*.66),(.37,r*.77)],m,(x,y,z))
def bolt(x,y,z,size):
 p=shrink([(-.15,.85),(.6,.85),(.1,.18),(.55,.18),(-.49,-.91),(-.18,-.16),(-.63,-.16)],size)
 slab(p,.069,0,(x,y,z),.019);slab(shrink(p,.82),.092,11,(x,y,z+.01),.014)
# 19 Orbiting satellites and a tilted double ring.
select(18)
bead(0,0,0,.574,7,n=36)
for y in [-.27,-.23,.1,.28]:ring((.574**2-y*y)**.5,.012,4,(0,y,0),True)
l=limb('Orbital plane')
for r,w,m in [(.69,.018,1),(.763,.046,0),(.857,.026,1)]:ring(r,w,m,vertical=True)
bead(0,0,.823,.076,4);bead(0,0,-.8,.072,6)
motions[l]=lambda a:((0,0,0),(.3+.149*cos(a),a,.31+.121*sin(a)),(1,1,1))
# 20 Rain banks and lightning that strikes in alternating pulses.
select(19)
for x,y,z,r in [(0,.33,.02,.432),(-.411,.248,-.01,.26),(.414,.22,.02,.282),(-.57,.013,.124,.279),(-.2,.056,.273,.329),(.206,.07,.29,.31),(.536,.045,.123,.285)]:bead(x,y,z,r,5,n=24)
for d in (-1,1):
 l=limb('Thunderbolt');bolt(0,0,0,.321)
 motions[l]=lambda a,d=d:((d*.264,-.426,.179),(0,0,-.05*d),(1,.74+.38*max(0,sin(3*a)*d),1))
# 21 Working pocket watch, winding stem and hands.
select(20);cylinder(.692,.232,0,(0,-.09,0))
for r,w,col,z in [(.653,.045,1,.1),(.56,.038,0,.126),(.505,.012,1,.15)]:ring(r,w,col,(0,-.09,z))
cylinder(.544,.034,14,(0,-.09,.122))
cylinder(.098,.165,0,(0,.637,0),True);ring(.153,.038,1,(0,.711,0))
for j in range(12):
 u=j*tau/12
 box(.021,.071 if j%3==0 else .043,.016,1,(.435*sin(u),-.09+.435*cos(u),.165),.009).rotation_euler.z=-u
 bead(.605*sin(u),-.09+.605*cos(u),.132,.028,2)
bead(0,-.09,.242,.062,0)
for k in range(2):
 l=limb('Clock hand');slab([(-.04,-.05),(.04,-.05),(.017,.308+.12*k),(0,.35+.12*k),(-.017,.308+.12*k)],.029,1 if k else 8,bev=.008)
 motions[l]=lambda a,k=k:((0,-.09,.175+.036*k),(0,0,-a*(1+3*k)+.93-1.6*k),(1,1,1))
# 22 Concentric target with rotating sight.
select(21)
for j,m in enumerate([0,3,8,3,8,3]):
 cylinder(.755-.126*j,.183,m,(0,0,.027*j))
ring(.741,.031,1,(0,0,.091));bead(0,0,.258,.108,3)
l=limb('Crosshairs')
for i in range(4):
 u=i*pi/2
 box(.042,.217,.037,0,(.663*sin(u),.663*cos(u),.208),.025).rotation_euler.z=u
 box(.013,.142,.019,1,(.303*sin(u),.303*cos(u),.24),.012).rotation_euler.z=u
motions[l]=lambda a:((0,0,0),(0,0,a),(1,1,1))
# 23 Five colored enamel rails.
select(22)
for j,m in enumerate([4,10,1,13,5,7]):arc(0,-.267,0,.775-.086*j,.052,0,pi,m,36,1.66)
for d in (-1,1):
 l=limb('Pearl cloud')
 for x,y,z,r in [(-.141,-.011,0,.139),(.131,0,.018,.162),(.012,.077,.022,.188),(-.03,-.036,.123,.148)]:bead(x,y,z,r,8)
 motions[l]=lambda a,d=d:((d*.581,-.286+.046*d*sin(2*a),.132),(0,0,.1*sin(a)),(1,1,1))
# 24 Fractured gem hovering over the shock ring.
select(23)
ring(.575,.043,0,(0,-.632,.02),True)
crack=[(.12,.79),(-.14,.453),(.186,.218),(-.14,-.017),(.105,-.2),(-.035,-.49)]
for d in [-1,1]:
 l=limb('Crystal half')
 side=[(.12,.79),(.446,.699),(.663,.438),(.682,.137),(.513,-.199),(-.035,-.49)] if d==1 else [(.12,.79),(-.275,.725),(-.551,.574),(-.682,.258),(-.576,-.116),(-.035,-.49)]
 pts=side+list(reversed(crack[1:-1]))
 jewel(pts,[(.72,-.245),(1,0),(.949,.132),(.732,.318)],7 if d>0 else 3)
 slab(crack+[(x+d*.068,y) for x,y in reversed(crack)],.142,1,(0,0,.3),.015)
 motions[l]=lambda a,d=d:((d*(.046+.041*sin(3*a)),.034*cos(a),0),(0,d*.055,d*.025*sin(a)),(1,1,1))
# 25 Cherries with articulated stems and folded leaf.
select(24)
jewel([(0,.64),(.212,.734),(.433,.64),(.712,.315),(.29,.387)],[(1,0),(.817,.057),(.03,.13)],13)
bead(0,.64,.04,.067,0)
for d in [-1,1]:
 l=limb('Cherry')
 bead(.307*d,-.915,0,.389,3,(1,1,.94),24)
 o=cylinder(.032,.692,0,(d*.147,-.299,.031),True);o.rotation_euler.z=d*.43
 bead(d*.29,-.583,0,.099,2,(1,.55,1))
 bead(.307*d-.124,-.792,.324,.064,8,(.67,1,.4))
 motions[l]=bob(0,.64,0,0,2,.099)
# 26 Jeweled horseshoe.
select(25)
arc(0,-.07,0,.562,.155,pi,tau,0,38,.68)
for d in [-1,1]:
 box(.151,.321,.106,0,(d*.526,.224,0),.059).rotation_euler.z=d*.145
 box(.185,.119,.122,1,(d*.475,.566,0)).rotation_euler.z=d*.145
 gem(d*.531,.207,.119,.092,3)
for j in range(7):
 u=pi+j*pi/6;x=.551*cos(u);y=-.07+.551*sin(u)
 ring(.092,.018,1,(x,y,.11),n=20);gem(x,y,.111,.084,3)
# 27 Four individually faceted leaves and a gold stem.
select(26);arc(-.76,-.28,-.102,.77,.056,-.76,.46,0)
for j in range(4):
 a=(j+.5)*pi/2;loc=(.39*sin(a),.391*cos(a)+.082,.04)
 for col,s,z in [(0,.455,.02),(13,.416,.083)]:
  o=jewel(shrink(heart,s),[(1,-.068),(.976,.029),(.763,.106),(.283,.154)],col,(*loc[:2],z));o.rotation_euler.z=-a
bead(0,.082,.211,.085,1)
# 28 Hourglass, turned columns, flowing sand, swiveling frame.
select(27)
for d in [-1,1]:
 cylinder(.522,.127,0,(0,d*.674,0),True)
 ring(.5,.041,1,(0,d*.701,0),True)
 gem(0,.677*d,.516,.094,4)
 cylinder(.044,1.266,0,(d*.455,0,0),True)
 for y in [-.49,0,.49]:bead(.455*d,y,0,.07,0,(1,1.42,1))
 arc(0,d*.452,0,.337,.019,(0 if d<0 else pi)+.07,(pi if d<0 else tau)-.07,8)
lathe([(.001,-.601),(.341,-.578),(.283,-.455),(.046,-.325),(.011,-.319),(.012,.026),(.269,.301),(.281,.392),(.001,.396)],4)
for j in range(3):
 l=limb('Sand grain');bead(0,0,0,.023,12)
 motions[l]=lambda a,j=j:((0,-.321*((a/pi+j/3)%1),.027),(0,0,0),(1,1,1))
# 29 Sweeping crescent and orbiting star.
select(28)
# Crescent section with a tapered, convex rolled face.
v=[];f=[]
for j in range(41):
 u=j/40;a=.04+u*(pi-.08)
 outer=complex(.15-.911*sin(a),.793*cos(a))
 inner=complex(.15-.426*sin(a),.793*cos(a))
 for k in range(16):
  phase=k*tau/16
  pos=outer+(inner-outer)*(.5+.5*cos(phase))
  v.append((pos.real,pos.imag,.189*sin(phase)*sin(a)**.46))
  if j:
   x=j*16+k;y=j*16+(k+1)%16
   f.append((x-16,x,y,y-16))
moon=obj('Crescent',v,f,6,True)
moon.rotation_euler.z=.462
l=limb('Evening star');jewel(shrink(star,.386),[(1,-.04),(1,0),(.01,.159)],1)
motions[l]=lambda a:((.325,.111+.065*sin(a),.131),(.09,0,a),(1,1,1))
# 30 Spinning top with segmented enamel canopy.
select(29)
lathe([(.001,-.711),(.113,-.618),(.143,-.477),(.735,-.014),(.739,.071),(.174,.432),(.135,.631),(.001,.675)],0,n=36)
bead(0,.664,0,.122,1)
for j in range(18):
 a=j*tau/18;b=a+tau/18
 profile=[(.155,-.475),(.742,-.02),(.742,.063),(.187,.439)]
 v=[(r*sin(u),y,r*cos(u)) for u in [a,b] for r,y in profile]
 obj('Enamel stripe',v,[(0,4,5,1),(2,6,7,3)],3 if j%2 else 1)
ring(.745,.046,0,(0,.012,0),True);ring(.163,.029,1,(0,.446,0),True)
# 31 Magnet with sparking poles.
select(30)
def horseshoe(r1,r2,z,col):
 slab([(r*cos(a),r*sin(a)-.064) for r in [r1,r2] for a in [pi+(j if r==r1 else 24-j)*pi/24 for j in range(25)]],z,col,bev=.033)
horseshoe(.66,.286,.323,3)
for d in [-1,1]:
 G=root
 box(.189,.23,.162,3,(d*.473,.131,0),.035)
 box(.187,.138,.162,15,(d*.473,.485,0),.041)
 l=limb('Magnetic arc');bolt(.141*d,0,.135,.18 if d==1 else .131)
 motions[l]=lambda a,d=d:((.01,.523+.074*sin(a*4+d),0),(0,0,.091*cos(a*3)),(.94,1+.28*cos(a*4+d),1))
# 32 Winged scarab with six legs and twelve articulated wing plates.
select(31);bead(0,.018,0,.381,0,(1,1.416,.684));bead(0,.432,0,.221,0)
gem(0,.499,.201,.126,14)
for d in [-1,1]:
 G=root
 bead(.141*d,-.067,.218,.18,14,(.94,2.214,.945),24)
 for j in range(3):
  o=box(.037,.193,.037,0,(d*(.378+.051*(j==1)),.439-.479*j,0),.026);o.rotation_euler.z=d*(-.56+.56*j)
  bead(d*(.319+.099*(j==1)),.575-.58*j,0,.052,0)
 l=limb('Scarab wing')
 for j in range(6):
  p=[(0,-.116),(.223,.092),(.404,.512),(.504,.68),(.568,.45),(.493,.215),(.291,.013),(.108,-.075)]
  q=[(x*d,y) for x,y in p]
  o=jewel(shrink(q,1-.056*j),[(1,-.05),(1,.015),(.416,.118)],0 if j%2==0 else 1,(0,-.022*j,-.036*j))
  o.rotation_euler.z=-d*.243*j
 motions[l]=lambda a,d=d:((.286*d,0,.022),(0,d*(.246+.284*sin(3*a)),d*.058*cos(a*3)),(.89,.936,1))
# 33 An elixir with bubbles rising inside the cut crystal vial.
select(32)
bead(0,-.207,0,.601,7,(1,.938,1),32)
lathe([(.289,.265),(.18,.405),(.186,.624),(.265,.631),(.266,.716),(.04,.716)],7)
cylinder(.185,.222,2,(0,.755,0),True)
ring(.222,.043,0,(0,.633,0),True)
ring(.578,.032,0,(0,-.217,0));ring(.278,.033,1,(0,-.699,0),True)
for d in [-1,1]:arc(.286*d,-.318,.509,.128,.038,-pi*.41,pi*1.29,1)
for j in range(5):
 l=limb('Fizz');bead(0,0,0,.046+.022*(j%3),4)
 motions[l]=lambda a,j=j:((.204*sin(a+j*5),-.18+.313*sin(a*2+j*1.24),.536),(0,0,0),(1,1,1))
# 34 Marching drum.
select(33);cylinder(.632,.861,3,vertical=True)
for d in [-1,1]:
 ring(.636,.059,0,(0,d*.439,0),True)
 ring(.626,.022,1,(0,d*.339,0),True)
 cylinder(.622,.049,8,(0,d*.429,0),True)
for j in range(16):
 a=j*tau/16
 bead(.642*sin(a),.348*(-1)**j,.642*cos(a),.065,0)
 o=cylinder(.016,.764,1,(.647*sin(a+pi/16),0,.647*cos(a+pi/16)),True,12)
 o.rotation_mode='YXZ';o.rotation_euler.y=a+pi/16;o.rotation_euler.z=.343*(-1)**j
# 35 A fully tracked eye under a raised gilt lid.
select(34)
for j in range(14):
 a=j*tau/14
 o=jewel([(-.107,.277),(.098,.277),(0,.81 if j%2==0 else .673)],[(1,0),(.137,.11)],0)
 o.rotation_euler.z=a
for f,col,depth,z in [(1,0,.217,0),(.89,7,.214,.083),(.761,8,.2,.177)]:
 pts=[(.884*(j/12-1),d*.403*sin(pi*j/24)) for d in [1,-1] for j in (range(24) if d==1 else range(24,0,-1))]
 slab(shrink(pts,f),depth,col,(0,0,z),.04)
l=limb('Moving iris')
bead(0,0,.222,.286,5,(1,1,.65),28);ring(.243,.017,6,(0,0,.324))
bead(0,0,.36,.151,9,(1,1,.51));bead(-.071,.078,.426,.057,8)
motions[l]=lambda a:((.163*sin(a),.031*cos(2*a),0),(0,.078*sin(a),0),(1,1,1))
# 36 Solar eclipse with an independent animated occluder.
select(35)
bead(0,0,0,.574,10,(1,1,.69),36)
ring(.542,.033,1,(0,0,.193))
l=limb('Corona')
for j in range(20):
 o=jewel([(-.117,.498),(.117,.498),(0,.885 if j%2 else .754)],[(1,-.063),(1,0),(.05,.178)],0 if j%2 else 1)
 o.rotation_euler.z=tau*j/20
motions[l]=lambda a:((0,0,-.06),(0,0,a),(1,1,1))
l=limb('Obsidian satellite')
bead(0,0,0,.488,16,(1,1,.596),32);ring(.481,.022,11)
motions[l]=lambda a:((.221*cos(a),.072*sin(a),.478),(0,0,0),(1,1,1))
