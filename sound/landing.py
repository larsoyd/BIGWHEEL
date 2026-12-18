"""Continuous recorded motion between the wheel lock and the scoring carriage."""
from functools import lru_cache
import numpy as np
from scipy import signal
from forge import R, put, unity, band, filt, concert
from cabinet import (take, layer, stereo, pack, COINS, TILL, OAK, CHAIN, SAFE,
                     STEEL, DRAWER, VAULT, GEARS, HOPPER, TRAY)
from chassis import BOLT, DISPENSER
from finish import space, bell_filter


def contour(x, points):
    return x*np.interp(np.arange(len(x))/R, *zip(*points))


def unit_rms(x):
    return x/max(1e-7,np.mean(x*x)**.5)


@lru_cache(None)
def field(name, start, duration, speed, low, high):
    raw = concert('boarding/'+name+'.ogg').mean(axis=1)
    a = raw[round(start*R):round((start+duration)*R)]
    return unity(band(signal.resample_poly(a, 100, round(speed*100)),low,high))


def finish(x):
    # Stereo early wash behind a dry central mechanism. A narrow metal resonance
    # mustn't be the loudest part of the release.
    x = bell_filter(x, 3700, .77, -2.3)
    x = filt(x, 47, 'high')
    reflection = signal.fftconvolve(x, space(.63,False), axes=0)[:len(x)]
    x += .225*unit_rms(reflection)*np.mean(x*x)**.5
    x = x/np.max(np.abs(x))
    return .65*np.tanh(x*3.3)+.35*x


def pressure(x, size, shift, sea):
    """Use the actual blast tail and timber as a moving low-mid layer."""
    length = [.34,.43,.54,.64,.72,.91][size]
    out = np.zeros(round(length*R))
    put(out,field('cannon_far',4.05,1.08,.91+.055*shift,51,281),0,1)
    put(out,field('cannon_boom',.084,.52,.69+.04*shift,80,655),.002,.63)
    put(out,take(STEEL,.594,.33,.34+.034*shift,58,515),.012,.49)
    put(out,take(OAK,3.015,.32,.43+.04*shift,60,301),.067,.55)
    if sea:
        put(out,field('hull_slap',.76,.61,.74,70,480),.036,.82)
    push = contour(unit_rms(out),[(0,0),(.026,1),(.106,.96),(length*.69,.66),(length,0)])
    put(x, .68*np.tanh(push*.92)+.14*push, .016, .9)


def air(d, shift, sea):
    # A moving, tuned reflection of actual metal and coins, no oscillator.
    # Broad octave/fifth modes open outwards behind the clear centre channel.
    x = stereo(d)
    start = [.124,.815,1.92][shift]
    for side in (0,1):
        speed = .62+.13*side
        a = take(DISPENSER,start,1.19,speed,100,6500)
        panel = take(STEEL,.58,.47,.29+side*.055,82,4400)
        y = np.zeros(len(x))
        put(y,unit_rms(a),0,.65)
        put(y,unit_rms(panel),.02,.85)
        put(y,unit_rms(field('big_splash',.02,.92,.52+side*.12,124,5300)),.02,.65)
        y = np.tanh(y*1.5)
        f = (164.814 if sea else 174.614)*(1+.006*(side-.5))
        for ratio,vol in [(1,.75),(1.5,.63),(2,.76),(3,.67),(4,.55),(6,.345),(8,.205)]:
            b,a = signal.iirpeak(f*ratio, 26+ratio*7, fs=R)
            mode = unit_rms(signal.lfilter(b,a,y))
            x[:,side] += vol*mode
        x[:,side] += .77*y
    return unit_rms(x)


