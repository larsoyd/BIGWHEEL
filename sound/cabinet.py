"""Shared, offline-only Foley tools. Edit points are seconds into the CC0 HQ files."""
from functools import lru_cache
from pathlib import Path
import json
import subprocess
import numpy as np
from scipy.signal import resample_poly
from fractions import Fraction
from forge import R, band, clock, filt, put, save, stereo, unity
from finish import finish

TILL = 452572
MANUAL = 584168
DRAWER = 542568
GEARS = 637736
FLIP = 450270
SWITCH = 188194
BUTTON = 737421
CATCH = 481789
SAFE = 17972
LOCK = 734641
VAULT = 445100
STEEL = 669701
COINS = 776506
TRAY = 170240
HOPPER = 242138
BRASS = 331676
SHIP = 353233
CHEST = 573653
OAK = 271378
CHAIN = 386174


@lru_cache(maxsize=None)
def recording(number):
    path = Path(__file__).with_name('foley') / f'{number}.mp3'
    data = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path), '-ar', str(R),
                                    '-ac', '1', '-f', 'f32le', '-'])
    return np.frombuffer(data, '<f4')


def take(number, start, span, speed=1, low=85, high=9400):
    """Resample just the chosen contact. No random trigger offsets or onset gating."""
    source = recording(number)
    x = source[round(start*R):round((start+span)*R)].astype(float)
    if len(x) < round(span*R)-1:
        raise ValueError((number, start, span))
    ratio = Fraction(1/speed).limit_denominator(500)
    if ratio != 1:
        x = resample_poly(x, ratio.numerator, ratio.denominator)
    x = band(x, low, high)
    t = np.arange(len(x))/R
    x *= np.minimum(1, t/.00032)*np.minimum(1, t[::-1]/min(.085, t[-1]*.31))**2
    return unity(x)


def layer(out, number, start, span, at, level, speed=1, pan=0, low=85, high=9400):
    put(out, take(number, start, span, speed, low, high), at, level, pan)


def weight(out, at, level, freq=74, decay=.05):
    """Keep the recorded drawer's low mids. Support them with a short mono mode."""
    layer(out, TILL, 25.112, .215, at, level, .88, low=94, high=380)
    t = clock(decay*5)
    p = 2*np.pi*freq*t
    x = (np.sin(p)+.28*np.sin(2*p)+.13*np.sin(3*p))*np.exp(-t/decay)
    put(out, x*np.minimum(1, t/.004), at, level*.67)


def ring(out, at, level, hz, span, pan=0, ship=False):
    """Tune the recorded bell alone, preserving its natural beating and partials."""
    n, onset, root = (SHIP, .133, 1824) if ship else (TILL, 23.303, 1722)
    speed = hz/root
    # The shell has a stronger inharmonic mode at 2.52x (ship bell 1.66x).
    # Blend the full strike with the fundamental taken from the same performance.
    raw = take(n, onset, min(.79, span*speed), speed, hz*.56, hz*2.2)
    core = unity(band(raw, hz*.86, hz*1.13))
    put(out, unity(.56*raw + .86*core), at, level, pan)


def spill(out, at, level, size=1):
    # Different pieces of the tray move outwards. The hopper's centre stays put.
    layer(out, COINS, 1.23, .71, at, level, .92, -.24, 490, 8300)
    layer(out, TRAY, 8.66, .57, at+.073, level*.64, .83, .42, 470, 7800)
    if size >= 2:
        layer(out, HOPPER, 2.19, 1.12, at+.057, level*.82, .92, .09, 640, 8000)
        layer(out, COINS, 17.41, .99, at+.29, level*.72, 1.03, -.61, 460, 8600)
        layer(out, TRAY, 5.68, .87, at+.45, level*.72, .91, .67, 440, 7400)
    if size >= 3:
        layer(out, COINS, 12.31, 1.54, at+.47, level*.65, .92, .82, 430, 8100)
        layer(out, HOPPER, 4.26, 1.08, at+.77, level*.66, .82, -.71, 600, 7300)
        layer(out, TRAY, 12.4, 1.22, at+1.03, level*.56, .91, .19, 450, 7600)


def pack(name, samples):
    """Same gapless atlas format as forge. Leave silence around every MP3 splice."""
    parts, index = [stereo(.06)], {}
    cursor = len(parts[0])
    for key, wave in samples.items():
        mid = wave.mean(axis=1)
        side = filt((wave[:, 0]-wave[:, 1])*.5, 230, 'high', 4)
        wave = np.column_stack((mid+side, mid-side))
        t = np.arange(len(wave))/R
        wave *= (np.minimum(t/.00025, 1)*np.minimum(t[::-1]/min(.055, t[-1]*.23), 1))[:, None]
        if not np.isfinite(wave).all() or np.max(abs(wave)) < .001:
            raise ValueError(key)
        index[key] = [cursor/R, len(wave)/R]
        parts.extend([finish(name, key, unity(wave)*.87), stereo(.062)])
        cursor += len(wave)+len(parts[-1])
    save('art/'+name, np.concatenate(parts))
    offsets = list(index.values()) if list(index) == list(range(len(samples))) else index
    Path('art/'+name+'.json').write_text(json.dumps(offsets, indent=1)+'\n')
