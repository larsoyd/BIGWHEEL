from forge import *
from scipy.io.wavfile import read
x=stereo(2.15)
# Pressurized release, bubbling resonator and three stepped mechanical landings.
t=clock(.38)
release=osc(83+1070*np.minimum(t/.122,1)**2*np.exp(-t*5.7),t)*np.exp(-t*15)
put(x,clip(release,1.6),.012,.59)
put(x,whoosh(.417),0,.54)
put(x,shouts(1.256),.062,.61)
put(x,bassdrop(),.216,.82)
put(x,coins(45,1.52),.43,.44)
for j in range(4):
 put(x,clack(j),.197+j*.057,.55,.44*j-.66)
 put(x,bell([1046.5,1319,1568,2093][j]),.219+j*.086,.38,.42*(-1)**j)
for j in range(10):
 t=clock(.155)
 zing=(osc(U(521,871)+3400*t,t)+.3*osc(U(1430,2212)+16000*t,t))*np.exp(-t*29)
 put(x,zing,.46+.041*j,.114,U(-.9,.9))
save('art/match',peak(clip(x,1.29)))
music=read('art/neon-royale.wav')[1]/32768.
bed=music[:R*6]*.42
for j in range(3):
 put(bed,x,j*2,.794)
save('../proof/match-demo',peak(clip(bed,1.19)))
