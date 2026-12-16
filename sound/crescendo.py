"""Original 160 BPM layers, phase-locked to Neon Royale, and short cabinet interactions."""
from forge import *
from scipy.io.wavfile import read
b=.375;q=b/4;cycle=12
def tone(f,d=.25,kind=1):
 t=clock(d)
 # Stamped brass with an inharmonic rim and a plate return.
 y=sum(amp*osc(f*r*(1+.024*np.exp(-90*t)),t)*np.exp(-t*decay/d)
       for r,amp,decay in [(1,.65,6),(1.428+.109*kind,.39,8),(2.171,.184,9),(3.48,.21,13),(4.572,.195,14)])
 y+=.24*band(N(t),1630,10420)*np.exp(-t*355)
 return room(unity(clip(y,1.58)),.3,.24,.003)
def puff(d,up):
 t=clock(d);v=t/d if up else 1-t/d
 y=.55*band(N(t),512,4200)+.33*osc(135+551*v**2,t)+.27*osc(77+214*v,t)
 return room(clip(y,1.4)*np.sin(np.pi*t/d)**1.55,.14,.28)
def ui():
 clips=[]
 for i,(name,f,d) in enumerate([
  ('hover',1563,.082),('press',276,.123),('open',456,.313),('close',352,.252),
  ('toggleOn',1256,.197),('toggleOff',784,.169),('reject',121,.173),
  ('gallery',786,.42),('inspect',930,.54),('pairs',645,.46),('stats',1150,.345),
  ('style',225,.439),('deal',940,.466),('reroll',1227,.66),('restart',384,.6),
  ('secure',1007,.93),('bank',550,.71),('rare',1661,.93),('epic',1372,1.115),
  ('legend',732,1.412),('advance',438,.51),('goal',1347,.672),('win',845,1.6),
  ('wheel',760,.083),('settings',585,.323),('help',1035,.278),('nudge',667,.354),
  ('hearts',885,.315),('diamonds',1453,.32),('spades',533,.35),('preview',1276,.37),
  ('collect',937,.39),('speed',1486,.37),('effects',1761,.38),('music',1144,.4),
  ('choir',696,.395),('conf',321,.45),('land',190,.36),('last',494,.43)]):
  a=stereo(d);t=clock(d)
  if name in ['hover','press','wheel','reject','last','land','conf']:
   put(a,clack(i),0,.77);put(a,tone(f,d*.89),.005,.61)
   if name in ['reject','last','conf']:put(a,tone(f*.742,d*.69),.065,.6)
   if name=='land':put(a,bassdrop(),0,.72)
  elif name in ['legend','epic','rare','secure','win','bank','goal']:
   put(a,bassdrop(),0,.62)
   put(a,coins(11,d*.83),.06,.53)
   for k,r in enumerate([.5,.75,1,1.26,1.5,2]):
    put(a,tone(f*r,d*.69,k),d*.055*k,.45,(-1)**k*.37)
   if name in ['legend','win','epic']:put(a,shouts(d*.96),.01,.71)
   if name in ['legend','win']:put(a,whoosh(d*.716,True),0,.62)
  elif name in ['deal','reroll','gallery','pairs']:
   for j in range(3 if name!='pairs' else 2):
    put(a,puff(d*.39,True),j*d*.216,.545,(-1)**j*.51)
    put(a,clack(i+j),j*d*.216+d*.055,.72)
    put(a,tone(f*(1+j*.21),d*.7),j*d*.216+.034,.47)
  else:
   up=name not in ['close','toggleOff']
   put(a,clack(i),0,.8)
   put(a,puff(d*.628,up),0,.57)
   put(a,tone(f,d*.69),.008,.64,-.124)
   put(a,tone(f*(1.442 if up else .624),d*.76),d*.219,.61,.143)
   if name in ['inspect','restart','advance','effects','style','choir']:put(a,whoosh(d*.91,True),.014,.51)
  env=np.minimum(1,t/.00084)*np.sin(np.minimum(1,t[::-1]/(d*.39))*np.pi*.5)**2
  clips.append((name,.9*unity(clip(a,1.21))*env[:,None]))
 offsets={};mix=[stereo(.06)];start=len(mix[0])
 for name,signal in clips:
  offsets[name]=[start/R,len(signal)/R]
  mix.extend([signal,stereo(.035)]);start+=len(signal)+len(mix[-1])
 json.dump(offsets,open('art/feedback.json','w'))
 save('art/feedback',np.concatenate(mix))
