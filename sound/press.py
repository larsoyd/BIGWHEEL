"""Mechanical switch, sprung return and the two outcomes of a skull landing."""
from forge import *
# Cut just the leading edge of a real handclap, without the audience tail.
source=band(concert('ovation.flac'),320,9900)
at=np.argmax(np.abs(source[R//2:-R]).max(axis=1))+R//2
palm=source[at-130:at-130+len(clock(.118))]
palm=unity(palm)*np.exp(-clock(.118)*27)[:,None]
def slam(j):
 t=clock(.39);out=stereo(.39)
 pitch=1+j*.025
 # Fast initial contact, stop against the cabinet, then a small latch rebound.
 put(out,clack(3+j),0,.38)
 for delay,amp,pan in [(.010,.92,0),(.014,.71,-.35),(.020,.43,.36)]:
  put(out,palm,delay,amp,pan)
  put(out,unity(band(N(t),682,4940))*np.exp(-t*95),delay,amp*.71,pan)
 body=osc(pitch*(66+120*np.exp(-50*t)),t)*np.exp(-17.5*t)*.78
 body+=.52*osc(pitch*(149+67*np.exp(-132*t)),t)*np.exp(-35*t)
 body+=.26*osc(pitch*337,t)*np.exp(-48*t)
 put(out,body*np.minimum(1,t/.0012),.009,.95)
 put(out,clack(j),.039,.14,.13)
 return room(clip(out,1.55),.24,.159,.009)
def skull(fatal):
 d=1.6 if fatal else .97;t=clock(d);x=stereo(d)
 put(x,clack(5),0,.76)
 for i,f in enumerate([113,169,278,479,743,1064,2013]):
  g=(1-.39*np.minimum(1,t/.62)**.76) if fatal else (1-.12*np.minimum(1,t/.25))
  put(x,osc(f*g,t)*np.exp(-(4.3+i*1.11)*t),.012,.51/(1+i*.25),.33*(-1)**i)
 put(x,osc((43+69*np.exp(-t*23)) if fatal else 93,t)*np.exp(-t*6),.039,.66)
 put(x,band(N(t),230,1274)*np.exp(-t*11),.021,.57)
 if not fatal:
  put(x,clack(2),.164,.4)
  put(x,bell(880),.19,.28,-.1)
 return room(clip(x,1.17),.49,.29)
release=stereo(.24);put(release,clack(9),.002,.9);put(release,clack(13),.019,.42)
samples={'push0':slam(-1),'push1':slam(0),'push2':slam(1),'up':release,'escape':skull(False),'death':skull(True)}
buf=stereo(.042);index={}
for name,x in samples.items():
 t=clock(len(x)/R)
 x=unity(x)*.9*np.minimum(1,t/.0007)[:,None]*np.minimum(1,t[::-1]/.069)[:,None]
 index[name]=[len(buf)/R,len(x)/R];buf=np.concatenate([buf,x,stereo(.05)])
save('art/press',buf)
json.dump(index,open('art/press.json','w'))
