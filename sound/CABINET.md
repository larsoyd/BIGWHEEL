# BIG WHEEL v1.5.3 · Contact and release

**Try Settings → Debug.** Compare 75 chips, Suit match, Test diamonds, Legendary pack, Relic chain and 3,200 test. The drawer control isolates the end of the count. The four stage and music combinations in the listening archive use the same production scheduler as play.

## What changed

Version 1.5.2 emphasized the lower frame across the entire effect. Its offline fit rewarded less energy at 2.65–5.1 kHz and above 5.5 kHz. The cards also passed through another 2.9 dB high shelf cut and the lower three card ranks used just 34% of the scheduled gain. That left the case and wrapper audible where the strike and pitched response should have stood out. The high shelf is gone. Music levels, timing, choir and master protection are unchanged.

The eight updated banks use 21 additional CC0 recordings. See [the source ledger](CREDITS.txt) and [the edit list](edit.mjs). Sound design decisions followed listening to the game, including the guidance on [emphasizing the point of impact](https://www.soundonsound.com/techniques/drum-compression) and [separating competing cues in games](https://blogs.napier.ac.uk/sounddesign/2026/06/29/game-audio-sound-design/). These measurements describe the mix. They cannot predict a player's biological response.

* The switch and ten wheel pins use close arcade stick and button contacts. The motor has an internal pinball recording and a steel key turning. The lock combines a slot cabinet hit, a pipe striking concrete and spring clips.
* Eight score teeth have discrete chip and clip takes. The final throw is one sprite starting at drawerTime. Its rail precedes the hammer. Staggered quarters and wooden table chip throws leave space for the bell. Larger scores have longer mechanical rolls, with a separate four-note return on Supernova.
* Both stages get register and pinball mechanisms, pitched brass, glockenspiel and chime pendant recordings, with the note and rhythm determined by the event. The four diamond intervals and floor identities remain intact. The higher Blacktide contacts shadow its stage pitches. The two Supernova sprites peak within 3 ms of their scheduled burst.
* All card ranks have distinct bell phrases. A rush of air builds into each Legendary. The draw and buildup follow the animation speed. The landing and bass stay at unit speed.
* The new details are printed into the existing bank layout. The direct attacks stay dry, with five stereo reflections beginning after 16 ms. The game requires no new DSP or additional simultaneous voices. The legacy score and existing choir arrangement remain in place.

## Offline build

Use Node 24 and FFmpeg with libmp3lame. The reference build used FFmpeg 7.1.6. No network is needed to rebuild the audio. The editor verifies the SHA-256 manifests before loading its inputs. The original HQ MP3 downloads are in sound/foley. Six lossless 1.5.2 stereo prints, the old wrapper and audience bank, and the old UI bank live in sound/stems. These are inputs, never distributed to the browser as separate downloads. The legacy Python source for the original material is preserved. The current editor adds only cuts of recorded sounds. Use the tagged historical release to rerender a historical mix.

```sh
npm run audio:build
node sound/edit.mjs --fit ../Hill-climb.json
npm test
```

The optional second command checks attack gain, its duration and the balance with the older frame on 17 training cues. The final search evaluated 49 settings and scored 15 other cues separately. Its three selected values are pinned in sound/attack.json. Changes to these values take effect at the next audio build. The listening passes also changed the actual takes, timing, bell pitches, mask from overlapping coins and gold variations. The fit alone cannot evaluate those choices.

## Reproduce the listening tests

Install the project and desktop dependencies plus NumPy, SciPy, soundfile and pyloudnorm for analysis and A/B export. Start in the project root. The same capture harness is applied to the two checkouts. Only the output device is replaced by Chromium OfflineAudioContext. No changes are made to the score, recording level or compressor for these captures.

```sh
git worktree add --detach ../v152 d421bdadf626ea8bc76c472f60247b29093714a3
electron=desktop/node_modules/electron/dist/electron
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs ../v152 ../before
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs . ../after
python3 sound/compare.py ../before ../after ../AB
python3 sound/check_mix.py ../before ../after ../AB/Body.csv
python3 sound/check_landing.py ../before ../after ../AB
python3 sound/check_attacks.py ../after ../AB
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs --muted . ../muted
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs --soak . ../soak
cat ../soak/*.f32 | ffmpeg -nostats -f f32le -ar 44100 -ac 2 -i - -af ebur128=peak=true:framelog=verbose -f null -
```

A is 1.5.2. B is 1.5.3. The stereo FLAC files alternate A, 480 ms of silence and B. All 72 matched within 0.01 LU. The attack measure uses 1.35–5.3 kHz RMS in the first 20 ms on the matched exports, correcting for the early lock cue and approximately 5 ms of net render latency. With music, median differences were +6.18 dB on the lock, +4.89 dB on reveals, +4.78 dB on deposits, +6.48 dB on diamonds and +6.25 dB on card hits. These numbers are for a narrow time window and frequency band. They are separate from total volume.

The 424-spin, 12-floor sequence measured −14.3 LUFS integrated, 3.7 LU range, −1.8 dBTP and zero clips. The same test measured −14.7 LUFS on 1.5.2. Stereo and mono fold-down were measured. Listening used mono downmixes. The physical playback device, stereo perception and device latency were outside this test.

## Hits

Spin alternates three piston and vault catches. The return, motor and wheel pins play separately. Each card uses one of three paper slides. At normal speed the slide begins 323 ms before the slap and peaks about 35 ms before contact. A recorded slap and a deck on wood land together. The rank bell enters 81 ms later.

A Legendary adds a bass drop at 12 ms, a metallic ring at 25 ms and a quieter prize hit at 58 ms. The ring plays 19% faster with each further Legendary in the hand. Other cards leave the count alone. A new hand starts at the original pitch.

The fifteen stereo FLAC files in `sound/contacts` are the 48 kHz masters. REAPER applies ReaEQ and ReaVerbate to four groups. The room starts after 12 ms for paper, 13 ms for the board, 16 ms for the mechanism and 17 ms for the case. The reverb is high-passed at 245–380 Hz and low-passed at 4.7–6.8 kHz. The offline editor reads the original switch positions from `sound/stems/press.json` and writes new positions after packing the full decays. See [the source ledger](CREDITS.txt).

For payout impacts, `hits.mjs` keeps the attack, mixes in the cabinet above 320 Hz and measures the loudness of the hottest 120 ms. Safe knocks and pendant rattles carry smaller wins into the count. Larger wins have stereo booms, a falling bass, a crash or timpani under them. The original impact positions live in `sound/stems/impact.json` so the editor can extend the tails and write new positions to `art/impact.json` on every build.

No limiter touches a hit or the mix. Every hit is stored at the same ceiling and `art/lift.json` holds how much louder the game plays it. The game's output leaves room above its loudest overlap instead. `check_banks.mjs` refuses a hit that is stored too tall.

| Folder or file | Content |
|---|---|
| hits/*.flac | The 30 finished hits, 48 kHz mono, −3 dBTP |
| hits/sources.json | Prompt, seed, seconds and batches of each material |
| hits/mix.json | Layers of each hit: take, start in ms, length in ms, speed, level in dB, delay in ms |
| hits/effects.json | REAPER effects of each material |
| booms/*.mp3 | CC0 recordings from Freesound laid under the big hits, credited in CREDITS.txt |

The generated takes are not kept. Another graphics card or library version can give other takes from the same seed, so a changed mix starts with a listen. A suit match, gold in a pack, the links of a relic chain and a nudge have samples of their own, which share the bed of a similar sound.

---

## Archive · v1.5.2

# Inside the register · v1.5.2

## The landing

Listen in **Settings → Debug → 75 chips** or **Suit match**. Each uses the production brake and counter scheduler in its own replaceable group. Neither action spends a spin or advances the variation for the next real prize. Test drawer still isolates the final deposit.

On an ordinary Neon 75-chip wedge in v1.5.1, the effects fell from −11.8 dBFS RMS during the first 100 ms after reveal to −44.9 dBFS at 300–400 ms. The music was steady. The release itself was missing. On suit matches the old electronic sweep filled this space with ringing high notes. A second problem was the sustained 1.6 kHz hammer mode at the end of a small deposit.

In v1.5.2, the last 348 ms before the spin clock ends carry a short reversed spring sound into the existing lock, regardless of outcome. The release follows only a paying result. The choice comes from the size, match and stage. It follows the same clock as the visual reveal or Supernova burst. A rolling return and a more widely spread spill carry the motion into the count. The final hammer keeps its timing. Damping its sustain makes space for the returning rail and slot dispenser. The score level and master chain are unchanged.

* The 27 edits in the landing bank include the brake and 13 cuts per stage. Small wedges use three different releases and medium prizes use two. Matches, big wins, vaults and Supernova have separate throws. Each step in a four-link run changes the material and timing of the second catch. Diamonds and cards borrow the short movements. Blacktide adds a chain, hoist and hull knock. No new instruments play on a landing.
* The low pressure layer combines recorded distant blasts, wood and steel. Tuned reflections use the metal, hopper and till recordings, centered on F for Neon and E at sea. The direct lock remains separate. All filters and reflections are printed offline in landing.py. Playback replaces the old match bank with one stereo sprite. There is one release per reveal and at most one per relic or marker, independent of score tick count.
* Four renders were compared. The first left the late bell exposed. The second added rolling change and shortened the isolated ring. The third separated chain movements. The final edit brought forward only the lower hammer mode on two takes. The EQ search evaluated 159 candidates on 19 cues and checked 16 others. Only the new bank uses its selected EQ, with +2.25 dB at 195 Hz, −1.5 dB at 3.65 kHz, −2.75 dB at 7.9 kHz and 14% room return. This is a mix consistency test. Independent listening used mono downmixes.

### Reproduce the 1.5.1 to 1.5.2 comparison

Use the dependencies and rebuild commands below. Run these commands from the 1.5.2 checkout. The baseline worktree needs no dependency install.

```sh
git worktree add --detach ../v151 1fc9e9c9e70fc93dc74595618e44606e70153360
electron=desktop/node_modules/electron/dist/electron
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs ../v151 ../old
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs . ../new
python3 sound/compare.py ../old ../new ../comparisons
python3 sound/check_mix.py ../old ../new ../comparisons/Body.csv
python3 sound/check_landing.py ../old ../new ../comparisons
```

Landings-AB.flac alternates the old and revised mixes for an ordinary wedge, suit match, relic chain and fast win. The full export has 60 pairs. Tracks 11–15 add these four scenarios and a three-card pack. A is 1.5.1 and B is 1.5.2. The first three on the short reel include music. The fourth isolates the effects. The recorded events are scripted through the actual game audio graph with deterministic timing. The harness does not simulate device output latency.

In the music-off Neon wedge test the 300–400 ms window now measures −22.0 dBFS RMS. In the 25-chip Neon test the energy share within 25 Hz of 1,600 Hz fell from 76.8% to 15.0% at 530–680 ms after drawerTime. The corresponding Blacktide 150-chip mode at 1,320 Hz fell from 55.2% to 18.9%. Landing.csv records the windows. These are local changes within the event. They are separate from full-program loudness.

---

## Archive · v1.5.1

The remainder describes the previous revision and its v1.5.0 baseline. Use the v1.5.1 checkout to reproduce the older measurements.

## Listening guide

Try **Settings → Debug**. Test stop and Test drawer isolate the mechanisms. Test diamonds, Test bell, Preview jackpot, 3,200 test and Relic chain use the same banks. Test bell cycles through the floors. Try the sequence again in Blacktide practice. Leave system volume fixed when comparing versions.

Test drawer steps through four sizes. The short comparison plays 25, 150, 500 and Blacktide 3,200, in that order. Each pair plays **v1.5.0 first**, pauses 480 ms, then plays **v1.5.1**. The full set also covers the switch and stop, four diamonds, floor clear, the next spin over a running count, choir disabled and a full spin through an early clear. The four folders combine both stages with music enabled or disabled. “Dry” in a folder name means music off. All final processing including the reflections remains active.

BigWheel-Register-AB.flac matches each pair for loudness. BigWheel-Native-AB.flac preserves game levels. Start the latter at a lower system volume. The new mix is louder.

## What guided the changes

| Evidence or production reference | Decision tested in this game |
| --- | --- |
| [Nintendo's sound team](https://www.nintendo.com/en-gb/Iwata-Asks/Iwata-Asks-Super-Mario-Galaxy/Volume-3-The-Sound-Team/4-Sound-Effects-You-Can-Feel/4-Sound-Effects-You-Can-Feel-205134.html) describes separating a pickup from its arrival and leaving space in the music. | The register answers the wheel with a key, a quieter moving carriage, the arrival click and the terminal drawer. Earlier attempts to highlight the pins by dipping the band interrupted play. Version 1.5.1 uses a separate metal attack and leaves music gain alone. |
| [Riot, The Frequencies of Folklore](https://www.leagueoflegends.com/en-us/news/dev/the-frequencies-of-folklore/) describes giving related actions a musical family, using octaves for readability and tempering bright sounds through repeated play. | Keep the stage pitches. Reuse the upper octave as a short response to the choir. Retune only the bell. Reduce two persistent modes on the antique register. |
| [Blizzard, Play by Sound](https://www.gdcvault.com/play/1023010) and [DICE, HDR Audio](https://media.gdcvault.com/gdc09/slides/GDC09_Clerwall_HDRAudio.pdf) discuss directing attention in a busy mix. | One lock per wheel, one drawer per deposit. A floor or diamond phrase takes priority over the choir response. Remove redundant drum, coin and lead layers before changing level. |
| [That Sound’s Juicy!](https://doi.org/10.1007/978-3-030-89394-1_24) found stronger presence with enhanced audio. [Heikkilä et al.](https://doi.org/10.1371/journal.pone.0361519) found benefits for game audio versus silence, with more uncertainty about music on top of effects. | Evaluate presence and legibility with music both off and on. Keep essential contact and closure audible with the choir disabled. |
| [Dixon et al.](https://doi.org/10.1007/s10899-013-9391-8) found that celebratory sounds can distort estimates of wins. [Salimpoor et al.](https://pubmed.ncbi.nlm.nih.gov/21217764/) studied anticipation and peak pleasure in music. | Keep the loss path separate. Reserve the longer response and deeper release for large wins. The musical study supplies context for anticipation. No physiological response was measured here. |

These references motivated listening comparisons. Frequencies, timing, level and decay are decisions for these particular recordings. No study supplies an optimal set of EQ knobs.

## Event map

All musical times come from the live game. All offsets inside the recordings are in seconds in the corresponding Python files. [CREDITS.txt](CREDITS.txt) lists the author, license, page and exact download for each of the 22 CC0 recordings. The checked-in files are the unedited Freesound HQ MP3 versions. They include all three requested register sources. Freesound's original upload masters are separate files.

| Action | Production path and sound |
| --- | --- |
| Press, release, skull | `audio.switchDown/switchUp/skull` → press. Three different button, switch, flipper and catch contacts plus a separate return. Skull danger keeps its own falling cue. |
| Spin, nudge, stop | `main → motion → audio.spin` → cabinet-fx pins, motor and wind. Ten physical teeth, one impact stop 38 ms before the wheel clock ends. Nudge retains its two directional pins. Continued music, the final pin strikes and a delayed mechanical return lead into the payout. |
| Result and chain | `main.payout → audio.counter → payoutCues` schedules the chain, then key, punch or vault. Chain leads keep their own pitched material and receive one latch. An out result skips the reward sequence. |
| Transfer and adding machine | `tally.sounds` → counter 13 or 22–23, 14 and 0–10. The long run uses 24 or 25. Eight separately cut teeth from 637736, interleaved with coin drops and a short pawl run. Tooth rates stay within 5% of unity. The flight uses a length-matched slide. No sub pulse follows each tick. |
| Progress | `milestones.contacts/strike → audio.lamp` → impact. 25%, 50%, 75%, 90% use increasing contact, register, lock and ratchet layers. The notes are F, A flat, C, E flat or E, G, B, D. Late frames play the highest eligible contact. |
| Deposit | At `chain.length + drawerTime(plan)`, 18 ms after the end of the count, play one meter sample. The small drawer uses 11 or 12 on Neon and 15 at sea. The 150, 500 and 2,500 thresholds select 16–17, 18–19 and 20–21. Each pair has one take per stage. Key at zero, spring at 17 ms, return drive at 83–92 ms and a separately edited antique register bell beginning at 169–216 ms. The longest throws engage a second rail and run out coins for up to 1.84 seconds. |
| Floor and surplus | `milestones.announce → audio.milestone` → six different recorded bell patterns plus a register and spill. A mark within 155 ms of the deposit shares its mechanism. Overflow and repeat locks have separate cues. |
| Jackpot and Supernova | Vault, falling coins and the choir with horns or the choir-off jackpot melody. Unmarked choir awards of 500+ place three quiet brass notes on accelerating teeth. At rank 7, a short unlock precedes the deep stop, wide trays and a four-note rise. The burst uses the very same `novaTime` as `awardCues`. |
| Blacktide | Impact and bell accents have dedicated takes. The chest, trunk, chain pulley, coins and ship bell sit alongside the existing boarding sprite, cannon, watch bell and shanty. Changing stages releases the ship group. The musical notes change independently of mechanism speed. |
| Packs and other rewards | `audio.deal/collect/windfall/ui` layer punch, vault or key with foil, grant, chain and chip cues. Menu feedback stays on its own bus. Debug sounds share one replaceable audition group. |

## Why the earlier mix sounded light

* **The gain changes accumulated.** The 1.5.0 output trim of 0.44 was 5.82 dB below 1.4.3's 0.86. A further 0.52 multiplier hit the band at the end of spins. On choir awards the music target fell from 0.47 to 0.066. Diamond and goal automation then lowered the shared effects and music bus. Looking only at peaks missed the resulting holes. The minimum measured pre-compressor music gain in the comparison sequence was 0.0436 versus 0.3995 at rest.
* **The short pulse dominated.** One brief filtered 25.112 s register fragment and an oscillator supported most impacts. Peak normalization rewarded a short spike even with weak follow-through. The third and fourth Neon diamonds measured −29.22 and −29.28 dBFS of 100–300 Hz energy in their first 160 ms. The mechanism effectively stopped getting heavier.
* **Different prizes made the same final gesture.** The final throw depended on stage and variation. A small payout and the largest prize could use the same drawer. Speeding up a single slide for shorter flights stripped body from it. The master of the payout group also faded before a long tray could settle.
* **The original success criteria were incomplete.** The old search measured changes to isolated dry cues, and the old A/B normalized away the native level difference. High crest and little compressor activity can coexist with weak sustained energy. The previous listening pass accepted a distracting dip. Artist interviews suggested options to try, but never established that this specific mix worked.

## Changes and iteration

The score level now changes only through settings and the existing stage and progression controls. No spin, loss, pack, milestone or payout envelope automates the band. The gain path before the safety compressor holds at 0.47 × 0.85 with music on, and zero with it disabled. The output trim is 0.635. The safety compressor uses a −2.75 dB threshold, 2 dB knee, 6:1 ratio, 4 ms attack and 55 ms release. It still catches peaks on overlaps. It is not a loudness normalizer.

In chassis.py nine combinations of register, trunk, vault and flipper recordings provide the weight and return. The central 56–91 Hz supporting modes include second and third harmonics. In finish.py a 680 Hz crossover separates frame and metal. The parallel nonlinear processing builds up recoil while retaining a direct path. A high-passed stereo room uses 12 ms pre-delay, nominal 290 ms T60 and a 14% RMS return cap. Repeated pins and teeth use a shorter impulse and about 6% return. Bass stays centered. The game only decodes the finished sounds.

The first heavier pass obscured several bells. After independent listening, we moved the hammer after the main drawer stroke and restored the leading metal edge. A further pass separated fast and normal carriage edits, added a physical hopper through long counts and brought out the last two Neon pitches. The last pass lengthened the vault recoil and checked the decoded attack peak within 4 ms of the start of the Supernova sample.

The five-parameter hill climb tested 145 combinations on 14 cues and compared accepted steps against 12 other cues. Validation cost dropped from 11.85 to 0.46. The chosen settings apply +2.5 dB at 195 Hz, −1.25 dB at 3.65 kHz and −2.75 dB at 7.9 kHz. The cost measures consistency against design targets. It cannot measure pleasure. Keep the event-level checks and listen to the full native mix as well.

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
git worktree add --detach ../baseline c094bae856529258cce700fb8a4b5ef8a1ea5c4f
electron=desktop/node_modules/electron/dist/electron
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs ../baseline ../before
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs . ../after
python3 sound/compare.py ../before ../after ../AB
python3 sound/check_mix.py ../before ../after ../AB/Body.csv
"$electron" --ozone-platform=headless --disable-gpu sound/capture.cjs --soak . ../soak
cat ../soak/*.f32 | ffmpeg -nostats -f f32le -ar 44100 -ac 2 -i - -af ebur128=peak=true:framelog=verbose -f null -
```

The renderer bundles each revision's scheduler and final audio graph. It replaces the output device with Chromium OfflineAudioContext and drives deterministic events at 128-frame boundaries. It waits for decoding and holds the clock during event dispatch. This checks the sound mix independently of hardware latency and frame drops. The test harness explicitly plays the legacy brake and UI landing when present. No standalone test synth or external soundtrack is mixed in.

## Measured results

Forty stereo pairs at 44.1 kHz, ten scenarios under each of four stage and music combinations. Each pair is matched with a scalar gain, 8 ms edge fades and a headroom constraint, encoded in lossless 24-bit FLAC. Decoded halves matched within 0.01 LU. The separate native reel retains the actual final levels.

| Measure | v1.5.0 | v1.5.1 |
| --- | ---: | ---: |
| Native sample peak, dBFS | −6.91 | −2.85 |
| Native 4× estimated true peak, dBTP | −6.90 | −2.80 |
| Clips | 0 | 0 |
| Maximum compressor reduction sampled at 20 ms, dB | 1.80 | 3.40 |
| Median peak to RMS, dB | 16.49 | 14.03 |
| Median active 20 ms envelope spread, dB | 8.71 | 13.35 |
| Median 55–100 Hz power | 9.41% | 13.80% |
| Median 100–300 Hz power | 16.37% | 28.30% |
| Median 2.5–5.5 kHz power | 6.30% | 3.87% |
| Neon diamonds, first to fourth 100–300 Hz rise | 4.64 dB | 7.46 dB |
| Blacktide diamonds, first to fourth rise | 5.69 dB | 8.83 dB |

For music-off clips, the median 100–300 Hz RMS at the wheel stop rose 4.15 dB after matching the entire clip for loudness. The same measure for the eight standalone deposits rose 4.16 dB. Supernova rose 3.28 dB at the burst. Each window covers the first 160 ms at the event marker. Use the matching gain from Levels.csv with the values in Body.csv. The per-scene spread uses the 95th minus the 10th percentile of active windows within 40 dB of the loudest. The music path check follows the actual connected gain nodes upstream of the safety compressor.

Across the 12 scripted 150-second floor trials with music, the new mix measured −15.0 LUFS integrated, 3.7 LU loudness range and −2.2 dBTP with zero clips. The previous run measured −21.4 LUFS. This is a deliberately dense PC game test. It is louder than the earlier console reference. Check at low system volume first. Auditions used mono downmixes, with stereo and low-frequency fold-down measured separately. Playback hardware, individual preference and real device latency remain outside this bench test.
