"""Original bell, ratchet and lamp contacts for the Big Wheel cabinet."""
from forge import *

def dome(hz, seconds, hardness=1):
    """Split vibration modes of a metal bell, excited by a sprung striker."""
    t=clock(seconds)
    body=stereo(seconds)
    # Opposite sides of the casting ring at slightly different frequencies.
    # A short felt strike excites the high modes without a synth key attack.
    for i,(multiple,weight,decay) in enumerate([
        (.501,.11,.25),(1,1,.62),(1.489,.21,.38),(2.035,.42,.33),
        (2.711,.25,.185),(3.926,.19,.108),(5.186,.15,.074),(6.45,.08,.04)
    ]):
        pitch=multiple*hz
        angle=U(0,6.28)
        a=osc(pitch,t,angle)
        b=osc(pitch+3.1+1.31*i,t,angle+.27)
        env=np.exp(-t/decay)*weight*(hardness if i>=3 else 1)
        body[:,0]+=env*(a+.45*b)
        body[:,1]+=env*(a+.61*b)
    body*=np.minimum(1,t/.0013)[:,None]
    hammer=unity(band(N(t),1500,12400)*np.exp(-t*205))
    put(body,hammer,0,1.66*hardness)
    put(body,hammer,.009,.32)
    return unity(body)

def clear(floor):
    # Distinct hammer patterns and resonators for each stop in the climb.
    # The low knock and initial metal strike stay locked to the full-bar tick.
    patterns=[
        [(0,1046,1.24),(.088,1568,.91),(.182,2093,.58),(.186,784,.49)],
        [(0,1319,1.2),(.064,1046,.83),(.159,1568,1.05),(.263,1568,.77)],
        [(0,1175,1.2),(.092,1760,.79),(.138,2093,.6),(.181,2349,.64),(.224,880,.9)],
        [(0,784,1.08),(.008,1568,.88),(.203,1175,1),(.217,587,.6),(.352,2349,.56)],
        [(0,988,1.2),(.052,1480,.89),(.109,1976,.76),(.216,1175,1),(.265,2349,.58),(.32,1760,.87)],
        [(0,1046,1.32),(.013,523,.75),(.093,1319,.85),(.181,1568,.94),(.277,2093,1),(.38,1568,.72),(.388,784,.77)]
    ]
    x=stereo([1.86,1.72,1.92,2.1,2.06,2.32][floor])
    for i,(at,hz,gain) in enumerate(patterns[floor]):
        put(x,dome(hz,len(x)/R-at,1 if i==0 else .7),at,gain,0 if i==0 else (-1)**i*.19)
    put(x,clack(4),.002,.43)
    put(x,bassdrop(),.004,.34+floor*.028)
    if floor in [1,4,5]:put(x,coins(15+floor*3,1.12),.191,.32)
    if floor in [3,5]:put(x,audience(1.43,floor%3),.202,.32)
    return room(clip(x,1.81),.83+floor*.046,.178)

def lever(id):
    # Wind, spring and ratchet sounds share the same cabinet as the wheel.
    x=stereo(.66)
    if id=='risk':
        put(x,bassdrop(),0,.47);put(x,clack(7),.002,.82)
        put(x,clack(3),.084,.46);put(x,dome(392,.45),.086,.57)
    elif id=='lock':
        put(x,clack(9),0,.56);put(x,dome(1568,.43),.031,.54)
        put(x,coins(12,.53),.046,.36);put(x,dome(2093,.39),.104,.44)
    elif id=='brake':
        put(x,clack(1),0,.88);put(x,clack(4),.032,.5)
        put(x,dome(523,.29),.014,.36);put(x,whoosh(.16),.011,.2)
    elif id=='rescue':
        put(x,whoosh(.17,True),0,.41);put(x,clack(4),.08,.67)
        put(x,dome(1175,.42),.095,.61);put(x,dome(1568,.33),.193,.61)
    elif id=='insert':
        put(x,whoosh(.136),0,.34);put(x,clack(5),.016,.86)
        put(x,clack(2),.092,.63);put(x,dome(659,.405),.094,.56)
    return room(clip(x,2),.37,.13)

def spill():
    # Rapid mechanical BRRING. Vary impact, pan and timing as the striker
    # accelerates. The final unmuted hit rings above the coin spill.
    x=stereo(1.54)
    for i,at in enumerate([0,.058,.108,.151,.189,.223,.253,.28]):
        ring=dome(1318.51 if i%2==0 else 1567.98,.32)
        ring*=np.exp(-clock(.32)*26)[:,None]
        put(x,ring,at,.86+i*.055,(-1)**i*.26)
        put(x,clack(i),at,.23)
    put(x,dome(2093,1.19),.311,.81,-.12)
    put(x,dome(1046.5,1.18),.314,.78,.12)
    put(x,coins(34,.85),.315,.27)
    return room(clip(x,2),.62,.21)

def pip():
    x=stereo(.224)
    put(x,clack(1),0,.41)
    put(x,dome(784,.2),.004,.81)
    return clip(x*np.exp(-clock(.224)[:,None]*11),1.6)

def latch():
    x=stereo(.43)
    put(x,clack(1),0,.66)
    put(x,clack(6),.046,.51)
    put(x,dome(1318.5,.36),.065,.76)
    return room(clip(x,1.85),.42,.12)

buf=stereo(.043)
index={}
samples=[('clear',clear(0)),('over',spill()),('pip',pip()),('latch',latch())]
samples += [('floor'+str(i+1),clear(i)) for i in range(1,6)]
samples += [(name,lever(name)) for name in ['risk','lock','brake','rescue','insert']]
for name,x in samples:
    t=clock(len(x)/R)
    x=unity(x)*.92*np.minimum(t/.0008,1)[:,None]*np.minimum(t[::-1]/min(.2,len(t)/R*.29),1)[:,None]
    index[name]=[len(buf)/R,len(x)/R]
    buf=np.concatenate([buf,x,stereo(.07)])
save('art/milestones',buf)
with open('art/milestones.json','w') as f:
    json.dump(index,f)
