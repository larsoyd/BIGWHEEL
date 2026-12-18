"""Analyse the actual loudness-matched FLAC files written by compare.py."""
from pathlib import Path
import json
import sys
import numpy as np
import soundfile as sf
from scipy import signal
from compare import R, rms, meter, write_table


def measure(reference, folder):
    rows = []
    for case in ('neon-dry','neon-music','blacktide-dry','blacktide-music'):
        scenes = json.loads((reference/(case+'.json')).read_text())['scenes']
        for i, scene in enumerate(scenes, 1):
            name = scene['name']
            x, rate = sf.read(folder/case/f'{i:02d}-{name}-AB.flac')
            count = round(scene['length']*R)
            assert rate == R and len(x) == 2*count + round(.48*R)
            a, b = x[:count], x[-count:]
            error = abs(meter.integrated_loudness(a)-meter.integrated_loudness(b))
            assert error < .01 and not x[count:-count].any()
            # Filter the whole pair before cutting time windows.
            edge = signal.sosfilt(signal.butter(3,[1350,5300],fs=R,btype='band',output='sos'),x,axis=0)
            for key,offset in scene['markers'].items():
                # Brake is scheduled 38 ms before end on a spin starting
                # 12 ms after input. Allow for the 6 ms compressor delay.
                if key=='stop':
                    offset -= .026
                t = round((offset+.005)*R)
                end = t+round(.020*R)
                old = rms(edge[t:end])
                new = rms(edge[-count+t:-count+end])
                rows.append(dict(mix=case,scene=name,event=key,seconds=t/R,
                                 A_dBFS=old,B_dBFS=new,change_dB=new-old,match_error_LU=error))
    write_table(folder/'Attack.csv',rows)
    for group in ('dry','music'):
        subset=[r for r in rows if r['mix'].endswith(group)]
        for action in ('stop','reveal','drawer','diamond','card','link','nova','push','arrive'):
            values=[r['change_dB'] for r in subset if r['event'].startswith(action)]
            print(group, action, len(values),round(float(np.median(values)),2))
        assert np.median([r['change_dB'] for r in subset if r['event']=='drawer'])>2
        assert np.median([r['change_dB'] for r in subset if r['event']=='stop'])>2
        assert min(r['change_dB'] for r in subset if r['scene']=='pack' and r['event']=='card0')>4


if __name__=='__main__':
    measure(*map(Path,sys.argv[1:]))
