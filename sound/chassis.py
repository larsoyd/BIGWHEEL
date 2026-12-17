"""Physical frame and recoil layers. Each profile is a different recorded stroke."""
from functools import lru_cache
import numpy as np
from cabinet import take, layer, TILL, OAK, VAULT, FLIP, SAFE
from forge import clock, put, unity

BOLT = 637646
DISPENSER = 361346

# Register start, speed, trunk contact, speed, vault strike, return delay,
# reinforcement frequency, decay. Heavy stops get a second physical movement.
STROKES = {
    'button': (63.067, 1.00, 4.670, .81, .86, .049, 91, .042),
    'key':    (25.112, 1.03, 4.670, .97, .86, .054, 84, .048),
    'lock':   (70.793, .80, 3.015, .96, 1.04, .079, 71, .074),
    'pawl':   (139.66, .83, 4.670, .68, .86, .063, 81, .052),
    'drawer': (131.64, .77, 4.670, .61, 1.04, .081, 69, .073),
    'rail':   (57.544, .90, 3.015, 1.10, .86, .076, 75, .071),
    'floor':  (70.793, .71, 4.670, .55, 1.04, .105, 66, .090),
    'safe':   (131.64, .67, 3.015, .83, .86, .111, 62, .103),
    'vault':  (139.66, .60, 4.670, .47, 1.04, .133, 56, .126),
}


@lru_cache(maxsize=None)
def stroke(name):
    start, speed, wood, rate, latch, back, freq, decay = STROKES[name]
    t = clock(decay*5)
    body = np.zeros(len(t))
    # A slowed return beside a natural-speed contact is audible even on
    # speakers that don't reproduce the lowest mode.
    put(body, take(TILL, start, .254, speed, 65, 640), 0, .94)
    put(body, take(OAK, wood, .216, rate, 49, 880), .009, .80)
    put(body, take(VAULT, latch, .19, speed*.76, 78, 860), back*.47, .54)
    put(body, take(FLIP, 3.233 if rate>.75 else 6.746, .135, speed*.57, 120, 780), back, .43)
    # Parallel saturation on the frame alone fills out the recoil without
    # catching the key, bell, music, or the sharp edges of the coin spray.
    body += .65*np.tanh(body*2.6)
    p = 2*np.pi*freq*t
    mode = np.sin(p)+.32*np.sin(2*p)+.16*np.sin(3*p)
    # The larger masses carry further into the tail. Excite the case
    # with a real trunk landing beneath the safe or vault's higher modes.
    if name in ('floor','safe','vault'):
        put(body, take(OAK, 3.015, .32, freq/76, 41, 183), .066, .82)
    body += mode*np.exp(-t/(decay*1.12))*np.minimum(1,t/.006)*(1.85 if name=='vault' else 1.13)
    body *= np.exp(-np.maximum(t-1.35*decay,0)/(1.38*decay))
    return unity(body)


def engage(out, at, level, name):
    put(out, stroke(name), at, level)


def recoil(out, at, size, sea=False):
    """The reversing lever and the pay tray after the main strike."""
    if size:
        layer(out, BOLT, [0, 3.444, 14.352, 22.774][size], .21, at,
              .31+size*.11, .83-.06*size, -.28 if sea else .29, 140, 5800)
        layer(out, DISPENSER, [0, .075, 1.15, 2.105][size], .2+size*.26,
              at+.053, .22+.092*size, .87, .29 if sea else -.34, 415, 6900)
    if size>=2:
        layer(out, SAFE, 14.741, .235, at+.026, .47, .56, -.17, 163, 2670)
        layer(out, VAULT, .863, .338, at+.074, .36, .65, .31, 78, 870)
    if size==3:
        layer(out, OAK, 4.670, .215, at+.201, .51, .49, 0, 80, 1300)
        layer(out, BOLT, 46.493, .326, at+.26, .39, .69, .41, 275, 5810)
