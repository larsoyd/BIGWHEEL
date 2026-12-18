"""Eight different ratchet teeth, coin and slide details, and complete register throws."""
import numpy as np
from finish import bell_filter
from forge import R, put
from cabinet import (take, GEARS, TILL, MANUAL, DRAWER, COINS, TRAY, CHEST, CHAIN, OAK,
                     layer, pack, ring, stereo, spill, FLIP, VAULT)
from chassis import BOLT, DISPENSER, engage, recoil

# The clicks are separate physical turns in the adding machine take.
TEETH = [2.159, 4.660, 5.045, 16.213, 19.631, 20.978, 22.829, 25.426]


def drawer(variant, size=0):
    out = stereo([1.08, 1.28, 1.57, 1.84][size])
    sea = variant == 2
    # Strike the key right on drawerTime. The spring runs to the hard stop,
    # then the hammer hits the register bell. Don't retrigger a separate impact.
    layer(out, MANUAL, 1.545, .174, 0, .84, .98)
    layer(out, DRAWER, 8.527, .237, .017, .38, 1.06, -.19, 210, 6700)
    # Dampen only the two ringing modes on the actual register take. The
    # unfiltered key and coins keep their leading edges on small speakers.
    alt = variant == 1
    # Keep the original key on the downbeat. Cut the hammer separately
    # from the antique till so its crest clears the heavy return stroke.
    start = [49.48 if alt else .481, 23.302, 83.834, 97.195][size]
    bell = take(TILL, start, .66+.075*size, [.93,.88,.90,.86][size], 540, 5250)
    bell = bell_filter(bell, 4035, 10, -6 if alt else -3)
    bell = bell_filter(bell, 7095, 7, -2.5)
    # Slot the hammer into the moving tray. Preserve the leading strike,
    # then damp its narrow sustain before it becomes the entire reward.
    time = np.arange(len(bell))/R
    if not sea and (size==1 or (alt and size==0)):
        # These two takes have much stronger upper partials than the shell.
        # Bring out the shell only at contact, without lifting the 4 kHz edge.
        strike = bell_filter(bell, 1514 if size else 1599, 3, 4.2)
        bell += (strike-bell)*np.interp(time,[.08,.16],[1,0])
    bell *= np.interp(time, [0,.073,.215,.6], [1,1,.69,.48])
    put(out, bell, [.169,.19,.198,.216][size], [.90,1.08,1.18,1.34][size], .08)
    if alt:
        layer(out, MANUAL, 10.668, .47, .025, .61, 1, -.12, 110, 5600)
        layer(out, TILL, 57.544, .216, .114, .69, .96)
    else:
        layer(out, MANUAL, 2.224, .558, .059, .52, .95, -.13, 170, 5800)
        layer(out, TILL, 25.112, .269, .104, .78, .91)
    # Initial drive and the return stop sit on opposite ends of the slide.
    # Both are in this one sample. Larger scores turn a second set of gears.
    engage(out, .002, .82+.13*size, 'button' if alt else 'pawl')
    engage(out, .092 if alt else .083, 1.31+.225*size,
           ['rail' if alt else 'drawer','floor','safe','vault'][size])
    layer(out, VAULT, .858, .286, .045, .55, .74, .15, 127, 2450)
    recoil(out, .208, size, sea)
    if size>=2:
        spill(out, .306, .37 if size==2 else .58, 2)
    if size==3:
        layer(out, TILL, 131.64, .348, .134, .64, .73, -.18, 89, 3620)
        layer(out, DISPENSER, .31, .87, .746, .31, .89, .52, 450, 7050)
    layer(out, COINS, 1.249, .61, .246, .43, .91, .37, 480, 8000)
    layer(out, TRAY, 1.375, .534, .357, .37, .87, -.42, 560, 7400)
    layer(out, COINS, 13.757, .26, .57, .19, .84, .28, 510, 7300)
    # The drawer keeps moving under the hammer and scatters change as
    # the key returns. Different material for the close and the open throw.
    layer(out, DRAWER, 8.173 if alt else 8.341, .48, .174, .59, .65, -.21, 127, 1210)
    layer(out, DISPENSER, [.093, .85, 1.47, .405][size], .63+.17*size,
          .219, .49+.069*size, .74, -.52, 430, 6250)
    layer(out, TRAY, 8.686 if alt else 5.712, .48, .304, .50, .76, .64, 310, 5300)
    layer(out, BOLT, 3.445, .264, .266, .41, .67, .15, 160, 2840)
    if sea:
        layer(out, CHEST, .231, .43, .021, .52, .89, -.23)
        layer(out, OAK, 3.014, .36, .111, .64, .93)
        layer(out, CHAIN, .302, .52, .172, .4, .82, .49)
        ship = np.zeros_like(out)
        ring(ship, .206, .37, 1318.51, .89, -.18, True)
        out += ship*np.interp(np.arange(len(out))/R, [.53,.79,1], [1,.84,.74])[:,None]
    return out


