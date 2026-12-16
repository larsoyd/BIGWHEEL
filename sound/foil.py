"""Card handling, the pre-reveal suction and the gold-only crowd hit."""
from forge import *
def paper(d=.484):
 t=clock(d);x=stereo(d);env=np.sin(t*np.pi/d)
 put(x,band(N(t),1630,12545)*env**2,0,.26)
 for i in range(77):
  k=clock(U(.007,.032));p=U(.003,d*.84)
  y=band(N(k),U(890,2890),U(5650,15690))*np.exp(-k*U(111,330))
  put(x,y,p,U(.069,.47)*np.sin(p*np.pi/d),U(-.84,.84))
 put(x,clack(6),d*.69,.48)
 return unity(room(clip(x,1.56),.211,.29))
def flip(i):
 d=.69+i*.129;t=clock(d);out=stereo(d)
 put(out,clack(12+i),.002,.86)
 put(out,band(N(t),179,640)*np.exp(-t*48),0,.51)
 put(out,osc(54+166*np.exp(-t*35),t)*np.exp(-t*14),0,.82)
 put(out,bell([1046,1318,1567][i]),.014,.51)
 if i:
  put(out,bell(2092),.083,.326);put(out,coins(7,.47),.037,.42)
 if i==2:
  put(out,whoosh(.347,True),0,.39);put(out,bell(2349),.139,.34)
 return out
peel=stereo(.704);put(peel,paper(.52),0,.97);put(peel,whoosh(.46),.09,.61)
for i in range(3):put(peel,clack(i),.33+i*.078,.621,-.52+i*.52)
lift=stereo(.92);t=clock(.86)
put(lift,whoosh(.824),0,.69)
put(lift,osc(66*(1+t**3*3),t)*np.sin(t*np.pi/.86)**2,0,.39)
put(lift,bell(1661)[::-1][-round(.662*R):],.157,.316)
for j in range(9):put(lift,clack(j),.071+.72*(1-(1-j/9)**1.39),.238+.037*j,(-1)**j*.32)
gold=stereo(3.43)
put(gold,bassdrop(),0,.966);put(gold,clack(9),.009,.8)
put(gold,whoosh(.731,True),0,.73)
for i,f in enumerate([523.25,783.99,1046.5,1319,1568,2093]):
 put(gold,bell(f),.011+.061*i,.63-i*.039,.45*(-1)**i)
put(gold,coins(34,1.37),.19,.47)
put(gold,audience(3.11,2),.057,.875)
put(gold,audience(2.42,1),.266,.439)
x=concert('ovation.flac')[:round(R*3)]
put(gold,unity(x),.365,.52)
put(gold,bassdrop(),.30,.43)
clips=dict(peel=peel,flip=paper(.264),common=flip(0),rare=flip(1),epic=flip(2),lift=lift,gold=gold,claps=audience(2.15,1),hall=audience(2.94,2))
buf=stereo(.052);index={}
for name,x in clips.items():
 t=clock(len(x)/R);d=t[-1]
 x=unity(clip(x,1.184))*np.minimum(t/.0018,1)[:,None]*np.sin(np.minimum(1,t[::-1]/min(d*.29,.58))*np.pi*.5)[:,None]**2
 index[name]=[len(buf)/R,len(x)/R];buf=np.concatenate([buf,x*.896,stereo(.052)])
save('art/foil',buf)
json.dump(index,open('art/foil.json','w'))
