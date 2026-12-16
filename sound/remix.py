"""Punch in the sung phrase, spin the record backwards, then let the sub drop."""
from forge import *
# Trim of Oratorio Chorus, Messiah, c.1916, 8.32-10.26 seconds.
raw=subprocess.check_output(['ffmpeg','-loglevel','error','-i','sound/chorus.flac','-ar',str(R),'-f','f32le','-'])
x=np.frombuffer(raw,'<f4').astype(float)
x=band(x,175,4500)
# Slight varispeed, three takes panned apart. Tame the brightest old disc resonances.
x-=.38*sig.sosfiltfilt(sig.butter(1,[1060,1250],btype='bandpass',fs=R,output='sos'),x)
x+=.59*band(x,1750,4600)
x=clip(x,2.38)
env=uniform_filter1d(x*x,int(.116*R))**.5
x=x*(.235/np.maximum(env,.145))**.78
t=clock(len(x)/R)
x*=curve(t,[0,.04,.74,1.02,1.16,1.8,1.94],[0,1,.95,1.23,1.32,1.2,0])
choir=stereo(2.62)
for pan,rate,delay,g in [(0,1.117,.138,1.16),(-.84,1.11,.152,.43),(.84,1.124,.163,.43)]:
 put(choir,np.interp(t*rate,t,x,right=0),delay,g,pan)
choir=room(choir,1.23,.31,.015)
# Vinyl drag with sample position following the back and forth motion of a hand.
drag=stereo(.63)
t=clock(.38)
speed=curve(t,[0,.04,.11,.14,.23,.33,.38],[-.42,-2.16,-.16,1.64,.1,-.73,0])
needle=.41+np.cumsum(speed)/R
a=band(np.interp(needle,clock(len(x)/R),x),420,5900)
a+=.38*band(N(t),1700,6400)*abs(speed)**.85
a+=.21*osc(1290*speed,t)
put(drag,clip(a,1.42)*np.minimum(120*t,1)*np.exp(-t*5.2),0,.87)
put(drag,clack(2),.107,.66)
put(drag,whoosh(.145),0,.66)
save('art/rewind',peak(drag))
def horn():
 t=clock(.51);out=np.zeros_like(t)
 for f in [366,458,547,729]:
  pitch=f*(1-.18*np.exp(-56*t)-.19*t*t+.004*osc(16,t))
  reed=np.cumsum(pitch)/R
  for i in range(1,13):
   out+=np.sin(2*np.pi*i*reed+U(0,6))*(.62+np.exp(-((i-4)/2)**2))/i**.79
 return unity(room(clip(out,1.08)*curve(t,[0,.022,.105,.27,.39,.51],[0,1,.79,.76,.04,0]),.41,.28))
mix=choir.copy()
put(mix,drag,0,.62)
put(mix,bassdrop(),.133,.51)
for i in range(3):
 y=horn()
 if i<2:y*=np.clip((.083-clock(len(y)/R))*68,0,1)[:,None]
 put(mix,y,[1.52,1.616,1.713][i],.18+.042*i,[-.71,.71,.13][i])
put(mix,coins(33,1.44),1.025,.33)
put(mix,shouts(1.09),1.22,.41)
put(mix,bassdrop(),1.25,.84)
put(mix,whoosh(.36),.88,.42)
for i in range(3):
 put(mix,clack(i),1.24+.099*i,.38,.55*(-1)**i)
mix*=np.minimum(1,clock(2.62)[::-1]*4.35)[:,None]
save('art/hallelujah',peak(clip(mix,1.27)))