def carriage(duration):
    # The shorter transfers use separate edits, keeping metal at its own pitch.
    out = stereo(duration)
    layer(out, DRAWER, 8.178, duration, 0, .60, .96, -.13, 160, 4700)
    layer(out, TILL, 43.268, .289, duration*.38, .52, 1.02, .23, 180, 3400)
    layer(out, BOLT, 3.44, .209, .012, .43, .80, -.28, 167, 4300)
    layer(out, VAULT, .858, .327, .022, .81, .68, .12, 99, 805)
    layer(out, TILL, 139.66, .17, duration*.52, .53, .86, .08, 104, 840)
    return out


def runout(duration):
    # Continuous coin mechanism under long counts. Keep a gap under the
    # return hammer. No additional oscillators or hits on individual ticks.
    out = stereo(duration)
    layer(out, DISPENSER, .921, .72, 0, .67, .88, -.36, 280, 4600)
    layer(out, DRAWER, 8.134, .53, .026, .71, .70, .23, 126, 1580)
    layer(out, GEARS, 4.633, .42, .29, .51, .89, -.19, 150, 3000)
    t = np.linspace(0, 1, len(out))
    return out*(np.minimum(t*11, 1)*np.minimum((1-t)*10, 1)*(.54+.46*t))[:,None]


def render():
    parts = {}
    for i, start in enumerate(TEETH):
        tick = stereo(.061)
        layer(tick, GEARS, start, .059, 0, .73, .84, low=270, high=4500)
        layer(tick, DRAWER, 8.155+i*.061, .042, .006, .5, .79, low=290, high=3100)
        # The tooth excites the case. No low mode on the repeated contacts.
        layer(tick, FLIP, [.175,.699,1.0,2.53,3.233,5.328,6.746,8.273][i],
              .055, .001, .58, .81, low=185, high=930)
        parts[i] = tick
    for i, start in enumerate([13.76, 1.257]):
        parts[8+i] = stereo(.087)
        layer(parts[8+i], COINS, start, .081, 0, .82, .93, low=690, high=7400)
    # A short run of pawls under the last few teeth. No sweeping tone or drum.
    parts[10] = stereo(.41)
    layer(parts[10], GEARS, 4.681, .437, 0, .66, 1.08, low=390, high=5900)
    layer(parts[10], DISPENSER, 1.32, .371, .006, .41, .89, .31, 300, 4350)
    parts[11], parts[12] = drawer(0), drawer(1)
    parts[13] = carriage(.51)
    parts[14] = stereo(.147)
    layer(parts[14], DRAWER, 8.779, .173, 0, .9, 1.02, low=160, high=5700)
    layer(parts[14], TILL, 63.064, .143, 0, .91, .89, 0, 154, 1060)
    parts[15] = drawer(2)
    for size in (1, 2, 3):
        for sea in (False, True):
            parts[16+2*(size-1)+int(sea)] = drawer(2 if sea else int(size==2), size)
    parts[22], parts[23] = carriage(.39), carriage(.26)
    parts[24], parts[25] = runout(.82), runout(.55)
    pack('counter', parts)


if __name__ == '__main__':
    render()
