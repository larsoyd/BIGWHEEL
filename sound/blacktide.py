"""Drunken Sailor, E Dorian, 128 BPM. Render from the game root.
The 32 bars loop on the downbeat, including the room and delay tails.
"""
from club import hz,note,reese,kick,clap,hat
from forge import (R,clock,stereo,room,band,filt,unity,osc,clip,peak,bell as chime,
                   put as add,bassdrop,whoosh,U,N)
from scipy.signal import butter,sosfilt
import numpy as np
import subprocess

beat=60/128
sr=R
step=beat/4
span=32*4*beat
def encode(name,x):
 print(name,'rms',np.sqrt(np.mean(x*x)),'peak',abs(x).max(),flush=True)
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-b:a','224k','art/'+name+'.mp3'],input=x.astype('<f4').tobytes(),check=True)
def bus():return stereo(span+3)
drums,sub,mid,lead,brass,space=[bus() for _ in range(6)]
pump=np.ones(len(drums))
def squeeze(m,d):
 # A paired concertina reed with an air transient and a slow pressure swell.
 t=clock(d);v=t/d;f=hz(m)
 phase=2*np.pi*f*t+.16*np.sin(34*t)-.82*(1-np.exp(-t*128))
 tone=sum(a*(np.sin(k*phase)+.75*np.sin(k*phase*1.005)) for k,a in enumerate([0,.61,.53,.29,.17,.12,.085,.055,.036]))
 tone+=band(N(t),900,7100)*.19*np.exp(-t*48)
 return clip(tone,1.14)*np.minimum(t*91,1)*np.minimum(1,11-11*v)*(.83+.17*np.cos(20*t))
def broad(m,d):
 # Detuned horns. Open the bell during long notes, let the reeds cut through.
 t=clock(d);f=hz(m);a=stereo(d)
 for j in [0,1]:
  for fine in [.995,1.001,1.006]:
   p=np.cumsum(f*fine*(1-.056*np.exp(-77*t)+.002*np.sin(t*26+U(0,6))))/R+U(0,1)
   a[:,j]+=2*(p%1)-1
 env=np.minimum(1,t*39)*np.clip((d-t)*28,0,1)
 return clip(filt(a,780)+band(a,820,3550)*(.17+.51*np.exp(-t[:,None]*3)),1.17)*env[:,None]
def tom(f):
 t=clock(.78)
 a=osc(f*(1+.51*np.exp(-t*18)),t)+.47*osc(1.53*f,t)+.19*osc(2.31*f,t)
 return unity(room(clip(a+band(N(t),300,4200)*np.exp(-51*t)*1.9,1.8)*np.exp(-t*6),.5,.22))
def line(a,b,c,d,chorus):
 return ([(a,1.5),(a,.5),(a,1),(a,1)] if chorus else [(a,1),(a,1)]+[(a,.5)]*4)+[(a,1),(b,1),(c,1),(d,1)]