def bank(x, size, shift, sea, duration):
    # Stir a second set of actual tray and hopper transients out of the first
    # impact. These gather speed behind the ratchet and spill to both sides.
    y = stereo(duration)
    for i in range(3+size):
        u = i/(3+size)
        pos = .12+(.75*duration-.12)*(1-(1-u)**1.35)
        pan = (-1)**(i+shift)*(.25+.60*u)
        layer(y, COINS if i%2 else TRAY,
              ([1.25, 13.756, 17.39] if i%2 else [5.705, 8.706, 1.382])[(i+shift)%3],
              .142, pos, .44+.28*u, .61+.42*u, pan, 460, 6100)
    layer(y, DISPENSER, [.12, 1.1, 1.94][shift], 1.21, .121, .84, .81, -.28, 490, 6400)
    layer(y, DRAWER, 8.152, .66, .148, .74, .48, .25, 125, 1600)
    # A delayed low rolling return. It should survive laptop speakers but
    # stay out of the low octave when the next spin overlaps.
    put(y, field('rope_hoist',1.75,.93,.69,119,1020), .151, .73)
    u = np.arange(len(y))/len(y)
    env = np.interp(u, [0,.1,.26,.52,.73,1], [0,.2,.65,1,.81,0])
    x += .21*unit_rms(np.tanh(2.25*y))*env[:,None]


def glow(x, sea, size, shift):
    # Open the low resonances in the real till bell from the centre out.
    # Only the upper partials emerge later. There is no extra bell attack.
    n = len(x)
    y = np.zeros_like(x)
    root = 164.814 if sea else 174.614
    for i, (ratio,level) in enumerate([(1,.74),(1.5,.62),(2,1),(3,.81),(4,.58),(6,.32)]):
        hz = root*ratio
        speed = hz/1722
        src = take(TILL, 23.303, .85, speed, hz*.74, hz*1.2)
        offset = (.012+.018*i) if size<3 else (.016+.026*i)
        put(y,unit_rms(src[:n]),offset,level,(-1)**(i+shift)*.54)
    t = np.arange(n)/R
    env = np.interp(t,[0,.094,.23,t[-1]*.73,t[-1]],[0,.13,.83,1,0])
    x += .129*unit_rms(y)*env[:,None]


def release(size, shift, sea, duration):
    x = stereo(duration)
    pressure(x,size,shift,sea)
    # Start the wider releases on the shoulders of the central lock.
    # The secondary catch is later as the throw gains mass.
    if size:
        when = [.0,.19,.213,.251,.286,.33][size]
        layer(x, BOLT, [0,.362,42.561,14.351,22.774,46.492][size],
              .245, when, .58+.052*size, .97-.065*size, -.19, 158, 4800)
        layer(x, TILL, 139.66 if size%2 else 70.793, .247, when+.012,
              .69+.10*size, .76-.044*size, 0, 65, 1240)
        layer(x, OAK, 4.67, .229, when+.011, .52+.072*size, .59, 0, 60, 372)
    # Two speeds of moving steel throw the sound away from the lock.
    layer(x, VAULT, .858, .457, .018, .62, .58, -.27, 150, 3400)
    layer(x, SAFE, 15.831, .443, .019, .71, .52+.04*shift, .36, 185, 4600)
    layer(x, BOLT, [22.775,3.444,14.35][shift], .291, .088, .62, .74, -.2, 210, 5800)
    layer(x, DRAWER, 8.128, .77, .138, .57, .76+.075*shift, .22, 150, 4100)
    layer(x, GEARS, [4.646,2.139,19.62][shift], .252, .163, .57, .69, -.24, 240, 5800)
    if sea:
        layer(x, CHAIN, .323, .794, .052, .55, .71, .43, 225, 5320)
        put(x,field('rope_hoist',1.65,1.06,.78,145,2100),.075,.67,-.24)
    # A coin crosses in front of the case, then falls into the far side.
    layer(x, TRAY, [5.693,8.724,1.378][shift], .62, .107, .39, .72, -.65, 540, 6800)
    layer(x, COINS, [1.25,13.74,17.39][shift], .66, .19, .49, .87, .63, 670, 7800)
    if size>1:
        layer(x, HOPPER, 2.158, 1.08, .265, .49, .88, .39, 540, 6200)
        layer(x, TILL, 57.534, .367, .255, .46, .72, -.28, 128, 2500)
    if size>2:
        layer(x, BOLT, 46.49, .313, .352, .59, .72, -.37, 170, 3200)
        layer(x, DISPENSER, .673, 1.03, .394, .51, .91, -.56, 430, 6200)
    # Hold the low end only for the throw. As the air opens, hand over to
    # moving teeth and tray detail, then get out of the way of the count.
    t = np.arange(len(x))/R
    envelope = np.interp(t,[0,.03,.105,.25,duration*.68,duration],[0,.49,1,.91,.59,0])
    x += .26*air(duration,shift,sea)*envelope[:,None]
    bank(x,size,shift,sea,duration)
    glow(x,sea,size,shift)
    if size>=1:
        source = concert('roar.mp3' if size%2 else 'cheer.mp3')
        j = round((4.94+.17*shift)*R)
        crowd = unit_rms(band(source[j:j+len(x)],230,3900))
        swell = np.interp(t,[0,.08,.26,duration*.58,duration],[0,0,.66,1,0])
        x += [.0,.063,.122,.157,.15,.179][size]*crowd*swell[:,None]
    fade = np.minimum(1,(duration-t)/(.24*duration))
    return finish(x*fade[:,None])


