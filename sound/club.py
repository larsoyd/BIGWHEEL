"""Shared Neon Royale and Blacktide synthesizers."""
from forge import *
def hz(m):return 440*2**((m-69)/12)
def note(m,d,shape=.7,slide=0,hard=False):
 t=clock(d);f=hz(m);x=t/d
 pitch=f*(1+.045*np.exp(-78*t)+slide*x**4)
 out=stereo(d)
 for k in range(2):
  wave=np.zeros_like(t)
  for v in range(5):
   a=np.cumsum(pitch*(1+U(-.012,.012)))/R+U(0,1)
   wave+=2*(a%1)-1
  wave/=3
  low=band(wave,95,min(12000,f*2.7))
  treble=band(wave,330,min(14000,f*14+1000))
  out[:,k]=clip(low*1.35+treble*np.exp(-x*4.5)*shape,1.3)*np.clip(900*t,0,1)*np.minimum(1,7-7*x)
 return out
def reese(m,d,wt):
 t=clock(d);f=hz(m);x=t/d
 o=stereo(d)
 for k in range(2):
  a=f*t*(1+.009*(1-2*k))
  w=2*(a%1)-1
  w+=.86*np.sin(2*np.pi*(2.012*a+(.18-.15*x)*osc(f*3,t)))
  form=np.sin(2*np.pi*(x*wt-.15))*.5+.5
  dry=filt(clip(w,3),1100);bright=band(w,740,2400)
  first=band(w,242,680);second=band(w,655,960)
  y=first*(1-form)*2+second*2.8*form+dry*.6+bright*form*.57
  o[:,k]=band(clip(y,2.1),100,7200)*np.minimum(1,t*620)*np.clip(11-11*x,0,1)
 return o
def kick():
 t=clock(.47)
 w=osc(47+135*np.exp(-59*t)+234*np.exp(-440*t)+13*np.exp(-t*9),t)
 y=clip(w*1.13,1.67)*curve(t,[0,.02,.096,.164,.25,.46],[.72,1,.88,.46,.017,0])
 y+=.58*band(N(t),680,8200)*np.exp(-410*t)+.21*band(N(t),100,600)*np.exp(-t*28)
 return unity(y)
def clap():
 t=clock(.43)
 x=.73*osc(185+103*np.exp(-t*70),t)*np.exp(-t*20)
 for n in range(4):put(x,band(N(t),910,8000)*np.exp(-t*(16 if n==3 else 139)),n*.007,.78)
 x+=.47*band(N(t),195,890)*np.exp(-t*19)
 return unity(room(clip(x,2),.34,.4,.01))
def hat(d):
 t=clock(d+.06)
 h=band(N(t),6800,15000)
 h+=band(np.sign(osc(3178,t)*osc(7783,t)*osc(5443,t)),7250,14700)*.43
 return unity(room(clip(h,1.6)*np.exp(-t*5.1/d),.144,.18,.002))
