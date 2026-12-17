"""Mechanical switch, sprung return and the two outcomes of a skull landing."""
from forge import *
from cabinet import BUTTON, SWITCH, FLIP, CATCH, layer, pack
from chassis import engage


def slam(j):
 out = stereo(.295)
 layer(out, BUTTON, [3.008, 5.166, 7.316][j], .08, 0, .69)
 layer(out, SWITCH, [1.384, 5.599, 7.717][j], .128, .003, .56, .94)
 layer(out, FLIP, [.158, 2.529, 6.746][j], .164, .008, .76, .89)
 engage(out, .004, .98, 'button')
 layer(out, CATCH, .143, .162, .031, .31, .88, .15)
 return out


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
release = stereo(.181)
layer(release, BUTTON, 5.283, .12, 0, .69, .96)
layer(release, SWITCH, 2.985, .15, .006, .45)
layer(release, FLIP, .335, .13, .013, .56, .94)
samples = {'push'+str(i): slam(i) for i in range(3)}
samples.update(up=release, escape=skull(False), death=skull(True))
pack('press', samples)