thump,snap,hiss,openhat,crash=kick(),clap(),hat(.084),hat(.295),hat(1.46)
toms=[tom(f) for f in (132,104,83)]
gong,boom,rise=chime(hz(83)),bassdrop(),whoosh(beat*6)
for section in range(4):
 chorus=bool(section%2)
 tune=line(71,64,67,71,chorus)+line(69,62,66,69,chorus)+line(71,73,74,76,chorus)
 tune+=[(74,1),(71,1),(69,1),(66,1),(64,1.5),(64,.5),(64,2)]
 pos=section*32
 for j,(m,length) in enumerate(tune):
  d=length*beat*.94;at=pos*beat
  add(lead,squeeze(m,d),at,.126 if not chorus else .092,-.12)
  add(lead,note(m if section!=2 else m+12,d*.96,.98,-.014),at+.008,.123 if section!=2 else .07,.22)
  if chorus or section==2:
   add(brass,broad(m-12,d),at,.145,.22)
  if section==3:add(lead,squeeze(m+12,d*.87),at+.016,.061,-.52)
  if j%4==1 and length>=1:add(lead,squeeze(m+2,.043),at-.046,.086,.46)
  pos+=length
 assert pos==(section+1)*32
 for bar,root in enumerate([28,28,26,26,28,33,26,28]):
  tri=[root+24,root+(27 if root==28 else 28),root+31,root+36]
  start=(section*32+bar*4)*beat
  def on(i):return start+i*step
  march=section==2 and bar<4
  if bar in (0,4):
   add(space,crash,start,.25);add(space,boom,start,.44);add(space,gong,start,.147,-.47)
  if bar==6:add(space,rise,on(8),.28)
  kicks=[0,8] if march else [0,3,7,10,14] if section==1 and bar%2 else [0,4,8,12]
  if bar==7:kicks=[0,4,8,10] if section!=2 else [0,4,8,10,12,13,14]
  for i in kicks:
   at=on(i);add(drums,thump,at,1.03)
   n=round(at*R);t=clock(.245)
   pump[n:n+len(t)]=np.minimum(pump[n:n+len(t)],np.interp(t,[0,.042,.094,.171,.24],[.08,.12,.46,.98,1]))
  for i in ([8] if march else [4,12]):add(drums,snap,on(i),.64)
  for i in range(16):
   if i%4==2:add(drums,openhat,on(i),.245,U(-.27,.27))
   elif not march or i%2==0:add(drums,hiss,on(i),U(.079,.137),U(-.69,.69))
  for j,i in enumerate(([0,3,6,10,12,14] if march else [0,6,10])):
   add(drums,toms[(j+bar)%3],on(i),.29 if march else .172,(-1)**j*.46)
  if bar in (3,7):
   for i in ([9,11,12,13,14,14.5,15,15.5] if bar==7 else [13,14,15]):
    add(drums,snap,on(i),.08+.37*(i-9)/7,U(-.57,.57))
    if i%1==0:add(drums,toms[int(i)%3],on(i),.25,(i-12)*.145)
  for j in range(4):
   d=step*3.92;t=clock(d)
   if j==3 and bar==7:continue
   f=hz(root)
   add(sub,clip(osc(f,t)+.27*osc(2*f,t),1.66)*np.minimum(1,t*225)*np.minimum(1,(d-t)*70),on(j*4),.59)
  for i,n,octave in ([(0,2.8,0),(3,1,12),(4,2,0),(6,1.6,0),(8,3,0),(11,1,12),(12,1,0),(13,2.92,0)] if chorus else [(0,3.94,0),(4,3,0),(7,1,12),(8,4,0),(12,2,0),(14,2,12)]):
   if i>=11 and bar==7:continue
   add(mid,reese(root+octave,n*step,.44+.16*section),on(i),.229 if not march else .147)
  for i in ([0,8] if march else [0,6,10]):
   for k,m in enumerate(tri):
    add(brass,broad(m,step*(7.83 if march else 1.9)),on(i),.093 if not march else .073,(k-1.5)*.37)
  for j in range(8):
   m=tri[[0,2,1,2,0,3,2,1][j]]+12
   add(brass,note(m,step*1.5,.59),on(j*2),.066,(-1)**j*.75)
for j in range(1,4):
 delay=round(R*.75*beat*j)
 lead[delay:]+=lead[:-delay,::-1]*(.228**j)
lead=room(lead,1.21,.33)
brass=room(brass,1.05,.36)
mix=(sub+mid+lead+brass+space)*pump[:,None]+drums
end=round(span*R)
mix[:len(mix)-end]+=mix[end:]
# Warm the high pass with the end of the same loop.
mix=filt(np.concatenate([mix[end-R:end],mix[:end]]),30,'high')[R:]
encode('blacktide-shanty',peak(clip(mix,.635),.9))
del drums,sub,mid,lead,brass,space,mix
# Standalone crossing stinger. Its seed is independent of the song.
rng=np.random.default_rng(753)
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
def export(name):
 wet=mix.copy()
 for i,(dt,v) in enumerate([(.033,.15),(.058,.105),(.091,.087),(.152,.059),(.233,.047),(.35,.031),(.49,.023)]):
  wet[:]+=v*np.roll(mix[:,::-1] if i%2 else mix,round(dt*sr),axis=0)
 out=.89*np.tanh(wet*1.47)
 print(name,'rms',np.sqrt(np.mean(out**2)),'peak',abs(out).max())
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','192k','art/'+name+'.mp3'],input=out.astype('<f4').tobytes(),check=True)
mix=np.zeros((sr*3,2))
t=tvec(1.94)
for offset,pan in [(0,-.55),(.52,.49)]:
 blast=noise(t,38,302)*np.exp(-2.7*t)*3.5+noise(t,470,7600)*np.exp(-15*t)*.53
 blast+=np.sin(2*np.pi*(43*t+4*(1-np.exp(-21*t))))*np.exp(-5*t)*.61
 put(.06+offset,blast*np.minimum(1,t*1260),pan)
put(.821,bell(t,592)*.258,.14)
export('broadside')
