"""Generate original, velocity-layered cash meter samples for the browser and the proof mix."""
from forge import *
parts=[]
for i in range(8):
 t=clock(.142)
 # Thumb impact, hollow brass rail and ratchet release, with independent decay.
 f=U(.976,1.024);b=clock(.009)
 x=osc((149+234*np.exp(-t*117))*f,t)*np.exp(-t*39)
 x+=.47*osc((341+344*np.exp(-t*96))*f,t)*np.exp(-t*47)
 x+=.47*band(N(t),780,10400)*np.exp(-t*155)
 for ratio,amp,decay in [(526,.42,47),(905,.365,66),(1374,.19,65),(2620,.24,69),(3741,.2,91)]:
  x+=amp*osc(f*ratio*(1+.07*np.exp(-156*t)),t,U(0,5))*np.exp(-t*decay)
 y=stereo(.155)
 put(y,unity(clip(x,1.2)),0,.94)
 put(y,clack(i),.011+.001*i,.51)
 parts.append(y)
parts.append(bassdrop()[:round(.19*R)]*.85)
t=clock(.135);x=.28*band(N(t),3000,11900)*np.exp(-t*96)
for hz in [1542,2495,3971,5138]:x+=osc(hz,t,U(-1,1))*.29*np.exp(-t*U(34,66))
parts.append(room(unity(x),.169,.27))
t=clock(1.81);x=t/1.81;y=stereo(1.81)
# Pressure build, filtered stereo air and a rising electric motor.
for sign in [-1,1]:
 a=band(N(t),140,3200)*.39
 p=62*(1+sign*.012)*2**(x*2.7+.12*np.sin(6*x))
 for j in [1,2,3,7,9]:
  a+=.31*osc(j*p,t,U(.1,6))/np.sqrt(j)
 put(y,clip(a,1.78)*np.minimum(1,90*(1-x))*x**1.45,0,1,sign*.91)
parts.append(y)
y=stereo(.58)
put(y,clack(0),0,.87)
put(y,coins(7,.42),.023,.39)
put(y,bell(1224),.011,.68)
put(y,bell(1852),.069,.49)
parts.append(y)
y=stereo(.93)
put(y,bassdrop(),0,.9);put(y,coins(28,.82),.076,.65);put(y,whoosh(.3,True),0,.34)
put(y,bell(2451),.072,.42)
parts.append(y)
# Travel, receptacle impact and tightly gated ratchet motor.
t=clock(.51);u=t/.51
y=whoosh(.51)*.82
for side in [-1,1]:
 a=(.33*osc((108+665*u**2)*(1+side*.015),t)+.19*osc(220+1330*u**2,t))
 a+=.29*band(N(t),350,5600)
 put(y,a*np.sin(np.pi*u**2)**1.4,0,1,side*.77)
for i in range(6):
 put(y,clack(3)[::2],.03+.067*i,.12+.041*i,.32-.135*i)
parts.append(clip(y,1.4))
y=stereo(.32)
put(y,bassdrop(),0,.72)
put(y,clack(5),.004,.92)
put(y,coins(5,.31),.013,.48)
put(y,bell(896),.012,.35)
parts.append(clip(y,1.6))
t=clock(.085);v=np.exp(-t*50)
x=osc(114+166*np.exp(-124*t),t)+.49*osc(207+544*np.exp(-144*t),t)
x+=.41*band(N(t),170,1500)+.34*osc(639+247*np.exp(-95*t),t)
parts.append(room(clip(x,2.1)*v,.068,.12))
atlas=stereo(.065);offset=[]
for a in parts:
 a=unity(a)*np.minimum(1,np.arange(len(a))[::-1]/(R*.025))[:,None]
 offset.append([len(atlas)/R,len(a)/R])
 atlas=np.concatenate((atlas,a*.89,stereo(.046)))
save('art/counter',atlas);json.dump(offset,open('art/counter.json','w'))
