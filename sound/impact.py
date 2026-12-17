"""Render the original cabinet impacts and tuned progress cues from the repo root."""
import json
import numpy as np
from forge import R, N, band, clock, clip, osc, put, room, save, stereo, unity
from club import hz


def hammer(seconds, fundamental, decay, shell):
    """A sprung beater, a drum head and the short reflections off its case."""
    t = clock(seconds)
    env = np.minimum(1, t / .002) * np.exp(-t / decay)
    pitch = fundamental + 156*np.exp(-t*85) + 24*np.exp(-t*24)
    # Lock all low harmonics to one phase sweep. The octave and twelfth
    # carry the weight on speakers that roll off the fundamental.
    head = osc(pitch, t) + .37*osc(pitch*2, t) + .23*osc(pitch*3, t)
    head = clip(head, 1.55) * env
    knock = osc(shell + 134*np.exp(-t*130), t) * np.exp(-t*38)
    knock += .42*osc(shell*1.63, t) * np.exp(-t*66)
    knock += .54*unity(band(N(t), 690, 5200)) * np.exp(-t*160)
    case = unity(band(N(t), 125, 710))*np.exp(-t/(decay*.65))
    body = stereo(seconds)
    put(body, knock, .001, .53)
    put(body, knock, .014, .14, -.42)
    put(body, knock, .023, .11, .42)
    put(body, case, .004, .52)
    # Keep the bottom centered and out of the room reflections.
    return room(body, min(.46, seconds), .24) + head[:, None]


def bronze(key, seconds, sustain):
    """Felt mallet on a tuned bar, with a short inharmonic edge."""
    t = clock(seconds)
    f = hz(key)
    out = stereo(seconds)
    for ratio, gain, tail in [(1, 1, 1), (2.004, .48, .58), (3.01, .19, .37),
                              (4.19, .14, .2), (5.53, .09, .125)]:
        env = np.minimum(1, t/.002) * np.exp(-t/(sustain*tail))
        put(out, osc(f*ratio, t)*env, 0, gain, -.18)
        put(out, osc(f*ratio+2.3, t)*env, .0002, .61*gain, .3)
    return unity(room(out, seconds, .18))


def diamond(i, key):
    # F, Ab, C, Eb. The pitch climbs but the resonator stays at F2.
    d = .32 + .022*i
    out = hammer(d, hz(41), .044 + i*.005, 233+i*14)
    put(out, bronze(key, d, .078+i*.008), .006, .95)
    return out


def release(name, key, seconds, decay):
    """A broader low brass swell that blooms after the initial strike."""
    out = hammer(seconds, hz(key), decay, 176)
    t = clock(seconds)
    for side in (-1, 1):
        breath = unity(band(N(t), 170, 1400))*.24
        for note, weight in [(41, .43), (48, .22), (53, .18)]:
            pitch = hz(note)*(1+side*.004+.024*np.exp(-t*45))
            brass = sum(osc(pitch*k, t, .24*k)/k for k in range(1, 7))
            breath += weight*brass
        swell = np.minimum(1, t/.046)*np.exp(-t/(decay*1.28))
        put(out, clip(breath, 1.3)*swell, .012, .59, side*.83)
    if name == 'clear':
        put(out, bronze(77, seconds, .19), .004, .55)
        put(out, bronze(65, seconds, .26), .03, .48)
    return out


def render():
    samples = {f'diamond{i}': diamond(i, key) for i, key in enumerate([65, 68, 72, 75])}
    samples['key'] = hammer(.18, 97, .038, 270)
    samples['punch'] = hammer(.37, hz(36), .085, 201)
    for args in [('vault', 32, .83, .154), ('nova', 29, 1.22, .234), ('clear', 36, .78, .134)]:
        samples[args[0]] = release(*args)
    atlas = stereo(.06)
    index = {}
    for name, x in samples.items():
        t = clock(len(x)/R)
        x = .89 * unity(clip(x, 1.22))
        x *= (np.minimum(t/.001, 1) * np.minimum(t[::-1]/.038, 1))[:, None]
        index[name] = [len(atlas)/R, len(x)/R]
        atlas = np.concatenate([atlas, x, stereo(.062)])
    save('art/impact', atlas)
    with open('art/impact.json', 'w') as f:
        json.dump(index, f, indent=1)
        f.write('\n')


if __name__ == '__main__':
    render()
