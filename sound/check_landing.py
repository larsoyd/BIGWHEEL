"""Run after compare.py. Measure the post-lock motion and late bell separately."""
from pathlib import Path
import json
import sys
import numpy as np
import soundfile as sf
from compare import R, write_table, rms


def tone_share(x, hz):
    # 1 Hz zero-padded bins, Hann window, sum both channels before division.
    spectrum = np.fft.rfft(x*np.hanning(len(x))[:,None], n=R, axis=0)
    power = (abs(spectrum)**2).sum(axis=1)
    return 100*power[hz-25:hz+26].sum()/power.sum()


def measure(root, case, version):
    meta = json.loads((root/(case+'.json')).read_text())
    x = np.fromfile(root/(case+'.f32'), '<f4').reshape(-1,2)
    rows = []
    for scene in meta['scenes']:
        if scene['name'] not in ('chips25','chips150','suit','wedge','fast','links'):
            continue
        for key,offset in scene['markers'].items():
            if key!='reveal' and not key.startswith('link'):
                continue
            def window(at, start, end):
                return x[round((at+start)*R):round((at+end)*R)]
            t = scene['start']+offset
            mid = window(t,.3,.4)
            tail = window(scene['start']+scene['markers']['drawer'],.53,.68)
            freq = 1600 if case.startswith('neon') else 1320
            rows.append(dict(version=version, mix=case, scene=scene['name'], event=key,
                             reveal_rms_dbfs=float(rms(window(t,0,.10))),
                             follow_rms_dbfs=float(rms(mid)),
                             side_rms_dbfs=float(rms((mid[:,0]-mid[:,1])*.5)),
                             drawer_mode_hz=freq, drawer_mode_percent=tone_share(tail,freq)))
    return rows


def main(before, after, target):
    rows = []
    for stage in ('neon','blacktide'):
        case = stage+'-dry'
        rows.extend(measure(before,case,'A'))
        new = measure(after,case,'B')
        rows.extend(new)
        shots = {r['scene']: r for r in new if r['event']=='reveal'}
        for scene in ('wedge','chips25','chips150'):
            shot = shots[scene]
            assert -27 < shot['follow_rms_dbfs'] < -16, shot
            assert shot['side_rms_dbfs'] > -37, shot
        assert shots['suit']['follow_rms_dbfs'] > shots['wedge']['follow_rms_dbfs']+3
        for scene in ('chips25','chips150','fast'):
            assert shots[scene]['drawer_mode_percent'] < 36, shots[scene]
        links = [r['follow_rms_dbfs'] for r in new if r['event'].startswith('link')]
        assert len(links)==3 and all(b>a+1 for a,b in zip(links,links[1:])), links
    write_table(target/'Landing.csv',rows)
    # Short reel of the primary complaints, retaining the production score
    # and both halves of each already verified loudness-matched pair.
    reel = []
    for case,name in [('neon-music','11-wedge'),('blacktide-music','12-suit'),
                      ('neon-music','13-links'),('blacktide-dry','14-fast')]:
        x,sr = sf.read(target/case/(name+'-AB.flac'))
        assert sr==R
        reel.extend([x,np.zeros((round(.48*R),2))])
    sf.write(target/'Landings-AB.flac',np.vstack(reel[:-1]),R,subtype='PCM_24')
    print('First locks, moving release, width, bell tails and chain build passed.')


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
