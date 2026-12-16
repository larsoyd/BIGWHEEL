"""Render the production payout scheduler offline for the soundcheck and jackpot reel."""
from forge import *
from scipy.io.wavfile import read
def load(p):return read(p+'.wav')[1]/32768.
def meter(points):
 cmd="import {sounds,tally} from './src/tally.js';console.log(JSON.stringify(sounds(tally("+str(points)+"))))"
 cues=json.loads(subprocess.check_output(['node','--input-type=module','-e',cmd]))
 atlas=load('art/counter')
 spans=json.load(open('art/counter.json'))
 out=stereo(3.2)
 for cue in cues:
  start,length=spans[cue['sample']]
  v=atlas[round(start*R):round((start+length)*R)]
  put(out,sig.resample(v,round(len(v)/cue['rate'])),cue['at'],cue['gain']*.84,cue['pan'])
 return out
t=clock(6.32)
mix=load('art/neon-royale')[:len(t)]*curve(t,[0,3.44,3.5,4.68,4.79,5.46,6,6.32],[.47,.47,.052,.052,.31,.47,.47,0])[:,None]
put(mix,load('../proof/Wheel-Mechanism'),0,.92)
put(mix,load('art/hallelujah'),3.45,.64)
put(mix,meter(500),3.469)
data=load('art/cabinet-fx')
start,dur=json.load(open('art/cues.json'))['rain']
rain=data[int(R*start):int(R*(start+dur))]
put(mix,sig.resample(rain,int(len(rain)/1.39)),4.70,.29)
save('../proof/prize',peak(.83*clip(mix,1.42),.78)*.68*np.minimum(1,t[::-1]*8)[:,None])
check=stereo(9.92)
for n,at in [(25,.06),(150,1.73),(500,3.83),(3200,6.51)]:
 put(check,meter(n),at)
save('../proof/CountUp',peak(.84*clip(check,1.36),.79))
