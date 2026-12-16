"""Simulate the browser's synced cue list and tapered releases for the relic playtest."""
from forge import *
from scipy.io.wavfile import read
def load(p):
 return read(p+'.wav')[1]/32768.
def spans(name):
 return json.load(open('art/'+name+'.json'))
data=json.load(open('../tests/chain/timing.json'))
start,show,nextspin,end=[data[k] for k in ('first','showtime','again','end')]
plan=data['plan']
banks={k:load('art/'+v) for k,v in [('meter','counter'),('deck','cabinet-fx'),('chain','chain'),('anthem','hallelujah')]}
index={'meter':spans('counter'),'deck':spans('cues'),'chain':spans('chain'),'anthem':[[0,len(banks['anthem'])/R]]}
roll=stereo(end)
for cue in data['notes']:
 b=cue['bank'];i=cue['sample'];rate=cue.get('rate',1)
 p,d=index[b][i]
 sample=banks[b][round(p*R):round((p+d)*R)]
 v=sig.resample(sample,round(len(sample)/rate))
 t=clock(len(v)/R)
 fade=min(.24*len(t)/R,.133 if len(t)/R>.4 else .026)
 env=np.minimum(1,t/.0011)*np.minimum(1,t[::-1]/fade)
 put(roll,v*env[:,None],start+cue['at'],cue['gain'],cue.get('pan',0))
t=clock(end)
roll*=np.exp(-np.maximum(t-show-plan['end']-.31,0)/.17)[:,None]
# Audio tail check for the rendered cashout before music is added.
print('Final 100 ms peak',round(20*np.log10(abs(roll[-4410:]).max()+1e-8),2),'dB')
assert abs(roll[-4410:]).max()<.003
for n,(p,d) in enumerate(index['chain']):
 v=banks['chain'][round(p*R):round((p+d)*R)]
 assert abs(v[[0,-1]]).max()<.0002
assert len(set(tuple(a) for a in index['chain']))==50
music=load('art/neon-royale')[:len(t)]*curve(t,[0,3.44,3.61,show,show+.13,show+plan['arrive'],show+plan['arrive']+.17,show+plan['end'],show+plan['end']+.46,end],[.47,.47,.21,.21,.066,.066,.24,.24,.47,.47])[:,None]
put(music,load('../proof/Wheel-Mechanism'),0,.92)
put(music,load('../proof/Wheel-Mechanism'),nextspin,.92)
mix=peak(.8*clip(roll+music,1.22),.78)*.78*np.sin(np.minimum(1,t[::-1]/.53)*np.pi*.5)[:,None]**2
save('../proof/RelicChain',mix)
