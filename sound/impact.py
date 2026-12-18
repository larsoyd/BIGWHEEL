"""Print the mechanical impacts, tuned register bells and stage variations."""
import numpy as np
from cabinet import (TILL, MANUAL, DRAWER, GEARS, FLIP, SWITCH, CATCH, SAFE, LOCK,
                     VAULT, STEEL, COINS, TRAY, BRASS, CHEST, OAK, CHAIN,
                     layer, ring, spill, pack, stereo)
from chassis import BOLT, engage, recoil
from club import hz
from forge import R


def diamond(i, sea):
    out = stereo(.47+.054*i)
    # Each mechanical gesture is different. Only the bell follows F-Ab-C-Eb / E-G-B-D.
    layer(out, SWITCH, [2.985, 4.24, 1.391, 5.599][i], .125, 0, .58, .94)
    layer(out, FLIP, [3.233, .699, 5.328, 8.273][i], .144, .009, .32+.14*i, .88)

    if i:
        layer(out, MANUAL, 1.546, .19, .033, .29+.08*i, .94, -.18)
    if i >= 2:
        layer(out, LOCK, .94, .24, .041, .46, .83, .21)
        layer(out, COINS, 13.75, .27, .086, .29, .93, -.32, 660, 7700)
    if i == 3:
        layer(out, GEARS, 4.65, .29, .11, .36, 1, .27)
    # Dampen just the pitched voice. The frame and ratchet must keep moving.
    tone = np.zeros_like(out)
    note = hz([65, 68, 72, 75][i]-int(sea))
    ring(tone, .019, .49, note, .39+.052*i, ship=sea)
    ring(tone, .022, .54+.059*i, note*2, .42+.043*i, .13, sea)
    # A quieter, later overtone carries the interval through the ratchet
    # and music. All three voices are cuts of the same physical bell.
    ring(tone, .046, ([.092, .108, .149, .16] if sea else [.10, .12, .245, .286])[i], note*4, .33+.035*i, -.18, sea)
    layer(out, BRASS, .088, .15, .016, .13+.03*i, .72, -.09, 670, 2600)
    # Shorten the time-stretched bell's sustain before the next contact.
    out += tone*np.exp(-np.maximum(np.arange(len(out))/R-.075,0)/.246)[:, None]
    engage(out, .007, [.73, 1.02, 1.34, 1.62][i], ['key','pawl','lock','floor'][i])
    if i==3:
        layer(out, BOLT, 42.561, .232, .116, .56, .75, -.21, 150, 4500)
    return out


def wheel():
    out = stereo(.51)
    layer(out, CATCH, .201, .151, 0, .99)
    layer(out, SAFE, 14.743, .16, .004, .57, .84, -.15, 390, 5150)
    layer(out, FLIP, .156, .211, .005, .91, .82)
    engage(out, .006, 1.51, 'lock')
    layer(out, BOLT, .362, .22, .017, .64, .82, .14, 175, 5600)
    layer(out, VAULT, .858, .194, .053, .68, .91, -.14)
    layer(out, LOCK, .942, .29, .116, .68, .83, .19)
    layer(out, VAULT, 1.024, .276, .102, .51, .87, .23, 143, 4100)
    return out


def key(heavy=False, sea=False):
    out = stereo(.54 if heavy else .39)
    layer(out, MANUAL, 1.545, .2, 0, .71, .93, high=5800)
    layer(out, FLIP, .699 if heavy else 3.233, .16, .01, .68 if heavy else .38, .91)
    engage(out, .006, 1.26 if heavy else .94, 'rail' if heavy else 'key')
    if heavy:
        layer(out, BOLT, 3.447, .194, .042, .61, .82, -.18, 210, 5700)
    layer(out, GEARS, 2.145, .106, .052, .29, .95, -.2)
    layer(out, COINS, 13.76, .29, .12, .44, .89, .24, 480, 6500)
    # Keep the unpitched scrape in front. The actual register hammer
    # belongs at the deposit, after the mechanical movement.
    layer(out, STEEL, .598, .197, .128, .32, .75, .12, 365, 2150)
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
        engage(out, .011, 2.09, 'vault')
        # Slow the ring of two real safe panels behind the first bolt.
        layer(out, STEEL, .129, .344, .078, .51, .27, -.42, 138, 1210)
        layer(out, VAULT, 1.018, .46, .151, .77, .51, .37, 92, 2250)
        # As the vault falls, the second recorded door seats against the
        # frame. This wider stroke lasts through the first choir syllable.
        layer(out, OAK, 3.015, .275, .078, 1.08, .74, 0, 45, 224)
        layer(out, TILL, 70.793, .261, .138, 1.12, .61, 0, 62, 516)
        recoil(out, .125, 3, sea)
        layer(out, VAULT, .858, .662, .078, .78, .66, -.18)
        layer(out, TILL, 43.372, .5, .152, .68, .77, .21, 86, 2700)
        layer(out, CHAIN, .29, .96, .21, .45, .65, -.42)
        layer(out, SAFE, 15.833, .225, .011, 1.06, .92, .21, 345, 6380)
        layer(out, LOCK, .941, .306, .14, .81, .67, -.28, 240, 4600)
        spill(out, .213, 1.21, 3)
    elif clear:
        layer(out, MANUAL, 1.545, .21, 0, .83)
        layer(out, FLIP, .16, .18, .008, .91, .81)
        engage(out, .008, 1.52, 'floor')
        recoil(out, .146, 2, sea)
        layer(out, TILL, .37, .9, .034, .71, .91, -.13, 110, 4700)
        layer(out, TILL, 57.543, .27, .146, .66, .94)
        spill(out, .208, .77)
    else:
        layer(out, VAULT, .859, .19, 0, .88, .89)
        layer(out, FLIP, 6.746, .21, .008, .81, .84)
        engage(out, .005, 1.72, 'safe')
        recoil(out, .092, 2, sea)
        layer(out, SAFE, 14.738, .38, .063, .67, .87, -.22)
        layer(out, TILL, 26.37, .55, .064, .7, .95, .21, 97, 4800)
        layer(out, BRASS, .087, .45, .121, .27, .68, -.26, 520, 3500)
        spill(out, .173, .96, 2)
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
    engage(unlock, .005, 1.03, 'pawl')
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
