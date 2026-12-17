"""Regression checks on decoded, post-master, native-level game output."""
import csv
import json
import sys
from pathlib import Path

import numpy as np
from scipy import signal
from compare import db, rms, true_peak, meter, R


def window(x, t, span):
    return x[round(t*R):round((t+span)*R)]


def extract(folder):
    rows = []
    for stage in ('neon', 'blacktide'):
        for mode in ('dry','music'):
            name = stage+'-'+mode
            meta = json.loads((folder/(name+'.json')).read_text())
            x = np.fromfile(folder/(name+'.f32'),'<f4').reshape(-1,2).astype(float)
            assert len(x)==meta['frames'] and meta['rate']==R and np.isfinite(x).all()
            # Filter the continuous print, without adding edge transients at each mark.
            def band(lo,hi):
                return signal.sosfilt(signal.butter(3,[lo,hi],fs=R,btype='band',output='sos'),x,axis=0)
            body, upper = band(100,300), band(950,4800)
            level = meter.integrated_loudness(x)
            pk = true_peak(x)
            for scene in meta['scenes']:
                for event,offset in scene['markers'].items():
                    t=scene['start']+offset
                    strike = window(x,t,.16)
                    rows.append(dict(mix=name,scene=scene['name'],event=event,
                        full_lufs=level,true_dbtp=pk,clips=int(np.sum(abs(strike)>=1)),
                        low_gain=meta['musicMin'],high_gain=meta['musicMax'],
                        peak=db(abs(strike).max()),rms160=rms(strike),
                        body=rms(window(body,t,.16)),early_edge=rms(window(upper,t,.05)),
                        chime=rms(window(upper,t+.18,.2))))
    return rows


def check(rows):
    for r in rows:
        const = .47*.85 if r['mix'].endswith('-music') else 0
        assert abs(r['high_gain']-const)<1e-6 and abs(r['low_gain']-const)<1e-6, r
        assert -18.5<r['full_lufs']<-13 and r['true_dbtp']<-1 and not r['clips'], r
    for stage in ('neon','blacktide'):
        cues = {(r['scene'],r['event']):r for r in rows if r['mix']==stage+'-dry'}
        lights=[cues['diamonds','diamond'+str(i)]['body'] for i in range(4)]
        assert all(b>a+.45 for a,b in zip(lights,lights[1:])) and lights[-1]-lights[0]>5, lights
        assert cues['wheel','stop']['body']>-19, stage
        for prize in ('chips25','chips150','jackpot500','supernova3200'):
            drawer=cues[prize,'drawer']
            assert drawer['body']>-19 and drawer['early_edge']>-32 and drawer['chime']>-30, drawer
        assert cues['supernova3200','nova']['rms160']>cues['jackpot500','reveal']['rms160'], stage


if __name__=='__main__':
    baseline, revision, dest = map(Path,sys.argv[1:])
    both = []
    for label,root in [('A',baseline),('B',revision)]:
        rows = extract(root)
        both.extend(dict(version=label,**r) for r in rows)
        for stage in ('neon-dry','blacktide-dry'):
            print(label,stage,[(r['event'],round(r['body'],2)) for r in rows
                  if r['mix']==stage and r['scene']=='diamonds'])
    with dest.open('w', newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(both[0]))
        writer.writeheader()
        writer.writerows(both)
    check(rows)
    print('Steady score, native level, transients, bell, progressive mass and Supernova passed.')
