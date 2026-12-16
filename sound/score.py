"""Neon Royale. Original 160 BPM stereo club production, one 32-bar loop."""
from forge import *
from scipy.io.wavfile import read
B=.375;Q=B/4;measures=32;duration=B*4*measures
def bus():return stereo(duration+2.25)
def hz(m):return 440*2**((m-69)/12)
def note(m,d,shape=.7,slide=0,hard=False):
 t=clock(d);f=hz(m);x=t/d
 pitch=f*(1+.045*np.exp(-78*t)+slide*x**4)
 out=stereo(d)
 for k in range(2):
  wave=np.zeros_like(t)
  for v in range(5):
   a=np.cumsum(pitch*(1+U(-.012,.012)))/R+U(0,1)
   wave+=2*(a%1)-1
  wave/=3
  low=band(wave,95,min(12000,f*2.7))
  treble=band(wave,330,min(14000,f*14+1000))
  out[:,k]=clip(low*1.35+treble*np.exp(-x*4.5)*shape,1.3)*np.clip(900*t,0,1)*np.minimum(1,7-7*x)
 return out
def reese(m,d,wt):
 t=clock(d);f=hz(m);x=t/d
 o=stereo(d)
 for k in range(2):
  a=f*t*(1+.009*(1-2*k))
  w=2*(a%1)-1
  w+=.86*np.sin(2*np.pi*(2.012*a+(.18-.15*x)*osc(f*3,t)))
  form=np.sin(2*np.pi*(x*wt-.15))*.5+.5
  dry=filt(clip(w,3),1100);bright=band(w,740,2400)
  first=band(w,242,680);second=band(w,655,960)
  y=first*(1-form)*2+second*2.8*form+dry*.6+bright*form*.57
  o[:,k]=band(clip(y,2.1),100,7200)*np.minimum(1,t*620)*np.clip(11-11*x,0,1)
 return o
def kick():
 t=clock(.47)
 w=osc(47+135*np.exp(-59*t)+234*np.exp(-440*t)+13*np.exp(-t*9),t)
 y=clip(w*1.13,1.67)*curve(t,[0,.02,.096,.164,.25,.46],[.72,1,.88,.46,.017,0])
 y+=.58*band(N(t),680,8200)*np.exp(-410*t)+.21*band(N(t),100,600)*np.exp(-t*28)
 return unity(y)
def clap():
 t=clock(.43)
 x=.73*osc(185+103*np.exp(-t*70),t)*np.exp(-t*20)
 for n in range(4):put(x,band(N(t),910,8000)*np.exp(-t*(16 if n==3 else 139)),n*.007,.78)
 x+=.47*band(N(t),195,890)*np.exp(-t*19)
 return unity(room(clip(x,2),.34,.4,.01))
def hat(d):
 t=clock(d+.06)
 h=band(N(t),6800,15000)
 h+=band(np.sign(osc(3178,t)*osc(7783,t)*osc(5443,t)),7250,14700)*.43
 return unity(room(clip(h,1.6)*np.exp(-t*5.1/d),.144,.18,.002))
