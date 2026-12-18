"""Coordinate hill climb against dry printed Foley, with a separate validation set."""
from pathlib import Path
import json
import sys
import numpy as np
from scipy import fft
from finish import process, space
from forge import R

# Design targets for this cabinet. No physiological quantity is inferred here.
TRAIN = ('impact-stop', 'press-push1', 'impact-diamond0', 'impact-diamond3',
         'counter-0', 'counter-5', 'counter-11', 'counter-12', 'counter-18', 'counter-20', 'impact-punch',
         'impact-vault', 'impact-sea-nova', 'milestones-floor3',
         'landing-chip0', 'landing-raise1', 'landing-match', 'landing-sea-big', 'landing-step2')
CHECK = ('impact-sea-diamond1', 'impact-diamond2', 'counter-3', 'counter-15', 'counter-16', 'counter-19', 'counter-21',
         'impact-key', 'impact-sea-vault', 'impact-nova', 'milestones-clear', 'press-push0',
         'landing-sea-chip1', 'landing-raise0', 'landing-sea-match', 'landing-nova')
KEYS = ('body','presence','air','wet','decay')
LIMITS = [(0,2.8),(-4.5,0),(-5,0),(.065,.2),(.135,.365)]


def features(x):
    # Express tone relative to the mids. A louder candidate gets no advantage.
    n = fft.next_fast_len(len(x))
    power = (abs(fft.rfft(x, n=n, axis=0))**2).sum(axis=1)
    def level(a,b):
        return 10*np.log10(1e-12+power[round(a*n/R):round(b*n/R)].sum())
    mid = level(540,1900)
    crest = 20*np.log10(abs(x).max()/np.sqrt(np.mean(x*x)))
    return np.array([level(75,310)-mid,level(2650,5100)-mid,level(5500,11000)-mid,crest])


def load(root, names):
    samples = []
    for key in names:
        x = np.load(root/(key+'.npy'))
        short = key.startswith('counter-') and int(key.split('-')[1])<=10
        samples.append((x, short, features(x)))
    return samples


def score(samples, params):
    costs = []
    for x,short,f in samples:
        y,wet = process(x,short,*params)
        body,metal,air,crest = features(y)-f
        weight = 0 if short or f[0]<-24 else 1
        # Prefer a slightly warmer cabinet, damp the brittle upper modes and
        # keep the metallic detail. Penalise loss of crest and change of onset.
        cost = weight*(body-1.26)**2+(metal+2.3)**2+(air+3.0)**2*.7
        cost += 3*max(0,-crest-.9)**2
        ratio = np.sqrt(np.sum(wet**2)/np.sum(x**2))
        cost += ((ratio-(.055 if short else .154))/.035)**2
        early = round(.02*R)
        if abs(x[:early]).max()>.25:
            cost += 2*max(0, .81-abs(y[:early]).max()/abs(x[:early]).max())**2
        costs.append(cost)
    # Aim for a fast, audible falloff with no pitched slap on the next tick.
    ir = space(params[-1],False)
    late = np.sum(ir[round(.07*R):]**2)/np.sum(ir**2)
    return float(np.mean(costs)+((late-.043)/.02)**2)


def fit(root, log):
    train, check = load(root,TRAIN), load(root,CHECK)
    current = [.5,-1.,-1.,.08,.19]
    cache, history = {}, []
    def test(p):
        key = tuple(p)
        if key not in cache:
            cache[key] = score(train,p)
        return cache[key]
    def record():
        item = dict(params=dict(zip(KEYS,current)), train=test(current),
                    validation=score(check,current), candidates=len(cache))
        history.append(item)
        print(item, flush=True)
    record()
    for scale in (1,.5,.25,.125):
        steps = [s*scale for s in (1,1,1,.04,.05)]
        while True:
            neighbors = [current]
            for i,step in enumerate(steps):
                for direction in (-1,1):
                    p = current.copy()
                    p[i] = round(p[i]+direction*step,6)
                    if LIMITS[i][0]<=p[i]<=LIMITS[i][1]:
                        neighbors.append(p)
            best = min(neighbors,key=test)
            if test(current)-test(best) < .0001:
                break
            current = best
            record()
    best = min(history, key=lambda item: item['validation'])
    result = {'selected':best['params'],'accepted':history,'candidates':len(cache),'train':TRAIN,'validation':CHECK}
    log.write_text(json.dumps(result,indent=2)+'\n')
    if history[-1]['validation']>=history[0]['validation']:
        raise ValueError('No improvement on held-out cues')
    print('Selected',json.dumps(best['params']))


if __name__ == '__main__':
    fit(Path(sys.argv[1]),Path(sys.argv[2]))
