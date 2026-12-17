"""Wheel pins, cabinet movement and a choir-off jackpot phrase for forge.pack."""
from cabinet import (GEARS, DRAWER, TILL, COINS, TRAY, FLIP, layer, ring, spill, stereo)
from forge import put, shouts, rumble, whoosh, unity
from impact import wheel, key


def objects():
    deck = {}
    for i, start in enumerate([.228, 2.146, 4.65, 5.046, 16.213, 19.631, 20.978, 22.829, 25.426, 22.46]):
        pin = stereo(.087)
        layer(pin, GEARS, start, .075, 0, .72, .82, low=190, high=5700)
        layer(pin, DRAWER, 8.103+i*.061, .052, .004, .38, .78, low=150, high=4100)
        layer(pin, FLIP, [.175,.699,1.0,2.53,3.233,5.328,6.746,8.273,4.228,8.635][i],
              .079, .001, .51, .83, low=151, high=980)
        deck['pin'+str(i)] = pin
    motor = rumble()
    layer(motor, DRAWER, 8.057, .69, .01, .49, .89, low=110, high=3100)
    rain = stereo(1.71)
    spill(rain, .003, .84, 2)
    chip = stereo(.32)
    layer(chip, COINS, 13.758, .32, 0, .82, .93, low=475, high=6600)
    layer(chip, TRAY, 5.73, .22, .055, .46, .95, -.22)
    # Keep the original choir-off melody and crowd. No second kick or synth coins.
    jack = stereo(3)
    put(jack, shouts(), .014, .68)
    for i, f in enumerate([1046, 1318, 1567]):
        ring(jack, .065+.174*i, .41, f, .71, -.4+.4*i)
    for i in range(8):
        ring(jack, .712+i*.097, .21, [783,1046,1318,1568][i%4], .51, (-1)**i*.37)
    put(jack, whoosh(1.61, True), .44, .19)
    deck.update(motor=motor, slam=wheel(), launch=whoosh(.87, True), wind=whoosh(1.94),
                small=key(), jack=jack, rain=rain, fail=whoosh(1.4, True), chip=chip)
    return {k: unity(v) for k, v in deck.items()}


if __name__ == '__main__':
    from forge import pack
    pack(proof=False)