def music():
 # The only percussion is in the main 48-second track. The four eight-bar
 # harmonic parts follow its exact root sequence, without kicks, snares or hats.
 reeds=stereo(14);brass=stereo(14);rush=stereo(14);halo=stereo(14)
 def stab(f,d):
  t=clock(d);x=t/d;y=stereo(d)
  for j in range(2):
   g=f*(1+.008*(j*2-1))*(1+.013*np.sin(32*t)+.23*np.exp(-t*89)-.046*x**3)
   ph=np.cumsum(g)/R
   a=2*(ph%1)-1
   w=a+.78*osc(2*g,t,2.13*np.sin(2*np.pi*ph)*np.exp(-t*7))+.481*np.sin(2*np.pi*ph*1.493)
   w=band(clip(w,2.1),121,3342)
   y[:,j]=(w*.63+band(w,611,1750)*(.21+1.6*np.sin(x*np.pi)))*np.minimum(1,151*t)*np.minimum(1,15-15*x)
  return y
 def choir(f,d):
  t=clock(d);x=t/d
  g=f*(1+.012*osc(5,t)+.06*np.exp(-t*35))
  y=stereo(d)
  for j in range(2):
   w=sum((np.cumsum(g*U(.978,1.022))/R+U(0,1))%1-.5 for k in range(6))
   y[:,j]=(band(w,565,936)+band(w,1355,1710)*1.43+band(w,2356,3433))*np.sin(x*np.pi)**.64
  return unity(clip(y,1.2))
 for bar,root in enumerate([29,29,25,25,32,32,27,24]):
  start=bar*4*b;freq=440*2**((root-69)/12)
  for i,ratio,length in [(0,2,5.82),(6,3,3.8),(10,2,5.97)]:
   line=stab(freq*ratio,q*length);t=clock(len(line)/R)
   put(reeds,line*(np.minimum(t/.088,1)*np.minimum(t[::-1]/.078,1))[:,None],start+i*q,.54)
  for i,ratio,length in [(0,4,2.7),(6,6,3.5),(10,8,2.4),(14,6,1.93)]:
   note=stab(freq*ratio,q*length)
   put(brass,note,start+i*q,.55)
  for m in [0,8]:
   for ratio in [4,5 if bar>=2 else 4.7568,6,8]:
    put(rush,choir(freq*ratio,.748),start+m*q,.273,U(-.38,.38))
  for j in range(8):
   line=stab(freq*[8,12,16,12,8,12,16,16][j],.153)
   t=clock(.153);put(halo,line*np.sin(np.pi*t/.153)[:,None],start+j*2*q,.152,np.sin(j*2.7)*.63)
  if bar in [2,6]:put(halo,whoosh(2.94),start,.17)
 for name,x in [('reeds',reeds),('brass',brass),('rush',rush),('halo',halo)]:
  x=room(x,1.13,.28)
  n=round(cycle*R);x[:len(x)-n]+=x[n:]
  x=filt(x[:n],83,'high')
  if name!='rush':
   t=clock(cycle)%b;x*=curve(t,[0,.025,.115,.26,.375],[.256,.27,.87,1,.256])[:,None]
  x=unity(clip(x,1.73))*.93
  save('art/'+name,x)
 # Brief listening comparison through the actual layer gains at each stage.
 sample=read('art/neon-royale.wav')[1][:R*12]/32768.*.47
 t=clock(12)
 for name,gain,at in [('reeds',.29,1.5),('brass',.31,4.5),('rush',.31,7.5),('halo',.26,9)]:
  stem=read('art/'+name+'.wav')[1]/32768.
  sample+=stem*gain*.47*np.clip((t-at)/.264,0,1)[:,None]
 save('../proof/HighRoller',peak(sample*1.26,.876)*np.minimum(1,t[::-1]/.36)[:,None])
if __name__=='__main__':ui();music()
