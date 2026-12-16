"""The meter latch and the rising spill of chips above the floor goal."""
from forge import *

def struck(f,length):
    t=clock(length)
    # Detuned brass tongues. The upper partials die away first.
    y=sum(g*osc(f*r,t)*np.exp(-t*(3.52+r*r*.51))
          for r,g in [(1,.7),(1.003,.48),(2.009,.35),(2.71,.13),(4.1,.11),(5.38,.05)])
    return unity(y*np.minimum(t/.003,1))

def clear():
    x=stereo(1.47)
    put(x,clack(4),0,.57)
    put(x,bassdrop(),.003,.54)
    put(x,clack(8),.025,.25,.19)
    for i,f in enumerate((392,523.25,659.26,783.99)):
        at=(.006,.082,.151,.208)[i]
        put(x,struck(f,1.05),at,.59,-.34+i*.19)
        put(x,bell(f*2),at+.004,.29,-.16+i*.12)
    put(x,coins(18,.63),.19,.25)
    return room(clip(x,1.76),.59,.23)

def spill():
    x=stereo(1.38)
    put(x,whoosh(.235),0,.48)
    put(x,coins(47,.95),.024,.52)
    put(x,clack(3),.007,.39)
    for i,f in enumerate((659.26,783.99,1046.5,1318.51,1567.98,2093)):
        at=(.006,.054,.096,.134,.167,.195)[i]
        pan=-.6+i*.228
        put(x,bell(f),at,.38,pan)
        put(x,struck(f*.5,.92),at,.33,-pan*.62)
    put(x,bassdrop(),.181,.52)
    put(x,struck(523.25,1.02),.192,.47)
    put(x,bell(1568),.287,.21,-.37)
    return room(clip(x,1.73),.52,.23)

buf=stereo(.043)
index={}
for name,x in [('clear',clear()),('over',spill())]:
    t=clock(len(x)/R)
    x=unity(x)*.92*np.minimum(t/.0008,1)[:,None]*np.minimum(t[::-1]/.175,1)[:,None]
    index[name]=[len(buf)/R,len(x)/R]
    buf=np.concatenate([buf,x,stereo(.07)])
save('art/milestones',buf)
with open('art/milestones.json','w') as f:
    json.dump(index,f)
