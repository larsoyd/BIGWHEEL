"""Offline cabinet EQ and short stereo reflections. No convolver in the game."""
from functools import lru_cache
import json
from pathlib import Path
import os

import numpy as np
from scipy import signal
from forge import R, band

CONFIG = Path(__file__).with_name('voicing.json')


def bell_filter(x, hz, q, db):
    """Constant-Q peaking filter, also used for the till's narrow shell mode."""
    a = 10**(db/40)
    w = 2*np.pi*hz/R
    alpha = np.sin(w)/(2*q)
    b = [1+alpha*a, -2*np.cos(w), 1-alpha*a]
    den = [1+alpha/a, b[1], 1-alpha/a]
    return signal.lfilter(b, den, x, axis=0)


@lru_cache(maxsize=12)
def space(t60, short):
    # The first reflection follows the direct strike. Damp the high end and
    # keep low frequencies out of the room return, including its discrete taps.
    start = .006 if short else .012
    t = np.arange(round(R*t60))/R
    rng = np.random.default_rng(1273)
    response = []
    for taps in [[.001, .010, .021, .030], [.003, .008, .017, .028]]:
        ir = rng.standard_normal(len(t))*np.exp(-6.908*t/t60)
        for delay, level in zip(taps, [17, -12, 8, 6]):
            ir[round(R*delay)] += level
        ir = band(ir, 395, 4100)
        response.append(np.pad(ir/np.linalg.norm(ir), (round(R*start), 0)))
    return np.stack(response, axis=1)


def process(x, short, body, presence, air, wet, decay):
    dry = bell_filter(x, 195, .86, body)
    dry = bell_filter(dry, 3650, 1.14, presence)
    dry = bell_filter(dry, 7900, .75, air)
    # Do not let the tight count steps smear into a second apparent contact.
    impulse = space(decay*(.43 if short else 1), short)
    reflected = signal.fftconvolve(dry, impulse, axes=0)[:len(x)]
    fade = min(len(x)//3, round(.052*R))
    reflected[-fade:] *= np.linspace(1,0,fade)[:,None]**2
    scale = np.sqrt(np.mean(dry*dry)/max(np.mean(reflected*reflected),1e-14))
    reflected *= min(scale, 1.75)*wet*(.44 if short else 1)
    mix = dry+reflected
    # Downward trim only. Never normalize a cut away or hard-clip a strike.
    return mix*min(1, .916/np.max(abs(mix))), reflected


@lru_cache(maxsize=1)
def settings():
    return json.loads(CONFIG.read_text())


def density(bank, key, x):
    # Shape the low frame independently. A zero-phase crossover keeps
    # the leading edge and coin detail aligned with the original sample.
    carriage = bank=='counter' and (key in (11,12) or key>=15)
    slam = bank=='impact' or carriage or (bank=='press' and key.startswith('push'))
    if not slam:
        return x
    t = np.arange(len(x))/R
    split = signal.butter(3, 680, fs=R, output='sos')
    core = signal.sosfiltfilt(split, x, axis=0)
    direct = x-core
    recovery = np.clip((t-.006)/.012,0,1)[:,None]
    support = core + recovery*.215*np.tanh(4.8*core)
    frame = .58*support+.42*np.tanh(support*1.9)
    # Metal against metal has an audible leading edge. The shoulder on
    # extreme peaks keeps the narrow spike from setting the whole level.
    attack = (1+.27*np.maximum(0, 1-t/.033))[:,None]
    metal = 1.55*np.tanh(1.28*direct)*attack
    mix = frame+metal
    mix = mix*.42+.58*np.tanh(mix*1.36)
    if bank=='impact' and key in ('nova','sea-nova'):
        # Keep the leading bolt on the visual burst even when the later
        # structural resonance peaks higher than the raw strike.
        mix += .29*np.tanh(5*core)*np.clip((t-.018)/.055,0,1)[:,None]
        crest = np.max(abs(mix[:round(.006*R)]))
        mix *= (1+max(0,1.08*np.max(abs(mix))/crest-1)*np.clip((.013-t)/.007,0,1))[:,None]
    return mix*(.91/np.max(abs(mix)))


def finish(bank, key, x):
    x = density(bank, key, x)
    if os.getenv('BW_DRY'):
        np.save(Path(os.environ['BW_DRY'])/f'{bank}-{key}.npy', x)
    short = (bank=='counter' and key<=10) or str(key).startswith('pin')
    voicing = settings()
    if bank=='landing':
        # Fit the longer release separately from the already mastered hits.
        voicing = dict(voicing, body=2.25, presence=-1.5)
    return process(x, short, **voicing)[0]