def step(i, sea):
    # Chain links and progress lamps get a short answer in the space
    # between blows. The foreground pitch remains on the original lamp.
    x = stereo([.412,.475,.545,.59][i])
    delay = [.113,.166,.212,.242][i]
    if i == 0:
        layer(x, GEARS, 5.035, .226, .011, .83, .74, -.4)
        layer(x, DRAWER, 8.273, .32, .044, .55, .87, .41, 170, 2700)
    elif i == 1:
        layer(x, SAFE, 14.735, .355, .014, .94, .61, -.14, 170, 3500)
        layer(x, TRAY, 5.699, .367, .075, .59, .82, .54, 350, 6700)
    elif i == 2:
        layer(x, TILL, 57.542, .377, .017, .82, .82, .28, 116, 3850)
        layer(x, DISPENSER, 1.24, .435, .091, .81, .82, -.42, 385, 6600)
    else:
        layer(x, VAULT, .86, .36, .008, .94, .68, .24, 110, 3150)
        layer(x, HOPPER, 2.13, .51, .068, .72, .76, -.5, 340, 6200)
    if sea:
        layer(x, CHAIN, .291, .588, .03, .52, .72, -.38, 150, 4100)
    layer(x, BOLT, [14.353,3.445,46.493,22.774][i], .26, delay,
          .7+.08*i, .91-.061*i, .22*(-1)**i, 135, 3700)
    layer(x, OAK, 3.015 if i%2 else 4.67, .215, delay+.012, .72+.079*i,
          .84-.08*i, 0, 69, 918)
    layer(x, COINS, 17.397 if i%2 else 13.744, .27, delay+.037, .52, .83, .42)
    u = np.arange(len(x))/len(x)
    x += (.154+.035*i)*air(len(x)/R,i%3,sea)*np.sin(np.pi*u)[:,None]
    return finish(x*np.minimum(1,(1-u)*4.2)[:,None])


def brake():
    # This is neutral spring tension on every approach, including skulls.
    x = stereo(.33)
    put(x,take(DRAWER,8.12,.39,.91,170,3300)[::-1],0,.63,-.28)
    put(x,field('big_splash',.14,.46,1.12,110,3000)[::-1],.015,.57,.28)
    put(x,take(VAULT,.884,.31,.87,114,1220)[::-1],.009,.82)
    t = np.arange(len(x))/R
    return finish(x*((t/.33)**2)[:,None])


def build():
    clips = {'brake':brake()}
    for sea in (False,True):
        prefix = 'sea-' if sea else ''
        for name,size,variation,length in [
            ('chip0',0,0,.859),('chip1',0,1,.933),('chip2',0,2,.901),
            ('raise0',1,2,1.113),('raise1',1,0,1.135),
            ('match',2,1,1.215),('big',3,2,1.392),
            ('vault',4,1,1.302),('nova',5,0,1.586)]:
            clips[prefix+name] = release(size, variation, sea, length)
        for i in range(4):
            clips[prefix+'step'+str(i)] = step(i,sea)
    pack('landing', clips)


if __name__ == '__main__':
    build()
