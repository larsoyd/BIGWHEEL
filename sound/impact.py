"""Print the mechanical impacts, tuned register bells and stage variations."""
import numpy as np
from cabinet import (TILL, MANUAL, DRAWER, GEARS, FLIP, SWITCH, CATCH, SAFE, LOCK,
                     VAULT, STEEL, COINS, TRAY, BRASS, CHEST, OAK, CHAIN,
                     layer, weight, ring, spill, pack, stereo)
from club import hz
from forge import R


def diamond(i, sea):
    out = stereo(.47+.054*i)
    # Each mechanical gesture is different. Only the bell follows F-Ab-C-Eb / E-G-B-D.
    layer(out, SWITCH, [2.985, 4.24, 1.391, 5.599][i], .125, 0, .58, .94)
    layer(out, FLIP, [3.233, .699, 5.328, 8.273][i], .144, .009, .32+.14*i, .88)
    weight(out, .012, .26+.136*i, 82, .032+.004*i)
    if i:
        layer(out, MANUAL, 1.546, .19, .033, .29+.08*i, .94, -.18)
    if i >= 2:
        layer(out, LOCK, .94, .24, .041, .46, .83, .21)
        layer(out, COINS, 13.75, .27, .086, .29, .93, -.32, 660, 7700)
    if i == 3:
        layer(out, GEARS, 4.65, .29, .11, .36, 1, .27)
    note = hz([65, 68, 72, 75][i]-int(sea))
    ring(out, .019, .44, note, .39+.052*i, ship=sea)
    ring(out, .022, .58, note*2, .42+.043*i, .13, sea)
    layer(out, BRASS, .088, .15, .016, .13+.03*i, .72, -.09, 670, 2600)
    # Shorten the time-stretched bell's sustain before the next contact.
    out *= np.exp(-np.maximum(np.arange(len(out))/R-.05,0)/.22)[:, None]
    return out


def wheel():
    out = stereo(.51)
    layer(out, CATCH, .201, .151, 0, .76)
    layer(out, FLIP, .156, .211, .005, .91, .82)
    weight(out, .015, .69)
    layer(out, VAULT, .858, .194, .053, .68, .91, -.14)
    layer(out, LOCK, .942, .29, .101, .53, .83, .19)
    return out


def key(heavy=False, sea=False):
    out = stereo(.54 if heavy else .39)
    layer(out, MANUAL, 1.545, .2, 0, .71, .93, high=5800)
    layer(out, FLIP, .699 if heavy else 3.233, .16, .01, .68 if heavy else .38, .91)
    weight(out, .013, .48 if heavy else .26, 83, .036)
    layer(out, GEARS, 2.145, .106, .052, .29, .95, -.2)
    layer(out, COINS, 13.76, .29, .12, .44, .89, .24, 480, 6500)
    layer(out, BRASS, .088, .139, .142, .16, .83, .08, 820, 2600)
    if heavy:
        layer(out, DRAWER, 4.654, .31, .061, .52, .88, -.2)
        layer(out, TRAY, 6.1, .32, .127, .36, .94, .35)
    if sea:
        layer(out, CHEST, .423, .27, .031, .56, .95, -.14)
        layer(out, CHAIN, .296, .24, .102, .32, .84, .25)
    return out


def release(kind, sea):
    nova, clear = kind == 'nova', kind == 'clear'
    out = stereo(2.84 if nova else 1.37 if clear else 1.94)
    if nova:
        # The burst starts directly on the flipper stop. No lead-in in this sample.
        layer(out, SWITCH, 5.6, .097, .012, .61, .84, high=5900)
        layer(out, FLIP, 3.234, .26, 0, 1.12, .8)
        layer(out, SAFE, 15.833, .447, 0, .98, .77)
        layer(out, STEEL, .598, .52, .009, .78, .41, low=105, high=1700)
        weight(out, .006, 1.03, 56, .096)
        layer(out, VAULT, .858, .662, .078, .78, .66, -.18)
        layer(out, TILL, 43.372, .5, .152, .68, .77, .21, 86, 2700)
        layer(out, CHAIN, .29, .96, .21, .45, .65, -.42)
        spill(out, .256, .91, 3)
    elif clear:
        layer(out, MANUAL, 1.545, .21, 0, .83)
        layer(out, FLIP, .16, .18, .008, .91, .81)
        weight(out, .019, .82, 66, .063)
        layer(out, TILL, .37, .9, .034, .71, .91, -.13, 110, 4700)
        layer(out, TILL, 57.543, .27, .146, .66, .94)
        spill(out, .212, .51)
    else:
        layer(out, VAULT, .859, .19, 0, .88, .89)
        layer(out, FLIP, 6.746, .21, .008, .81, .84)
        weight(out, .017, .74, 65, .066)
        layer(out, SAFE, 14.738, .38, .063, .67, .87, -.22)
        layer(out, TILL, 26.37, .55, .064, .7, .95, .21, 97, 4800)
        layer(out, BRASS, .087, .45, .121, .27, .68, -.26, 520, 3500)
        spill(out, .181, .7, 2)
    if sea:
        layer(out, CHEST, .24, .45, .038, .68, .86, -.23)
        layer(out, OAK, 3.015, .4, .083, .65, .83)
        layer(out, CHAIN, .3, .82, .18, .46, .84, .4)
        ring(out, .147, .4 if clear else .185, hz(76 if clear else 71), 1.03 if clear else .68, -.18, True)
    # Slip the recorded stop to the front of the sprite so its peak, not the
    # flipper travel, is within the first five milliseconds at novaTime.
    return out[round(.012*R):] if nova else out


def render():
    unlock = stereo(.24)
    layer(unlock, SAFE, 14.74, .19, 0, .76)
    layer(unlock, GEARS, 4.65, .24, .019, .52, .95, .24)
    layer(unlock, CHAIN, .302, .2, .044, .44, .86, -.19)
    samples = {'stop': wheel(), 'unlock': unlock}
    for sea in (False, True):
        prefix = 'sea-' if sea else ''
        for i in range(4):
            samples[prefix+'diamond'+str(i)] = diamond(i, sea)
        samples[prefix+'key'] = key(False, sea)
        samples[prefix+'punch'] = key(True, sea)
        for kind in ('clear', 'vault', 'nova'):
            samples[prefix+kind] = release(kind, sea)
    pack('impact', samples)


if __name__ == '__main__':
    render()
