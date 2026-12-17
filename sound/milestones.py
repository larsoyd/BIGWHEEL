"""Preserve each floor's timing and notes, played on the real register bell."""
import numpy as np
from club import hz
from cabinet import (GEARS, TILL, MANUAL, CATCH, LOCK, COINS, FLIP,
                     layer, ring, stereo, pack, spill)
from forge import R, put, audience

def clear(floor):
    # Distinct hammer patterns and resonators for each stop in the climb.
    # The low knock and initial metal strike stay locked to the full-bar tick.
    patterns=[
        [(0,1046,1.24),(.088,1568,.91),(.182,2093,.58),(.186,784,.49)],
        [(0,1319,1.2),(.064,1046,.83),(.159,1568,1.05),(.263,1568,.77)],
        [(0,1175,1.2),(.092,1760,.79),(.138,2093,.6),(.181,2349,.64),(.224,880,.9)],
        [(0,784,1.08),(.008,1568,.88),(.203,1175,1),(.217,587,.6),(.352,2349,.56)],
        [(0,988,1.2),(.052,1480,.89),(.109,1976,.76),(.216,1175,1),(.265,2349,.58),(.32,1760,.87)],
        [(0,1046,1.32),(.013,523,.75),(.093,1319,.85),(.181,1568,.94),(.277,2093,1),(.38,1568,.72),(.388,784,.77)]
    ]
    x=stereo([1.86,1.72,1.92,2.1,2.06,2.32][floor])
    for i,(at,hz,gain) in enumerate(patterns[floor]):
        ring(x, at, gain, hz, min(.88, len(x)/R-at), 0 if i==0 else (-1)**i*.19)
    if floor in [3,5]:
        put(x, audience(1.43, floor%3), .202, .24)
    return x


def lever(name):
    x = stereo(.56)
    if name in ('risk', 'brake'):
        layer(x, FLIP, .155, .23, 0, .76, .94)
        layer(x, CATCH, .147, .22, .032, .57)
    elif name == 'pip':
        layer(x, GEARS, 2.146, .12, 0, .64)
        ring(x, .006, .54, 784, .188)
    elif name in ('latch', 'lock'):
        layer(x, LOCK, .94, .38, 0, .86, .9)
        layer(x, COINS, 13.76, .3, .072, .46, .87)
        ring(x, .074, .38, 1318 if name == 'latch' else 1568, .44)
    else:
        layer(x, MANUAL, 1.545, .19, 0, .84)
        layer(x, GEARS, 2.145, .24, .05, .48)
        ring(x, .092, .43, 659 if name == 'insert' else 1175, .44)
        if name == 'rescue':
            ring(x, .194, .35, 1568, .36)
    return x


def overflow():
    x = stereo(1.54)
    layer(x, GEARS, 4.65, .47, .003, .53)
    layer(x, TILL, 49.225, .91, .018, .71, 1.02, -.16, 180, 5100)
    spill(x, .315, .51)
    return x


samples = {'clear': clear(0), 'over': overflow()}
samples.update({'floor'+str(i+1): clear(i) for i in range(1,6)})
samples.update({name: lever(name) for name in ('pip','latch','risk','lock','brake','rescue','insert')})
# Resonate the higher octave of each progress bell without the latch.
# The scheduler selects already timed teeth instead of starting a new clock.
for sea in (False, True):
    for i, midi in enumerate([77, 80, 84, 87]):
        x = stereo(.39)
        ring(x, .002, 1, hz(midi-int(sea)), .345, ship=sea)
        x *= np.exp(-np.maximum(np.arange(len(x))/R-.012, 0)/.115)[:, None]
        samples[('sea-' if sea else '')+'rise'+str(i)] = x
pack('milestones', samples)
