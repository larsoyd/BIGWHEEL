"""Render original stereo samples and an adaptive electronic score for Big Wheel."""
import numpy as np
from scipy import signal as sig
from scipy.io.wavfile import write
from scipy.ndimage import maximum_filter1d,uniform_filter1d
import json,subprocess
R=44100
rng=np.random.default_rng(8145)
U=rng.uniform
def clock(d):return np.arange(int(round(R*d)))/R
def N(t):return rng.standard_normal(len(t))
def filt(a,f,mode='low',order=2):
 return sig.sosfilt(sig.butter(order,f,btype=mode,fs=R,output='sos'),a,axis=0)
def band(a,lo,hi):return filt(a,[lo,hi],'bandpass')
def unity(a):return a/max(abs(a).max(),1e-8)
def osc(freq,t,offset=0):
 ph=t*freq if np.isscalar(freq) else np.cumsum(freq)/R
 return np.sin(np.pi*2*ph+offset)
def curve(t,xs,ys):return np.interp(t,xs,ys)
def put(buf,x,sec,v=1,pan=0):
 start=int(round(R*sec));end=min(start+len(x),len(buf))
 if end<=start:return
 x=x[:end-start]
 if buf.ndim==2:
  if x.ndim==1:x=x[:,None]
  buf[start:end]+=x*(v*np.sqrt([1-pan,1+pan]))
 else:buf[start:end]+=x*v
def stereo(d):return np.zeros((int(round(d*R)),2))
def room(x,decay,mix,early=.013):
 if x.ndim==1:x=np.stack([x,x],axis=1)
 y=np.zeros_like(x);t=clock(decay)
 for i in [0,1]:
  ir=band(N(t),250,8200)*np.exp(-7*t/decay)*np.clip((t-early)*110,0,1)
  for j in range(10):
   ix=int(U(.004,min(.052,decay))*R);ir[ix]+=U(-6,6)
  y[:,i]=sig.fftconvolve(x[:,i],ir/np.linalg.norm(ir))[:len(x)]
 return x+y*mix
def clip(x,a=1):return np.tanh(x*a)
def peak(x,limit=.93):
 pk=maximum_filter1d(np.abs(x).max(axis=1),int(R*.024))
 gain=uniform_filter1d(np.minimum(1,limit/np.maximum(pk,.001)),int(R*.014))
 return x*gain[:,None]
def save(p,x):
 write(p+'.wav',R,(np.clip(x,-1,1)*32766).astype('int16'))
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i',p+'.wav','-b:a','224k',p+'.mp3'],check=True)
 print(p,len(x)/R,round(10*np.log10(np.mean(x*x)),1),round(abs(x).max(),3),flush=True)
def clack(i):
 # Pawl bending and snapping back. Model impacts against the case, rivet, and spring.
 t=clock(.265)
 y=np.zeros_like(t)
 def impact(offset,amount,tight):
  fast=U(.93,1.08);a=U(.86,1.15)
  excitation=band(N(t),800,12500)*np.exp(-t*U(610,1400))*1.12
  for f,d,g in [(122,.027,.29),(242,.015,.35),(430,.013,.51),(679,.008,.28),(927,.009,.43),(1475,.006,.42),(2319,.009,.36),(3198,.007,.21),(4830,.006,.185),(6422,.009,.13),(7980,.008,.14),(10170,.005,.16)]:
   excitation+=osc(f*fast*(1+.071*np.exp(-290*t))*tight,t,U(-1,1))*np.exp(-t/(d*a))*g*U(.47,1.33)
  excitation+=.62*band(N(t),820,7200)*np.exp(-t/.006)
  put(y,excitation,offset,amount)
 impact(0,1,1)
 impact(U(.005,.009),.58,1.61)
 impact(U(.012,.017),.41,.84)
 impact(U(.021,.029),.23,1.3)
 # The small resonant tail also varies across pins.
 for f in [105,167,326,788,1420,3140,5625]:
  y+=U(.024,.068)*osc(f*U(.982,1.018),t)*np.exp(-t/U(.016,.038))
 return room(unity(clip(y,1.36)),.19,.25,.001)
def rumble():
 t=clock(3.47);u=np.minimum(t/3.45,1)
 vel=12*u*(1-u)**2/1.7778
 phase=3.56*(1-(1-u)**3*(1+3*u))*np.pi*2
 b=unity(band(N(t),47,154))+.21*band(N(t),155,580)
 y=1.5*b*(.38+.15*np.sin(phase*2)+.18*np.sin(phase*7))
 y+=.27*osc(45+vel*69,t)*(.67+.33*np.sin(phase))+.17*osc(161+vel*97,t)
 y+=.12*band(N(t),650,2200)*(.7+.6*np.cos(phase*9))
 y+=.09*band(N(t),3100,10300)*(.75+.39*np.sin(phase*5))
 for j in range(229):
  m=clock(U(.009,.049));pos=U(0,3.35);put(y,band(N(m),320,2600)*np.exp(-m*112),pos,U(.1,.48))
 return unity(room(clip(y,2.4)*vel**.59,.43,.4))
def bassdrop():
 t=clock(1.63)
 y=.7*osc(37+120*np.exp(-t*33)+43*np.exp(-t*3),t)*np.exp(-t*3)
 y+=.45*unity(band(N(t),90,470))*np.exp(-t*5.2)
 y+=.47*band(N(t),575,8500)*np.exp(-t*47)
 return unity(room(clip(y,2.4),.84,.32))
