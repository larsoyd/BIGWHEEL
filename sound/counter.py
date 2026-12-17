"""Eight different ratchet teeth, coin and slide details, and complete register throws."""
from finish import bell_filter
from forge import put
from cabinet import (take, GEARS, TILL, MANUAL, DRAWER, COINS, TRAY, CHEST, CHAIN, OAK,
                     layer, pack, ring, stereo, weight)

# The clicks are separate physical turns in the adding machine take.
TEETH = [2.159, 4.660, 5.045, 16.213, 19.631, 20.978, 22.829, 25.426]


def drawer(variant):
    out = stereo(1.08)
    # Strike the key right on drawerTime. The spring runs to the hard stop,
    # then the hammer hits the register bell. Don't retrigger a separate impact.
    layer(out, MANUAL, 1.545, .174, 0, .84, .98)
    layer(out, DRAWER, 8.527, .237, .017, .38, 1.06, -.19, 210, 6700)
    # Dampen only the two ringing modes on the actual register take. The
    # unfiltered key and coins keep their leading edges on small speakers.
    alt = variant == 1
    bell = take(TILL, 49.313 if alt else .368, .86 if alt else .884,
                .93, 92, 4300 if alt else 5700)
    bell = bell_filter(bell, 4035, 10, -6 if alt else -3)
    bell = bell_filter(bell, 7095, 7, -2.5)
    put(out, bell, .02 if alt else .017, .78 if alt else .91, .06)
    if alt:
        layer(out, MANUAL, 10.668, .47, .025, .61, 1, -.12, 110, 5600)
        layer(out, TILL, 57.544, .216, .114, .69, .96)
    else:
        layer(out, MANUAL, 2.224, .558, .059, .52, .95, -.13, 170, 5800)
        layer(out, TILL, 25.112, .269, .104, .78, .91)
    weight(out, .114 if variant == 1 else .102, .61, 73, .052)
    layer(out, COINS, 1.249, .61, .246, .43, .91, .37, 480, 8000)
    layer(out, TRAY, 1.375, .534, .357, .37, .87, -.42, 560, 7400)
    layer(out, COINS, 13.757, .26, .57, .19, .84, .28, 510, 7300)
    if variant == 2:
        layer(out, CHEST, .231, .43, .021, .52, .89, -.23)
        layer(out, OAK, 3.014, .36, .111, .64, .93)
        layer(out, CHAIN, .302, .52, .172, .4, .82, .49)
        ring(out, .16, .38, 1318.51, .89, -.18, True)
    return out


def render():
    parts = {}
    for i, start in enumerate(TEETH):
        tick = stereo(.061)
        layer(tick, GEARS, start, .059, 0, .73, .84, low=270, high=4500)
        layer(tick, DRAWER, 8.155+i*.061, .042, .006, .5, .79, low=290, high=3100)
        parts[i] = tick
    for i, start in enumerate([13.76, 1.257]):
        parts[8+i] = stereo(.087)
        layer(parts[8+i], COINS, start, .081, 0, .82, .93, low=690, high=7400)
    # A short run of pawls under the last few teeth. No sweeping tone or drum.
    parts[10] = stereo(.41)
    layer(parts[10], GEARS, 4.681, .437, 0, .66, 1.08, low=390, high=5900)
    parts[11], parts[12] = drawer(0), drawer(1)
    parts[13] = stereo(.51)
    layer(parts[13], DRAWER, 8.178, .523, 0, .59, 1.04, -.13, 190, 4700)
    layer(parts[13], TILL, 43.268, .289, .204, .62, 1.02, .23, 220, 3400)
    parts[14] = stereo(.147)
    layer(parts[14], DRAWER, 8.779, .173, 0, .9, 1.02, low=160, high=5700)
    parts[15] = drawer(2)
    pack('counter', parts)


if __name__ == '__main__':
    render()