drums=bus();sub=bus();chords=bus();synth=bus();fx=bus();bass=bus()
ducker=np.ones(len(drums))
k=kick();c=clap();hi=hat(.078);op=hat(.28);cy=hat(1.43)
bellFX=bell(1567)
impact=bassdrop();woosh=whoosh(2.93)
for j in range(measures):
 start=B*4*j
 part=j//8
 phrase=j%8
 root=[29,29,25,25,32,32,27,24][phrase]
 major=phrase in (2,3,4,5,6,7)
 fill=phrase in (3,7)
 pattern=[0,4,8,12] if part!=1 else [0,3,7,10,14]
 if part==2 and phrase<4:pattern=[0,8]
 if phrase==7:pattern=[0,4,8] if part!=2 else [0,4,8,10,11,12,13,14]
 if phrase==0:
  put(fx,cy,start,.27);put(fx,impact,start,.52)
 if phrase==6:put(fx,woosh,start,.31)
 for i in pattern:
  pos=start+i*Q;put(drums,k,pos,.99)
  lat=int(pos*R);t=clock(.24);side=curve(t,[0,.044,.09,.16,.24],[.084,.12,.43,.98,1])
  ducker[lat:lat+len(t)]=np.minimum(ducker[lat:lat+len(t)],side)
 for i in [4,12] if part!=2 or phrase>=4 else [8]:
  put(drums,c,start+i*Q,.598)
 if fill:
  for i in ([9,11,13,14,14.5,15,15.5] if phrase==7 else [13,15]):
   put(drums,c,start+Q*i,.06+.33*(i-9)/6.5,U(-.32,.32))
 for i in range(16):
  if i%4==2:put(drums,op,start+i*Q,.24,U(-.28,.28))
  elif part!=2 or i%2==0:put(drums,hi,start+i*Q+0,U(.056,.136),U(-.72,.72))
 for i,length in ([(0,3.8),(6,2.7),(10,1.68),(12,3.5)] if part==1 else [(0,3.85),(4,3.84),(8,3.8),(12,3.87)]):
  pos=start+Q*i;d=Q*length;t=clock(d)
  if phrase==7 and i>=12:continue
  p=hz(root)
  put(sub,clip(osc(p,t)+.27*osc(2*p,t),1.6)*np.clip(t*205,0,1)*np.clip((d-t)*70,0,1),pos,.59)
 if part!=2 or phrase>2:
  for mark,length,step in [[0,2.8,0],[3,1,12],[4,2,0],[6,1.6,0],[8,3,0],[11,1,12],[12,1,0],[13,2.9,0]] if part in (1,3) else [[0,3.7,0],[4,3,0],[7,1,12],[8,4,0],[12,2,0],[14,2,12]]:
   if phrase==7 and mark>=11:continue
   put(bass,reese(root+step,Q*length,.44+part*.19),start+mark*Q,.255)
 tri=[root+24,root+27+major,root+31,root+36]
 for mark in ([0,6,10] if part!=2 else [0,8]):
  for key in tri:
   put(chords,note(key,Q*(7.8 if part==2 else 1.79),1.06),start+Q*mark,.106 if part!=2 else .117)
 if part in [0,3]:
  riff=[[65,72,77,75,72,68],[65,72,75,77,80,75],[65,68,73,72,68,72],[65,77,80,77,75,72],[68,72,75,80,79,75],[68,72,75,80,84,82],[63,67,70,75,79,77],[60,64,67,72,76,79]][phrase]
  for n,m in enumerate([0,3,6,9,10,14]):
   if phrase==7 and n>2:continue
   key=riff[n];d=Q*[2.44,1.8,2.27,.86,2.67,1.38][n]
   lead=note(key,d,1.18, -.07 if n==4 else .012)
   put(synth,lead,start+m*Q,.168)
   if part==3:put(synth,note(key-12,d,.6),start+m*Q,.112)
 elif part==1:
  for n in [2,6,10,14]:
   put(synth,bellFX,start+Q*n,.125,.6*np.sin(n))

 else:
  for n in range(0,16,2 if phrase<4 else 1):
   put(synth,note(tri[(n*5+n//2)%4]+12,Q*1.3,.22+phrase*.18),start+Q*n,.121,np.sin(.95*n)*.68)
for i in [1,2,3]:
 dt=round(R*.75*B*i);synth[dt:]+=synth[:-dt,::-1]*(.26**i)
synth=room(synth,1.32,.35)
chords=room(chords,.85,.39)
mix=(synth+chords+bass+sub+fx)*ducker[:,None]+drums
start=round(duration*R)
mix[:len(mix)-start]+=mix[start:]
mix=mix[:start]
mix=filt(mix,31,'high')
print('mix RMS',np.sqrt(np.mean(mix**2)),'peak',abs(mix).max());mix=peak(clip(mix,.64),.91)
save('art/neon-royale',mix)
sound=read('../proof/game-fx.wav')[1]/32768
out=mix[:len(sound)]*.48+sound*.86
save('../proof/BigWheel-Arcade',peak(clip(out,1.04),.925))