def whoosh(length,reverse=False):
 t=clock(length);x=t/length;v=1-x if reverse else x
 # Air, glissando friction and swept comb filtering.
 a=band(N(t),80,2300)*.66+band(N(t),2400,9100)*v**2*.22
 y=np.zeros_like(t)
 for i in range(1,8):
  y+=osc((54+386*v**2)*i+U(-4,4),t,U(0,5))*.064/np.sqrt(i)
 b=a+y+.47*np.interp(t-.00017-.013*(1-v)**3,t,a)
 return unity(room(clip(b,2.1)*np.sin(x*np.pi)**.91,.54,.48))
from functools import lru_cache
@lru_cache(maxsize=3)
def concert(name):
 data=subprocess.check_output(['ffmpeg','-loglevel','error','-i','sound/'+name,'-ar',str(R),'-ac','2','-f','f32le','-'])
 return np.frombuffer(data,'<f4').reshape(-1,2).astype(float)
def audience(d=1.63,variant=0):
 # Different dynamic portions of actual crowd takes, with individually panned claps.
 t=clock(d);n=len(t)
 start=[5.62,5.79,4.99][variant%3]
 source=concert('roar.mp3' if variant%2 else 'cheer.mp3')
 roll=band(source[round(start*R):round(start*R)+n],165,7200)
 applause=concert('ovation.flac')
 loc=int(.71*R) if d<2 else 0
 claps=np.column_stack([np.resize(applause[loc+j:,0],n) for j in (0,7123)])
 a=unity(roll)*.78+.42*unity(band(claps,440,10500))
 fade=np.sin(np.clip(t/min(.108,d*.19),0,1)*np.pi*.5)**2*np.sin(np.clip(t[::-1]/(d*.43),0,1)*np.pi*.5)**2
 return clip(a,1.48)*fade[:,None]
def shouts(d=1.63):
 return audience(d,int(d*100)%3)

def coins(n,d):
 y=stereo(d)
 for i in range(n):
  t=clock(.27);p=U(.75,1.45)
  a=N(t)*np.exp(-t*650)*.24
  for f,g in [(751,.12),(1660,.31),(2922,.56),(4568,.42),(6438,.31),(10031,.1)]:
   a+=g*osc(f*p,t,U(-.4,.4))*np.exp(-t/U(.009,.051))
  m=U(0,d-.25)**1.17
  put(y,a,m,U(.25,.55),U(-.9,.9));put(y,a,m+U(.04,.093),.14,U(-1,1))
 return unity(room(clip(y,1.65),.37,.27))
def bell(f):
 t=clock(1.48);x=0
 for mul,d,v in [(.5,.19,.096),(1,.34,.42),(1.004,.34,.33),(1.48,.045,.095),(2.09,.21,.23),(2.727,.078,.164),(3.72,.092,.116),(4.415,.037,.14),(5.1,.043,.19),(6.88,.023,.09)]:
  x+=osc(mul*f,t)*v*np.exp(-t/d)
 return unity(room(clip(x,1.34),.75,.39))
def prize(big):
 d=3 if big else 1.24
 a=stereo(d);put(a,bassdrop(),0,.72)
 if big:
  put(a,shouts(),.014,.65);put(a,coins(84,2.1),.23,.56)
  for i in range(3):
   put(a,bell([1046,1318,1567][i]),.065+.174*i,.52,-.4+.4*i)
   put(a,bassdrop(),.53+.25*i,.42)
  for i in range(8):put(a,bell([783,1046,1318,1568][i%4]),.712+i*.097,.265,U(-.75,.75))
  put(a,whoosh(1.61,True),.44,.36)
 else:
  put(a,coins(19,.82),.077,.56);put(a,bell(1319),.012,.47,-.25);put(a,bell(1568),.085,.45,.25)
 return peak(clip(a,1.56))
def pack():
 objects={'pin'+str(i):clack(i) for i in range(10)}
 objects.update(motor=rumble(),slam=bassdrop(),launch=whoosh(.87,True),wind=whoosh(1.94),small=prize(False),jack=prize(True),rain=coins(97,2.41),fail=whoosh(1.4,True),chip=coins(6,.42))
 objects={k:unity(v) for k,v in objects.items()};atlas={};s=stereo(.06)
 for name,x in objects.items():
  atlas[name]=[round(len(s)/R,6),len(x)/R]
  s=np.concatenate([s,.935*x,stereo(.05)])
 save('art/cabinet-fx',s)
 json.dump(atlas,open('art/cues.json','w'))
 def spin(d,span):
  out=stereo(d+.34)
  def shot(name,at,v,rate=1,pan=0):
   a=objects[name];put(out,sig.resample(a,round(len(a)/rate)),at,v,pan)
  shot('motor',0,.47);shot('slam',0,.54,1.11);shot('launch',0,.53,.97);shot('wind',.51,.27,1.08)
  u=np.linspace(0,1,3001)
  pts=np.interp(np.arange(.5,span),span*(1-(1-u)**3*(1+3*u)),u)*d
  for j,pos in enumerate(pts):
   v=pos/d
   shot('pin'+str((j*7)%10),pos,.45+.25*v,.94+.15*np.sin(j*13.9)+.17*(1-v),.21*np.sin(.56*j))
  shot('pin8',d-.044,.71,.72);shot('slam',d-.038,.39,1.48)
  return peak(out)
 a=spin(3.45,56);b=spin(3.45,51)
 save('../proof/Wheel-Mechanism',a)
 mix=stereo(11.25);put(mix,a,0,.91);put(mix,objects['small'],3.45,.84);put(mix,b,4.87,.91);put(mix,objects['jack'],8.32,.93)
 save('../proof/game-fx',peak(mix))
if __name__=='__main__':pack()
