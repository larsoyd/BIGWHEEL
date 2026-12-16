"""Original one-shots for all 36 relics, six fusions and the scoring rules."""
from forge import *
# Impact materials, resonant bodies, secondary hits and asymmetric motion.
spec=[
 ('paper',682,3),('coin',1105,5),('glass',1590,2),('metal',630,3),
 ('glass',1011,3),('star',1240,2),('bell',830,3),('coin',773,3),
 ('crown',1479,3),('fire',183,2),('heart',133,2),('ice',1824,4),
 ('dark',235,2),('bell',1354,4),('dice',356,7),('paper',864,4),
 ('arc',672,2),('boost',380,3),('dark',171,3),('arc',464,4),
 ('paper',1182,6),('fire',213,4),('star',897,5),('arc',834,6),
 ('heart',279,2),('metal',1337,6),('coin',851,4),('paper',1859,8),
 ('ice',742,5),('boost',519,2),('arc',309,7),('crown',1802,4),
 ('glass',582,4),('dice',148,7),('dark',355,4),('fire',84,6),
 ('metal',993,5),('dark',119,3),('crown',997,5),('star',1550,3),
 ('arc',1130,5),('ice',1150,5),('heart',420,3),('glass',1348,4),
 ('boost',300,2),('ice',1500,3)]
def make(idx,spec):
 mat,f,count=spec
 d=.83;t=clock(d);y=stereo(d)
 def hit(hz,when,amt,pan,fall):
  detune=U(.996,1.004)
  x=osc(hz*(1+.035*np.exp(-290*t)),t)*np.exp(-t*fall)
  for m,v,g in [(1.012,.23,1.2),(1.493,.19,4),(2.153,.45,1.5),(3.18,.18,2.1),(4.67,.17,3.8),(6.13,.13,4)]:
   x+=v*osc(hz*detune*m,t,U(-1,1))*np.exp(-t*fall*g)
  put(y,x,when,amt,pan)
 if mat in ['glass','ice','bell','crown','star']:
  for j in range(count):
   mult={'glass':[1,1.498,1.997,1.33],'bell':[1,.752,1,1.497],'crown':[.5,.75,1,1.25,1.5],'star':[.667,1,1.33,1.5,2],'ice':[1,.5,1.25,.84,1.66]}[mat][j]
   hit(f*mult,j*dict(glass=.059,ice=.034,bell=.089,crown=.064,star=.073)[mat],.57-.044*j,(-1)**j*.32,dict(glass=14,ice=21,bell=6,crown=7,star=9)[mat])
  if mat=='glass':
   for j in range(7):
    m=clock(.11)
    put(y,osc(U(417,980)*(1+3*m),m)*np.exp(-m*54),U(.02,.23),.37,U(-.9,.9))
  if mat=='crown':
   put(y,coins(14,.64),.023,.51);put(y,shouts(.56),0,.41)
  if mat=='ice':put(y,band(N(t),3800,12200)*np.exp(-t*10),.011,.68)
  if mat=='star':put(y,whoosh(.39,True),.004,.6)
 elif mat in ['paper','dice','coin','metal']:
  for j in range(count):
   time=j*(.024+.007*(idx%4))+.012*(j%2)
   scale=U(.61,1.21)
   x=band(N(t),420 if mat=='paper' else 1350,8800)*np.exp(-t*(52 if mat=='paper' else 254))
   put(y,x,time,1.2 if mat=='paper' else .38,U(-.7,.7))
   hit(f*scale,time,.61 if mat!='paper' else .21,(-1)**j*.34,{'paper':53,'dice':81,'coin':24,'metal':13}[mat])
  put(y,clack(1),0,.71)
  if mat in ['coin','metal']:put(y,coins(11,.51),.056,.78)
  if mat=='paper':put(y,whoosh(.244),0,.76)
 elif mat=='heart':
  for j in range(count):
   hit(f*(1.17-.09*j),j*.129,.74,0,15);put(y,bassdrop(),j*.129,.53)
  put(y,bell(f*3.2),.016,.53)
 else:
  x=t/d;env=np.exp(-t*6)
  if mat=='dark':
   x=clip(osc(f*2**(-3*x),t)+.25*band(N(t),74,490),1.9)*env
   put(y,x,0,.7);put(y,whoosh(.46,True),0,.56)
   hit(f*4,.015,.52,-.21,6)
  if mat=='fire':
   put(y,band(N(t),130,4400)*np.exp(-t*7),0,.61)
   put(y,shouts(.58),.02,.52)
   for j in range(17):hit(f*U(2,10),U(0,.27),.41,U(-.7,.7),139)
  if mat=='arc':
   for j in range(count):
    m=clock(.16)
    p=f*(1-j*.066)*(1+.4*np.sin(m*77)+.27*osc(31,m))
    x=clip(osc(p,m)+.4*osc(3.017*p,m)+.51*band(N(m),750,8500),2.73)*np.exp(-m*28)
    put(y,x,.049*j,.72,(-1)**j*.44)
  if mat=='boost':
   a=band(N(t),170,2400)*.62+osc(f*(.5+2.6*x)**2,t)*.68
   put(y,clip(a,1.6)*np.exp(-t*5),0,.85)
   put(y,whoosh(.46),0,.65)
  put(y,bassdrop(),.01,.5)
 put(y,clack(idx),0,.27)
 return room(clip(y,1.34),.56,.31)
parts=[make(i,row) for i,row in enumerate(spec)]
parts.append(whoosh(.133))
parts.append(bassdrop()[:round(.58*R)])
loud=stereo(.66);put(loud,shouts(.62),0,.81);put(loud,coins(17,.5),.03,.53)
parts.append(loud)
x=whoosh(.37);put(x,shouts(.36),0,.44)
parts.append(x)
mix=[stereo(.06)];offset=[];p=len(mix[0])
for i,a in enumerate(parts):
 a=unity(filt(a,42,'high'))
 t=clock(len(a)/R)
 # Leave transient detail, but zero every boundary and ease the reverberant tail.
 a*=np.minimum(1,t/.00095)[:,None]*np.sin(np.minimum(1,t[::-1]/(.174 if i<46 else .045))*np.pi*.5)[:,None]**2
 offset.append([p/R,len(a)/R])
 mix.extend([.89*a,stereo(.038)])
 p+=len(a)+len(mix[-1])
save('art/chain',np.concatenate(mix))
json.dump(offset,open('art/chain.json','w'))
