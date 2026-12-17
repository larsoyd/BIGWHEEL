# Inside the register · v1.5.0

## Listening guide

Try **Settings → Debug**. Test stop and Test drawer isolate the mechanisms. Test diamonds, Test bell, Preview jackpot, 3,200 test and Relic chain use the same banks. Test bell cycles through the floors. Try the sequence again in Blacktide practice. Leave system volume fixed when comparing versions.

The short comparison plays 25, 150, 500 and Blacktide 3,200, in that order. Each pair plays **v1.4.3 first**, pauses 480 ms, then plays **v1.5.0**. The full set also covers the switch and stop, four diamonds, floor clear, the next spin over a running count, choir disabled and a full spin through an early clear. The four folders combine both stages with music enabled or disabled. “Dry” in a folder name means music off. All final processing including the reflections remains active.

## What guided the changes

| Evidence or production reference | Decision tested in this game |
| --- | --- |
| [Nintendo's sound team](https://www.nintendo.com/en-gb/Iwata-Asks/Iwata-Asks-Super-Mario-Galaxy/Volume-3-The-Sound-Team/4-Sound-Effects-You-Can-Feel/4-Sound-Effects-You-Can-Feel-205134.html) describes separating a pickup from its arrival and leaving space in the music. | The register answers the wheel with a key, a quieter moving carriage, the arrival click and the terminal drawer. A dip confined to the band exposes the last few pins. Compared three depths. The deepest dip sounded like a hole in the music. |
| [Riot, The Frequencies of Folklore](https://www.leagueoflegends.com/en-us/news/dev/the-frequencies-of-folklore/) describes giving related actions a musical family, using octaves for readability and tempering bright sounds through repeated play. | Keep the stage pitches. Reuse the upper octave as a short response to the choir. Retune only the bell. Reduce two persistent modes on the antique register. |
| [Blizzard, Play by Sound](https://www.gdcvault.com/play/1023010) and [DICE, HDR Audio](https://media.gdcvault.com/gdc09/slides/GDC09_Clerwall_HDRAudio.pdf) discuss directing attention in a busy mix. | One lock per wheel, one drawer per deposit. A floor or diamond phrase takes priority over the choir response. Remove redundant drum, coin and lead layers before changing level. |
| [That Sound’s Juicy!](https://doi.org/10.1007/978-3-030-89394-1_24) found stronger presence with enhanced audio. [Heikkilä et al.](https://doi.org/10.1371/journal.pone.0361519) found benefits for game audio versus silence, with more uncertainty about music on top of effects. | Evaluate presence and legibility with music both off and on. Keep essential contact and closure audible with the choir disabled. |
| [Dixon et al.](https://doi.org/10.1007/s10899-013-9391-8) found that celebratory sounds can distort estimates of wins. [Salimpoor et al.](https://pubmed.ncbi.nlm.nih.gov/21217764/) studied anticipation and peak pleasure in music. | Keep the loss path separate. Reserve the longer response and deeper release for large wins. The musical study supplies context for anticipation. No physiological response was measured here. |

These references motivated listening comparisons. Frequencies, timing, level and decay are decisions for these particular recordings. No study supplies an optimal set of EQ knobs.

## Event map

All musical times come from the live game. All offsets inside the recordings are in seconds in the corresponding Python files. [CREDITS.txt](CREDITS.txt) lists the author, license, page and exact download for each of the 20 CC0 recordings. The checked-in files are the unedited Freesound HQ MP3 versions. They include all three requested register sources. Freesound's original upload masters are separate files.

| Action | Production path and sound |
| --- | --- |
| Press, release, skull | `audio.switchDown/switchUp/skull` → press. Three different button, switch, flipper and catch contacts plus a separate return. Skull danger keeps its own falling cue. |
| Spin, nudge, stop | `main → motion → audio.spin` → cabinet-fx pins, motor and wind. Ten physical teeth, one impact stop 38 ms before the wheel clock ends. Nudge retains its two directional pins. Spins longer than a second dip the band to 52% before the lock and restore it by 90 ms after landing. |
| Result and chain | `main.payout → audio.counter → payoutCues` schedules the chain, then key, punch or vault. Chain leads keep their own pitched material and receive one latch. An out result skips the reward sequence. |
| Transfer and adding machine | `tally.sounds` → counter 13, 14 and 0–10. Eight separately cut teeth from 637736, interleaved with coin drops and a short pawl run. Tooth rates stay within 5% of unity. The flight uses a length-matched slide. No sub pulse follows each tick. |
| Progress | `milestones.contacts/strike → audio.lamp` → impact. 25%, 50%, 75%, 90% use increasing contact, register, lock and ratchet layers. The notes are F, A flat, C, E flat or E, G, B, D. Late frames play the highest eligible contact. |
| Deposit | At `chain.length + drawerTime(plan)`, exactly 18 ms after the count ends, play one meter sample, 11 or 12 on Neon, 15 on Blacktide. Key at zero, spring at 17 ms, carriage and hard stop around 102–114 ms, the original ringing register and coins from 246 ms. The bell is part of the recording. Avoid a second hit around the same instant. |
| Floor and surplus | `milestones.announce → audio.milestone` → six different recorded bell patterns plus a register and spill. A mark within 155 ms of the deposit shares its mechanism. Overflow and repeat locks have separate cues. |
| Jackpot and Supernova | Vault, falling coins and the choir with horns or the choir-off jackpot melody. Unmarked choir awards of 500+ place three quiet brass notes on accelerating teeth. At rank 7, a short unlock precedes the deep stop, wide trays and a four-note rise. The burst uses the very same `novaTime` as `awardCues`. |
| Blacktide | Impact and bell accents have dedicated takes. The chest, trunk, chain pulley, coins and ship bell sit alongside the existing boarding sprite, cannon, watch bell and shanty. Changing stages releases the ship group. The musical notes change independently of mechanism speed. |
| Packs and other rewards | `audio.deal/collect/windfall/ui` layer punch, vault or key with foil, grant, chain and chip cues. Menu feedback stays on its own bus. Debug sounds share one replaceable audition group. |

## Mix and offline tuning

The original 1 ms, 7:1 compressor with a −9 dB threshold, duplicate landings and overlapping drum layers reduced peak contrast. The former high shelf attenuated everything through the effects route above 2.15 kHz. The replacement shelf is −2.9 dB at 3.45 kHz on general effects. The equalized payout group feeds the duckable bed directly. Milestone strikes bypass the bed. Music has separate score, spin and payout envelopes. All paths still cross the enabled gain, safety compressor (−4.5 dB threshold, 3 dB knee, 4:1, 6 ms attack, 90 ms release) and 0.44 output trim. The gain change makes the new native mix quieter. The matched files remove this advantage or disadvantage.

Low mids come from the recorded drawer. A short centered 56–84 Hz reinforcement includes second and third harmonics. The cabinet atlas attenuates side energy below 230 Hz. Coin tray and chain details spread out above it. The offline room is a seeded stereo impulse with damped reflections, 12 ms pre-delay, 252.5 ms nominal T60 and a return capped at 13% of dry RMS. Pins and teeth get a shorter return at under 6%. No convolution or analysis runs during gameplay. One-shot banks decode once. The game retires old groups, limits incidental UI voices to ten and schedules at most 38 teeth per count.

The first listening pass found a persistent 4 kHz bell mode and two late teeth. After correcting cuts, narrow EQ and bell decay, the second pass found a fading last quarter under the choir. Testing an absent, softer and stronger bell response favored the middle take. In the 3,200 music-off renders the last quarter rose from −27.58 dBFS to −25.25 on Neon and −24.31 on Blacktide. Marked awards already have a melody and omit this response. An independent listener still heard some intermediate 500 notes blending with cheering on Neon. We kept that balance so the drawer stays in front. Auditions used mono downmixes. Stereo width and fold-down were checked numerically.

`fit.py` searches five parameters by testing both directions at four step sizes. Its cost uses band ratios, early peak retention, crest loss, wet RMS and late reflection energy. The targets are design choices. The first pass tried 130 settings. The final pass tried 154 settings on 12 cues and selected among improving steps using nine different validation cues. Validation cost dropped from 10.940 to 0.273. Two later changes improved training cost but worsened validation and were discarded. The chosen settings in `voicing.json` apply +2.25 dB at 195 Hz, −2 dB at 3.65 kHz and −3.125 dB at 7.9 kHz. Repeating the search selected identical settings.

## Reproduce from the project root

Use Node 24, Python 3, FFmpeg with libmp3lame and the pinned desktop dependencies. The tested environment used FFmpeg 7.1.6. Different encoders and Web Audio implementations can differ by small amounts.

```sh
npm ci
npm run desktop:setup
npm run desktop:test
python3 -m pip install numpy==2.3.5 scipy==1.17.0 soundfile==0.14.0 pyloudnorm==0.2.0
sha256sum -c sound/foley/SHA256SUMS.txt
mkdir -p ../dry
BW_DRY="$PWD/../dry" python3 sound/rebuild.py
python3 sound/fit.py ../dry ../Hill-climb.json
npm test
npm run build
```

The normal rebuild is just `python3 sound/rebuild.py`. The dry output and fitting commands are optional. The search prints the selected values and leaves the checked-in voicing untouched. The six packed banks rebuilt byte-for-byte on this toolchain. The game uses the embedded audio only.

```sh
git worktree add --detach ../baseline 0e036c98258c9bc41be9f21e0754576027516c9e
electron=desktop/node_modules/electron/dist/electron
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs ../baseline ../before
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs . ../after
python3 sound/compare.py ../before ../after ../AB
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs --soak . ../soak
cat ../soak/*.f32 | ffmpeg -nostats -f f32le -ar 44100 -ac 2 -i - -af ebur128=peak=true:framelog=verbose -f null -
```

The renderer bundles each revision's scheduler and final audio graph. It replaces the output device with Chromium OfflineAudioContext and drives deterministic events at 128-frame boundaries. It waits for decoding and holds the clock during event dispatch. This checks the sound mix independently of hardware latency and frame drops. The test harness explicitly plays the legacy brake and UI landing when present. No standalone test synth or external soundtrack is mixed in.

## Measured results

Forty 44.1 kHz stereo pairs, ten scenes per condition. Levels are native unless marked. Matching uses integrated BS.1770 loudness per excerpt with only scalar gain, identical 8 ms edge fades and a shared headroom constraint. Both halves of every exported pair matched within 0.01 LU. The highest matched true peak was −2.40 dBTP. All stereo FLACs are 24-bit and checked after decoding.

| Statistic | v1.4.3 | v1.5.0 |
| --- | ---: | ---: |
| Clipped samples | 0 | 0 |
| Highest sample, dBFS | −2.20 | −6.91 |
| Highest 4× estimated true peak, dBTP | −2.19 | −6.90 |
| Most compressor reduction sampled every 20 ms, dB | 8.51 | 1.80 |
| Median peak to RMS, dB | 11.77 | 16.45 |
| Median stop attack crest, dB | 7.73 | 10.68 |
| Median drawer attack crest, dB | 9.84 | 11.47 |
| Median Supernova attack crest, dB | 6.36 | 12.72 |
| Median active 20 ms envelope spread, dB | 10.70 | 8.28 |
| Median power at 25–55 Hz | 18.46% | 11.29% |
| Median power at 100–300 Hz | 18.72% | 16.65% |
| Median power at 2.5–5.5 kHz | 3.20% | 6.55% |

The denser physical details fill more space between attacks, so the short-window spread narrowed even as the attacks became more distinct. The active spread is the 95th minus the 10th percentile above a relative −40 dB gate. Attack crest compares the first 30 ms peak with the first 120 ms RMS at the scheduled mark. Worst stereo-to-mono RMS change was −0.50 dB. See Levels.csv and Transients.csv for every scene, frequency band and event.

The separate music-on stress run concatenated 12 scripted 150-second floor tests with 424 spins, 108 fast spins and 35 clears. It measured −21.4 LUFS integrated, 3.4 LU range, −6.4 dBTP and zero clips. [Sony ASWG R001](https://github.com/Sony-ASWG/Loudness/blob/main/ASWG-R001%20v1.2.pdf) gives a −24 ±2 LKFS home reference. The dense stress run sits 0.6 LU above that range. It deliberately repeats large awards and skips menu time. This is a PC game mix check without a console compliance claim.
