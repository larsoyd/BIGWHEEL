"""Blacktide, a 32-bar instrumental variation on the traditional Drunken Sailor.
Run from the game root with Python, NumPy, SciPy and ffmpeg. No recorded samples.
"""
import numpy as np
from scipy.signal import butter,sosfilt
import subprocess
sr=44100
beat=60/128
rng=np.random.default_rng(753)
N=sr*60
mix=np.zeros((N,2))
def put(at,x,pan=0):
 start=round(at*beat*sr)%len(mix)
 part=x[:,None]*np.sqrt([1-pan,1+pan])
 n=min(len(x),len(mix)-start)
 mix[start:start+n]+=part[:n]
 if n<len(x):mix[:len(x)-n]+=part[n:]
def tvec(sec):return np.arange(round(sec*sr))/sr
def noise(t,lo,hi):
 return sosfilt(butter(2,[lo,hi],fs=sr,btype='bandpass',output='sos'),rng.normal(size=len(t)))
def bell(t,f):
 return sum(w*np.sin(2*np.pi*f*k*t)*np.exp(-t*r) for k,w,r in [(1,1,3),(2.006,.55,4),(2.701,.18,5),(4.186,.22,7),(5.311,.1,8)])
def note(at,n,d,vol,inst,pan=0):
 t=tvec(d*beat)
 hz=440*2**((n-69)/12)
 ph=2*np.pi*hz*t
 if inst=='reed':
  v=ph+.14*np.sin(34*t)
  x=sum(a*(np.sin(k*v)+.63*np.sin(k*v*1.006)) for k,a in enumerate([0,.55,.30,.16,.118,.093,.038,.03,.02]))
  x*=.87+.13*np.cos(t*17)
 elif inst=='pipe':
  v=ph-.73*(1-np.exp(-80*t))+.22*np.sin(32*t)
  x=np.sin(v)+.205*np.sin(v*2)+.061*np.sin(v*3)+.041*noise(t,3200,8000)
 elif inst=='lute':
  x=sum(np.sin(k*ph*(1+.00013*k))*np.exp(-t*(4+.63*k))/k**.86 for k in range(1,12))
  x+=noise(t,850,7100)*.37*np.exp(-t*85)
 elif inst=='bass':
  x=(np.sin(ph)+.31*np.sin(ph*2)+.14*np.sin(ph*3))*np.exp(-t*2.3)
 elif inst=='chime':x=bell(t,hz)
 else:
  v=ph+.23*np.sin(31*t)
  x=sum(np.sin(k*v)*(.7 if k==2 else 1/k)*np.exp(-t*.84) for k in range(1,9))
 env=np.minimum(1,t/(.026 if inst in ('pipe','reed') else .006))*np.minimum(1,(t[-1]-t)/.039)
 put(at,x*vol*env,pan)
def drum(at,kind,amp,pan=0):
 t=tvec(.45)
 if kind=='boot':
  x=np.sin(2*np.pi*(63*t+2.8*(1-np.exp(-39*t))))*np.exp(-11*t)+.64*noise(t,160,1300)*np.exp(-38*t)
 elif kind=='snap':
  x=(noise(t,1250,9200)+.33*np.sin(1186*t)*np.exp(-13*t))*np.exp(-19*t)
 elif kind=='wood':
  x=(np.sin(3053*t)+.68*np.sin(5073*t))*np.exp(-51*t)
 else:x=noise(t,6900,15000)*np.exp(-37*t)
 put(at,amp*x*np.minimum(t*1500,1),pan)
# Two bars per line. Keep the repeated pickup under the concertina.
def verse(a,b,c,d):return [(a,1),(a,1)]+[(a,.5)]*4+[(a,1),(b,1),(c,1),(d,1)]
def hook(a,b,c,d):return [(a,1.5),(a,.5),(a,1),(a,1),(a,1),(b,1),(c,1),(d,1)]
end=[(72,1),(69,1),(67,1),(64,1),(62,1.5),(62,.5),(62,2)]
chords={'d':[50,53,57],'C':[48,52,55],'F':[53,57,60],'G':[43,47,50],'a':[45,48,52]}
for section in range(4):
 line=verse if section%2==0 else hook
 tune=line(69,62,65,69)+line(67,60,64,67)+line(69,71,72,74)+end
 pos=section*32
 for j,(n,d) in enumerate(tune):
  up=section in [1,2]
  note(pos,n+(12 if up else 0),d*.94,.153 if up else .175,'pipe' if up else 'reed',.16 if up else -.14)
  if section!=0:note(pos,n if up else n-12,d*.91,.092,'reed' if up else 'bow',-.37 if up else .38)
  if section==3:note(pos,n+12,d*.88,.082,'pipe',.18)
  if d>=1 and j%4==1:note(pos-.103,n+2+(12 if up else 0),.102,.075,'pipe',.29)
  pos+=d
 assert pos==(section+1)*32
 for bar,key in enumerate(['d','d','C','C','d','G','C','d']):
  chord=chords[key];t=section*32+bar*4
  for j in range(4):
   q=t+j
   if j%2==0:
    note(q,chord[0]-12+(7 if j else 0),1.33,.259,'bass')
    drum(q,'boot',.31 if not j else .24)
   else:
    drum(q,'snap',.174 if section else .082,-.21)
    drum(q+.023,'wood',.073,.26)
    for k,n in enumerate(chord):note(q+k*.017,n+12,.49,.064,'reed',.49)
   for k in range(2):
    u=q+k*.5
    note(u,chord[[0,2,1,2,0,1,2,1][j*2+k]]+12+(12 if k and section==2 else 0),.79,.097,'lute',-.55)
    if section or k:drum(u,'hiss',.075 if k else .042,.46)
    if section==3 or (section and bar%2==1):
     note(u+.014,chord[(j+2*k)%3]+12,.58,.072,'lute',.59)
  if section in [1,3] and bar in [0,4]:note(t,81,2,.073,'chime',-.47)
  if bar==7:
   for k in range(6):drum(t+2.5+k*.25,'snap',.072+k*.022,-.36+.14*k)
# Circular room reflections and gentle tape saturation keep the repeat seamless.
def export(name):
 wet=mix.copy()
 for i,(dt,v) in enumerate([(.033,.15),(.058,.105),(.091,.087),(.152,.059),(.233,.047),(.35,.031),(.49,.023)]):
  wet[:]+=v*np.roll(mix[:,::-1] if i%2 else mix,round(dt*sr),axis=0)
 out=.89*np.tanh(wet*1.47)
 print(name,'rms',np.sqrt(np.mean(out**2)),'peak',abs(out).max())
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','192k','art/'+name+'.mp3'],input=out.astype('<f4').tobytes(),check=True)
export('blacktide-shanty')
mix=np.zeros((sr*3,2))
t=tvec(1.94)
for offset,pan in [(0,-.55),(.52,.49)]:
 blast=noise(t,38,302)*np.exp(-2.7*t)*3.5+noise(t,470,7600)*np.exp(-15*t)*.53
 blast+=np.sin(2*np.pi*(43*t+4*(1-np.exp(-21*t))))*np.exp(-5*t)*.61
 put(.06+offset,blast*np.minimum(1,t*1260),pan)
put(.821,bell(t,592)*.258,.14)
export('broadside')
