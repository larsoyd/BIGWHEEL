"""Rescore CC0 field recordings for Blacktide. All timings in seconds."""
import numpy as np
from scipy.signal import butter,sosfilt,resample_poly
from pathlib import Path
import json,subprocess
base=Path(__file__).resolve().parent
dest=base.parent/'art'
rate=44100
def read(f):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(f),'-ac','1','-ar',str(rate),'-f','f32le','-']),'<f4')
library={p.stem:read(p) for p in sorted((base/'boarding').glob('*.ogg'))}
def secs(t):return round(rate*t)
def cut(name,start,length,pitch,lo,hi):
 a=library[name][secs(start):secs(start+length)]
 x=resample_poly(a,100,round(pitch*100))
 x=sosfilt(butter(2,[lo,hi],btype='bandpass',fs=rate,output='sos'),x)
 x[:80]*=np.linspace(0,1,80)
 n=min(len(x)//3,secs(.16))
 x[-n:]*=np.linspace(1,0,n)**2
 return np.tanh(x*1.37/max(abs(x)))
parts=[];cues={};head=0
def mix(key,length,*layers):
 global head
 xy=np.zeros((secs(length),2))
 for name,start,span,tempo,offset,vol,pan,lo,hi in layers:
  sig=cut(name,start,span,tempo,lo,hi)
  i=secs(offset)
  for j in range(2):
   delay=round((j*2-1)*-pan*13)
   k=i+max(0,delay)
   n=min(len(sig),len(xy)-k)
   xy[k:k+n,j]+=sig[:n]*vol*np.sqrt(1+pan*(2*j-1))
 count=secs(.09)
 xy[-count:]*=np.linspace(1,0,count)[:,None]**2
 xy=.86*np.tanh(xy*1.52/np.max(abs(xy)))
 cues[key]=[round((head+secs(.06))/rate,6),length]
 data=np.pad(xy,((secs(.06),secs(.12)),(0,0)))
 parts.append(data);head+=len(data)
mix('landfall',3.76,
 ('surf_crash',.69,3.1,1,.04,.74,.18,100,8800),
 ('gull',.06,1.05,.97,.35,.5,-.57,470,8200),
 ('gondola_bell',0,1.74,.65,.07,.94,.09,170,9500),
 ('gondola_bell',0,1.74,.64,.52,.72,.24,170,9600),
 ('gull',1.55,.94,1.07,1.52,.23,.57,500,8300))
mix('hoist',1.05,('rope_hoist',2.06,1.09,1.19,.025,1,-.13,130,8200),('hull_slap',0,.46,.94,.01,.45,.23,90,8000))
mix('helm',.49,('rope_hoist',1.8,.49,1.16,.01,.76,0,180,8800),('metalLatch',0,.22,.68,.02,.63,0,230,10000))
mix('broadside',1.98,
 ('cannon_boom',.03,1.91,.94,0,1,0,43,10800),('cannon_far',4.06,1.64,1.02,.256,.35,-.54,65,6400))
mix('cache',1.13,
 ('metalLatch',0,.23,.79,0,.63,-.16,250,9000),('handleCoins',.05,.72,.85,.078,1,.19,160,10500),
 ('handleCoins2',0,.34,1.17,.32,.64,-.46,500,12200))
mix('draw',.51,('drawKnife1',.02,.36,.9,0,1,.14,280,9300))
mix('saber',.96,('knifeSlice',.018,.43,1.03,0,.96,-.52,155,11300),
 ('drawKnife2',0,.44,.71,.118,1,.32,280,10600),('gondola_bell',0,.61,1.46,.182,.274,.46,740,12000))
mix('danger',.95,('timber_creak_groan',1.06,.89,1.04,.01,.88,-.2,95,6200),('hull_slap',.77,.66,.85,.06,1,.15,48,9500))
mix('wreck',2.25,('timber_creak_groan',1.128,.83,.71,0,1,-.19,84,7100),
 ('big_splash',.027,1.8,.92,.25,.94,.27,50,10600))
mix('kraken',2.77,('big_splash',.04,1.83,.79,0,.77,-.28,60,10000),
 ('timber_creak_groan',1.11,.934,.41,.24,.94,.09,53,2400),('cannon_far',.03,1.61,.88,.52,.36,.35,30,3500))
mix('eight',.77,('handleCoins2',0,.34,.93,.02,.85,.27,440,12000),('handleCoins',.06,.55,1.26,.18,.57,-.37,370,9800))
mix('watch',1.62,('gondola_bell',0,1.35,.72,0,.92,-.19,160,11300),('gondola_bell',0,1.16,.88,.28,.57,.29,160,11300))
data=np.concatenate(parts)
out=dest/'boarding.mp3'
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-codec:a','libmp3lame','-b:a','192k',str(out)],input=data.astype('<f4').tobytes(),check=True)
(dest/'boarding.json').write_text(json.dumps(cues,indent=1)+'\n')
test=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(out),'-ar',str(rate),'-ac','2','-f','f32le','-']),'<f4').reshape(-1,2)
for key,(t,d) in cues.items():
 y=test[secs(t):secs(t+d)]
 assert len(y)==secs(d) and .18<abs(y).max()<1, (key,len(y),abs(y).max())
 print(key,round(20*np.log10(abs(y).max()),1),'peak',round(10*np.log10(np.mean(y*y)),1),'rms')
