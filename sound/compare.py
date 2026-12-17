"""Measure native Web Audio prints and export blind-level comparisons in stereo."""
import csv
import json
from pathlib import Path
import sys
import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy import signal

R = 44100
meter = pyln.Meter(R)
bands = (25, 55, 100, 300, 900, 2500, 5500, 16000)


def db(amplitude):
    return 20*np.log10(max(float(amplitude), 1e-12))


def true_peak(x):
    return db(abs(signal.resample_poly(x, 4, 1, axis=0)).max())


def rms(x):
    return db(np.sqrt(np.mean(x*x)))


def metrics(x, trace):
    # Short clips need a short-window statistic. This is not programme LRA.
    block = R//50
    blocks = x[:len(x)//block*block].reshape(-1, block, 2)
    envelope = 10*np.log10(np.mean(blocks**2, axis=(1, 2))+1e-20)
    lo, hi = np.percentile(envelope[envelope > envelope.max()-40], [10, 95])
    f, p = signal.welch(x, R, nperseg=4096, axis=0)
    pk = db(abs(x).max())
    out = dict(native_lufs=meter.integrated_loudness(x), sample_dbfs=pk, true_dbtp=true_peak(x),
               clips=int(np.sum(abs(x)>=1)), rms_dbfs=rms(x), crest_db=pk-rms(x),
               active_range_db=hi-lo, max_reduction_db=-min(trace),
               mono_fold_db=rms(x.mean(axis=1))-rms(x))
    for a,b in zip(bands, bands[1:]):
        out[f'percent_{a}_{b}_hz'] = 100*p[(f>=a)&(f<b)].sum()/p.sum()
    return out


def write_table(dest, rows):
    with dest.open('w', newline='') as file:
        table = csv.DictWriter(file, fieldnames=list(rows[0]))
        table.writeheader()
        for row in rows:
            table.writerow({k:round(float(v), 4) if isinstance(v, (float, np.floating)) else v
                            for k,v in row.items()})


def main(before, after, dest):
    dest.mkdir(parents=True, exist_ok=True)
    rows, attacks, playlist, highlights, original = [], [], [], [], []
    gains = []
    gap = np.zeros((round(.48*R),2))
    for case in ['neon-dry','neon-music','blacktide-dry','blacktide-music']:
        meta = [json.loads((p/(case+'.json')).read_text()) for p in (before, after)]
        assert meta[0]['scenes'] == meta[1]['scenes']
        for label, m in zip(('A','B'), meta):
            gains.append(dict(mix=case, version=label, low=m['musicMin'], high=m['musicMax']))
        target_gain = .47*.85 if case.endswith('-music') else 0
        assert abs(meta[1]['musicMin']-target_gain)<1e-6
        assert abs(meta[1]['musicMax']-target_gain)<1e-6
        mixes = [np.fromfile(p/(case+'.f32'),'<f4').reshape(-1,2).astype(float) for p in (before, after)]
        for m,x in zip(meta,mixes):
            assert m['rate']==R and len(x)==m['frames'] and np.isfinite(x).all()
        folder = dest/case
        folder.mkdir(exist_ok=True)
        for number, scene in enumerate(meta[0]['scenes'], 1):
            title, start, length = (scene[k] for k in ('name','start','length'))
            pair, results = [], []
            for version,m,x in zip(['A','B'],meta,mixes):
                native = x[round(start*R):round((start+length)*R)]
                trace = [v for t,v in m['reductionTrace'] if start<=t<start+length]
                tag = dict(scene=title, mix=case, version=version)
                row = {**tag, **metrics(native,trace)}
                results.append(row)
                for label,t in scene['markers'].items():
                    hit = native[round(t*R):round((t+.12)*R)]
                    peak = db(abs(hit[:round(.03*R)]).max())
                    attacks.append({**tag, 'event':label, 'seconds':t, 'first30_dbfs':peak,
                                    'attack_crest_db':peak-rms(hit), 'rms120_dbfs':rms(hit)})
                # Identical 8 ms splice fades at the recording boundaries only.
                z = native.copy()
                edge = np.linspace(0,1,round(.008*R))[:,None]
                z[:len(edge)] *= edge
                z[-len(edge):] *= edge[::-1]
                pair.append(z)
            levels = [meter.integrated_loudness(z) for z in pair]
            target = min(-20, *(l-true_peak(z)-1.5 for l,z in zip(levels,pair)))
            matched = []
            for z, lufs, row in zip(pair, levels, results):
                gain = target-lufs
                for _ in range(3):
                    y = z*10**(gain/20)
                    delta = target-meter.integrated_loudness(y)
                    if abs(delta)<.01:
                        break
                    gain += delta
                row.update(gain_db=gain, matched_lufs=meter.integrated_loudness(y), matched_dbtp=true_peak(y))
                assert row['matched_dbtp'] < -1 and abs(row['matched_lufs']-target)<.05
                matched.append(y)
                rows.append(row)
            data = np.vstack([matched[0],gap,matched[1]])
            filename = f'{number:02d}-{title}-AB.flac'
            sf.write(folder/filename, data, R, subtype='PCM_24')
            # Verify the actual lossless export, including the pause.
            check, rate = sf.read(folder/filename)
            assert rate==R and np.max(abs(data-check)) < 2**-22
            if (case,title) in [('neon-dry','chips25'),('neon-dry','chips150'),
                                ('neon-dry','jackpot500'),('blacktide-music','supernova3200')]:
                playlist.append(dict(file=case+'/'+filename, start=sum(len(a) for a in highlights)/R,
                                     seconds_per_version=length))
                highlights.extend([data,gap])
                original.extend([pair[0],gap,pair[1],gap])
    sf.write(dest/'BigWheel-Register-AB.flac',np.vstack(highlights),R,subtype='PCM_24')
    sf.write(dest/'BigWheel-Native-AB.flac',np.vstack(original),R,subtype='PCM_24')
    write_table(dest/'Music-gain.csv', gains)
    write_table(dest/'Levels.csv', rows)
    write_table(dest/'Transients.csv', attacks)
    write_table(dest/'Listening-order.csv', playlist)
    for k in ('A','B'):
        group = [x for x in rows if x['version']==k]
        print(k, 'max sample / true peak, clips, max reduction, median crest',
              max(x['sample_dbfs'] for x in group), max(x['true_dbtp'] for x in group),
              sum(x['clips'] for x in group),max(x['max_reduction_db'] for x in group),
              np.median([x['crest_db'] for x in group]))
    print('Largest loudness difference',max(abs(a['matched_lufs']-b['matched_lufs'])
                                          for a,b in zip(rows[::2],rows[1::2])))
    assert all(r['true_dbtp']<0 and not r['clips'] for r in rows if r['version']=='B')


if __name__ == '__main__':
    main(*map(Path, sys.argv[1:]))
