# Big Wheel

A two-stage, twelve-floor single-player wheel roguelike built with Three.js, Blender and Web Audio. Every run deals its own relics and playstyles. Pick a suit, bend the odds with what you find, and decide whether to bank a clear or face more skulls for a better pack. The game uses play chips only. Your run, best score and settings save locally when storage is available. The desktop game and each browser keep separate saves.

## Start the game

**Desktop players** can [download a release](https://github.com/larsoyd/BIGWHEEL/releases/latest), unpack the full folder and open `BigWheel` on Linux, `BigWheel.exe` on Windows or `Big Wheel.app` on macOS. Chromium, Node.js, music, models and fonts are included. F11 or Alt+Enter toggles fullscreen. See [desktop builds and reuse](desktop/README.md) for building and distribution.

**Offline browser players** can download the HTML file from the same release and open it locally. Keep the file at a stable path if you want to continue a saved browser run.

**Blacktide** begins when you clear Neon Royale’s sixth floor. Press **F** to bank a clear, or use the last spin. Choose one of the three treasures on the Blacktide arrival screen. Click a card or its **Take** button, or press **1**, **2** or **3**. Space skips the reveal. If your last saved run was a six-floor victory in v1.3, use **Continue** to board with that build. Existing wins and high scores stay on your profile.

Open **Settings → Debug → Blacktide floors** from the title screen or during a run to practise any pirate floor with a starter build. Practice uses a separate score and inventory. Main menu returns to the original run. Your normal save, best score and wins survive even if you quit during practice. Sound and graphics preferences apply across modes.

**Artifacts** holds three animated hidden bonuses and six medals. The medals go to the pairs of cards that help each other most in your run. Open **Relics → Artifacts** to see them. In **Settings → Debug**, use **Preview jackpot**, **3,200 test** or **Relic chain** to try the Hyper effects.

**Start a run** from New Run, or use Play Again after a win or loss. Three playstyles are dealt. Select one with the mouse, arrow keys or 1 to 3, then confirm with Start Run or Enter. Escape backs out. Continue resumes an existing run. Opening the picker leaves a saved run intact until you start a replacement. Escape during play opens Settings, where you can return to the main menu or start a new run.

**Build from source** with Node.js 22.12 or newer and `npm ci`. Use `npm run desktop:setup` once and `npm run desktop` for Electron. For a single offline HTML file, use `npm run build` and open `output/index.html` in a current browser.

Press **Escape** and choose **Debug → Legendary pack** for a replayable three-card demo. The preview leaves your inventory, reroll and score untouched.

**Measure gameplay** with `npm run perf` after installing Chromium and the desktop dependencies. The [benchmark guide](perf/README.md) covers the graphics checks, full production runs, trace files, comparison commands and visual tests.

## Play

Select a suit with 1, 2 or 3, then press Space or click Spin. A match starts at double. In Neon Royale, aim for 500 chips in five spins, then 950, 1,500, 1,875, 2,425 and 3,250. The score at the top counts the whole run. Each floor has its own target.

**The wheel picks up speed within each stage.** A normal spin takes 2.56 seconds on floor 1 and 2.23 seconds on floor 6. Fast spins go from 1.19 to 1.03 seconds. Relic chains play a little quicker and the first chip arrives sooner. Blacktide starts back at the opening speed and builds again. Nudges keep their timing, and reduced motion keeps the same pace throughout.

**Follow the lights.** Choose a suit to flash its live wedges. Four lights mark 25%, 50%, 75% and 90% of the floor target. The last pin turns green when you clear the floor. Each floor has its own bell. Pass the target for a rapid double-bell roll. In **Settings → Debug**, use **Test diamonds** to hear the rising notes and **Test bell** to cycle through the six clears without spending a spin.

**Save a nudge or spend it.** A and D swap the result for a higher-paying neighbor. The original suit pick stays locked. Every floor starts with a fresh nudge. A skull ends the run unless you can spend a nudge to move off it. Pick a side or use Space to take the higher payout. On the last spin you still need to clear the floor. Skulls pay zero to effects that read neighboring or opposite wedges.

**Bank or risk it.** Press F once you hit the target to take a relic, cross to Blacktide or finish the run. Unused spins expire. To chase a better pack or score, hit Risk It or press Space instead. Extra skulls are active immediately. A skull can end your run even after you reach the target. All 16 wedges have equal odds unless a card changes them. The wheel and the counter under Nudge show the danger on your next spin.

| Neon Royale floors | Skulls before target | Skulls after target |
| --- | --- | --- |
| 1 to 3 | 1 of 16 | 2 of 16 |
| 4 | 1 of 16 | 3 of 16 |
| 5 to 6 | 2 of 16 | 4 of 16 |

**Hidden bonuses.** Each regular spin that avoids a skull has a 1 in 8 chance to reveal a bonus until you find one on that floor. You can pick up an extra nudge, a spin or a relic reroll. A last-spin reward always gives you another spin. On floor six, a reroll becomes a nudge. Changing wedges keeps your reward and never rolls a new one.

You start each run with one reroll. Unused rerolls carry over between floors. Open Relics for the collection. R deals a new pack or takes another life, I opens your relics and S your playstyle. M toggles audio. Escape opens settings for music, effects, faster spins and starting over.

**Keys, mouse and touch play the same game.** Each button on the wheel's page has a key and the other way round. Space always spins. Tab moves between buttons and Enter presses the one in focus. A screen reader gets the sixteen wedges in order from the pointer, where the wheel stopped, what it paid, what is left and why something is not possible yet. On a touch screen the first tap on a card shows what it does with your build, the second takes it.

You keep your playstyle for the whole run. Press S to read it again, and select the score to see the last payout. Runs saved before relics were dealt keep their old relics and playstyles until they end.

## Stage II · Blacktide

You keep your run score, relics, playstyle and unused rerolls. Take one treasure on boarding and one after each of the first five pirate floors. That makes eleven relics, or more with a card that lets you take two. Your floor balance and spin allowance reset each time. The win counter advances when you clear Kraken’s Maw.

| Floor | Target | Gold | Skulls before / after goal |
| --- | ---: | ---: | ---: |
| Smuggler’s Bay | 4,100 | 750 | 2 / 4 |
| Cannon Cay | 5,250 | 750 | 2 / 4 |
| Cutlass Reef | 6,750 | 750 | 2 / 4 |
| Gallows Reach | 8,600 | 750 | 3 / 5 |
| Maelstrom | 11,000 | 750 | 3 / 5 |
| Kraken’s Maw | 14,500 | 1,000 | 3 / 5 |

Check the brass marks below the suits. A **chest** adds 250 after multipliers. A **cannon** adds the opposite face value before multipliers. A **cutlass** doubles the payout multiplier on a match. A skull covers the entire wedge. Nudge previews include the destination mark, and banking safely ends the floor.

Packs at sea draw from 18 relics that never show up in Neon Royale. After the third pirate floor, half of the cards come from nine more. If a rarity runs out, relics from the earlier floors fill the gap.

## Relics and playstyles

**A seed deals every run.** It makes 72 relics and three playstyles for that run. 36 relics belong to the first floors, nine to the packs after floors 4 and 5, 18 to the sea and nine to its last three packs. A card has one or two gains, up to one cost and sometimes a twist, such as skulls that move with every spin. It says all of that in plain words.

**Rarer cards do more.** Each card is played on three test floors by the exact solver. Its rarity says how many percentage points it has to add to the three chances together, with its cost already taken off.

| Rarity | Odds in a pack | Relics per run | Points a relic adds | Cost |
| --- | ---: | ---: | ---: | --- |
| Common | 51% | 23 | 42 to 54 | Always |
| Rare | 29% | 22 | 56 to 70 | Always |
| Epic | 15% | 18 | 72 to 88 | Always |
| Legendary | 5% | 9 | 90 to 110 | Never |

**A card shows your real odds.** The figures below its text are your chance to clear the next floor without it and with it, for the best possible play. A **?** means that the wheel has changed too much for an exact answer.

**Each card adds up.** The number on its plate is what the relic adds to an average floor. Below it stand its own part, with every effect beside a green disc for a gain or a red one for a cost, and the part that comes from the relics you hold, one by one. The parts always sum to the number on the plate. A ribbon says it in words, from *Superb combo* to *Hurts this build*.

**The window beside the cards** compares your average floor without the relic, with it, and the target. The small wheel shows which wedges change for each suit, spin and nudge. Point at a wedge to see how it pays, step by step. The inventory and the gallery show the same for relics you own.

**Drafts.** Three face-down cards arrive together and turn over one at a time. A Legendary pauses the deal for its own buildup, gold rays, flying foil and crowd response. Press Space or Enter during a reveal to skip to the choice, then 1, 2 or 3 to pick. No relic appears twice in a pack, and a reroll excludes the cards on the table. At 165% of the target one card is at least Rare, at 225% at least Epic. You keep the guarantee on a reroll. A relic that would lift the next floor by too much is passed over. The limit runs from 20 points for a Common to 42 for a Legendary and grows with each floor and relic. Relics can change the size, odds and guarantee of a pack.

## Sound and effects

Each diamond closes a heavier latch and sounds the next note on a recorded bell. Neon Royale climbs through F, A flat, C and E flat. Blacktide uses E, G, B and D. On a slow frame, only the highest eligible note plays. The floor bell gets priority on a clear.

The band stays at a steady level through the last pins, the payout and the final deposit. A pinball stop locks the wheel, then an antique register counts the award into a coin tray. Listen for a second lock, wood, chain and a ship bell in Blacktide. Supernova releases the vault on the chip burst. Turning off the choir keeps the mechanism and plays the jackpot melody. Press **Settings → Debug → Test drawer** four times to hear the small, medium, jackpot and vault deposits. **Test stop** isolates the wheel lock. **75 chips** and **Suit match** play the approach, wheel lock and full payout without changing the run.

At the target, a brass chime and a teal winged badge confirm the clear. If the same payout takes you higher, the gold counter and a second rising flourish show how many chips you are above the goal. The number is the full surplus on that floor, so it is already included in your run score. Each further payout updates it with a shorter celebration. The next spin is available from the first scoring tick.

The large counter follows your total for the run. The smaller counter tracks the current floor against its target. In Neon Royale, the music builds on the total at 400, 1,500, 3,600 and 7,200 chips. Reeds, brass, voices and the upper melody share the same 160 BPM clock as the 32-bar theme. All percussion stays in that theme. The four eight-bar layers fade in on the same sixteenth-note grid, including when a file finishes decoding late.

When the ship departs, the band fades into a 60-second, 128 BPM instrumental arrangement of the traditional *Drunken Sailor*. The concertina and horn melody rides over a centered sub, stereo bass, kick, claps, rolling toms and ship bells. Both scores share the club synthesizers in sound/club.py. The broadside and bell sound effect has its own mix. Music and mute settings apply to both stages.

The Spin switch depresses on contact and springs back on release. Each press plays one of three variations built from a piston, a vault bolt and the cabinet impact. The wheel lock and payouts have their own impacts. Each card slides out, snaps down and plays a bell phrase by rarity. Legendaries add a deep impact and a metallic ring that rises with each Legendary in the pack. Devices that support browser vibration also get a short pulse with effects and sound on. Click or press a control to start audio. Sound credits are in Settings and [sound/CREDITS.txt](sound/CREDITS.txt). The crowd mix includes recordings by qubodup and Gregor Quendel.

Press Escape and select **Debug → Relic chain** to try three of the older relics, Bottoms Up, Opening Act and Crown Jewel. The 50-chip wedge gains 100, doubles to 300 and triples to 900. Each step lights its relic, plays its own sound and shows the running total. The 3,200 test previews the highest count tier. Previews temporarily animate the balance, then restore it without spending a spin or adding chips.

The final amount flies into your score. Press Space or click Spin as soon as the counter starts rising. The next wheel spin and the payout can run together. During a run, spinning during a preview starts a real turn. Title screen previews return to Debug automatically. Press Escape to end one early. Each real result is saved before the wheel moves. If the goal is secure and spins remain, Space keeps spinning. When you are out of spins, Space continues during the count. A nudge shows only the additional chips. At normal speed the score ramps through eight sound tiers from seven ticks for 25 chips to 38 at 2,500 and above. Eight different adding-machine clicks alternate. The last tick releases one drawer, bell and coin sequence. Awards of 150, 500 and 2,500 chips engage progressively heavier mechanisms. Short and fast transfers have separate carriage recordings.

With Hyper effects off, the transfer uses a short fade. Music, sound, choir, Hyper effects and Fast spins have independent controls. Reduced motion starts with Hyper effects off.

## Work on the game

The wheel renders the raised numbers in two indexed meshes, one for each finish. Skull changes update just the index lists. The payout renderer warms all 24 coin poses at source resolution and reuses the shadowed prize face. While the cache warms, each missing pose still renders live. No score ticks or particles are skipped. Run `node effects-bench.mjs` to time the individual 2D layers with a fixed particle seed. These software canvas timings exclude display compositing and GPU work.

Run `npm test` to check the wheel, relic combinations, payout timing, saved runs, score thresholds, all 256 pack order and speed combinations, dealt relics and packs, exported mesh indices and 120 voyages against the proved rules. The files run side by side in about half a minute. Run `node balance.mjs` to see how far dealt runs get with three ways to choose a relic. A careful player, who takes the relic that is strongest alone, clears floors 1 to 6 in 97.8, 82.5, 57.3, 40.5, 25.2 and 14.8% of 5,251 runs. Run `node risk.mjs` for 10,000 seeded runs with the older relics per banking strategy across all twelve floors, including the always-spin and nudge-reserve tests. These are simulated outcomes for specific decision rules. Run `npm run build` for the self-contained output/index.html. For separate assets use `node build.mjs dist --site`. All runtime assets are present under art. Source code is in src. The WebGL path uses Three.js with custom GLSL materials and indexed geometry. The fallback uses pre-rendered Blender parts and multi-angle animation sheets. The game logic and probabilities are the same in both modes.

## Proved rules

The game runs its rules from the folder `verified`. They are written in [Rattle](https://github.com/anthropics/rattle), proved against a specification, and compiled to the WebAssembly in `src/rules.js`. The JavaScript in `src/run.js` and `src/dealt.js` asks them for each move and shows the answer.

| What is proved | Where |
| --- | --- |
| Every dealt card is legal and as strong as its rarity asks | `loot/src/deal.rt` |
| The odds of a floor are a plain count of the ways to play it | `loot/proofs/Counts.antt` |
| No way to play beats the odds shown, and one way reaches them | `loot/proofs/Plans.antt` |
| Where a floor is too large to count, the true count lies between two ends, and a finer count never moves them apart | `loot/proofs/Spans.antt` |
| A count of any size reaches the page whole | `loot/proofs/Answers.antt` |
| A Legendary never lowers a payout and never takes a spin, nudge or reroll | `loot/proofs/Legends.antt` |
| Payouts, banks and all other numbers of a run stay in range | `loot/src` |
| A saved run comes back unchanged, and no question can break the rules | `loot/proofs/Words.antt` |
| For the older relics, no two skulls lie side by side and there is always a legal move | `specs/Safety.antt` |
| What a card says of an effect, read back, gives exactly that effect, its number and its colour | `tell/src` |
| A page passes only if its boxes stay in their frames, keep apart and are centred, and its colours can be read | `look/src` |
| The curve that slows the wheel starts at 0, ends at 1 and never falls, over the real numbers | `motion` |

* `node verified/wasm.mjs` rebuilds `src/rules.js` and the modules of the tests with `rustc` and its `wasm32-unknown-unknown` target. `npm test` fails if one is older than its sources.
* `node verified/prove.mjs bazel build` checks all proofs, builds the rules once more, puts the same questions, about 50,000, to the module and to a proved native program, and records what it checked. `npm test` fails if anything has changed since.
* `bazel build //loot:loot`, from `verified`, checks the proofs of one crate, and `//cli:bigwheel` builds the program that plays older voyages. Both expect a built Rattle checkout next to this repository.
* `npm test` also compares older runs with results in `verified/plays.json` that a native build of the first rules recorded. `node verified/compare.mjs PROGRAM 2000` plays 2,000 fresh voyages through that program.
* `antt check src`, from `verified/motion`, checks the curve with AnTT's Mathlib.
* `node meshes.mjs FOLDER` writes all 300 meshes as OBJ files for Bob, Blender or another inspector. Without a folder it only checks them.

The proofs cover the source of the rules, and five decisions down to the instructions of the module. The rest of the module, the makeup of a pack, the words on a card, drawing and sound are tested but not proved. [How far the proofs reach](docs/boundaries.md) goes through it step by step.

## Blender

Open the .blend files in art using Blender 4.3 or later. Cabinet.blend includes the embossed card backs, four rarity faces, counter, keys, panels and spin button. Midnight-Strip.blend contains the skyline, palm trees and chip stacks. The new scenes draw on art/Cabinet-Study.png and the original art/sky.webp. The browser uses rendered cabinet parts and animated card transforms, then draws the 3D city with a second shader pass for glowing windows, searchlights and moving reflections. A pre-rendered view of the same waterfront is included for browsers without WebGL 2.

Press Space in the 3D viewport to play the keyframes. The crown, wings and beveled letters in BigWheel-Logo.blend have a 96-frame show. The wheel has a 120-frame spin, the separate set of 36 unique relics has looping 48-frame animations, and the standalone prize globe has a 60-frame reveal. The browser adds particle effects, a suit emblem, labels, music and synchronized sound. The globe scene is a sample +150 award. In-game digits come from the same numeral library and adapt to the actual total.

## Source assets

The included editable Blender scenes and exported game assets are ready to use. For procedural regeneration, work from this directory. The generator scripts replace their generated outputs. Create directories named proof and tests next to the project folder for intermediate files.

* Run `blender -b -P deco.py` from the project directory to rebuild the cabinet and skyline. It runs strip.py automatically. Run `python deco_bake.py` and `python coast_bake.py` with ModernGL, NumPy, Mesa EGL and Pillow for the cabinet pieces and the fallback skyline.

* The 72 models that only dealt cards use are Bob scripts in models. Run `node models/pack.mjs`, then `node models/stills.mjs`, to rebuild them.
* Run print.mjs with Node normally and with --blank to generate the two wheel prints. The font comes from Fontsource Anton.
* Run Blender in background mode with model.py followed by bake.py for the cabinet and initial render plates. Run wheel_take.py on the wheel to add keyframes. Run globe.py in a fresh Blender instance to generate the number models and animated sphere. Run attach.py with the animated wheel open to add raised numbers, then rotor.py to render the new rotating layer. Use FFmpeg to convert the resulting PNG plates to WebP. The reference wheel is oriented with +Z toward the viewer.
* Run relics.py with Blender for the animated pieces. It loads vault.py for the bottom three rows of art/Relic-Reference.png. The top three rows use the original eighteen rigs with additional detailing. Run reel.py and bonus_bake.py with Python, ModernGL, NumPy, Mesa EGL and Pillow to generate the fallback sheets. Create a proof directory and a tests/turntable directory alongside the project before running these tools.
* The Python scripts in sound synthesize and master the audio assets. Run forge.py, score.py and globe.py in that order from the project directory with NumPy, SciPy and FFmpeg available.
* The run simulation uses seeded policies for repeatability. Browser spins use the device's random number generator.
* The reference art was generated for this project. The wheel, globe, numerals and animated relics were modeled separately. The font and Three.js license texts are included with the game.

* Run `blender -b -t 4 --python-exit-code 1 -P blacktide.py` to rebuild the nine animated treasures, editable Blacktide.blend scene and mesh buffers. Then run `python artifact_reel.py --blacktide` for the fallback sheets. Run `python sound/blacktide.py` for the shanty and broadside. The generated concept sheet is in art/Blacktide-Reference.png. The shared original title uses art/logo.bin and the same title shaders in both stages. Blacktide adds a separate ribbon under the mark. The live harbor in src/harbor.js has a perspective camera, grouped ship and island geometry, moving water and sky shaders, and a Kraken in the final port. The non-WebGL version uses two still renders of the same scene. Run `node harbor-bake.mjs` with Chromium available to regenerate them.
* The [harbour model credits and Blender rebuild instructions](art/Anchorage-CREDITS.md) cover the CC0 ship, port, tricorn and Kraken parts. Run `python sound/boarding.py` with NumPy, SciPy and FFmpeg to rebuild the twelve stereo cues from [CC0 sound sources](sound/CREDITS.txt).
* The captain is adapted from [Quaternius’s CC0 Skull](https://poly.pizza/m/ExZmhOIjka). See [asset provenance](art/Captain-CREDITS.txt). Run skullcraft.py and then corsair.py in Blender to rebuild Captain.blend and Corsair.blend. Run `python artifact_reel.py --captain` after the treasure sheets and `python logo_bake.py --corsair` to bake the small icons, wheel inlays and pirate badge.

* Run marque.py in Blender to rebuild the modeled title, then logo_bake.py in Python with ModernGL to generate the fallback animation.
* The choir uses a 1.94-second excerpt of Handel's Hallelujah Chorus performed by the Oratorio Chorus around 1916, available from [Project Gutenberg](https://www.gutenberg.org/ebooks/10277). The trimmed mono source is in sound/chorus.flac. Run `npm run audio:build` with FFmpeg to edit and verify all eight cabinet banks. See [the audio guide](sound/CABINET.md) for the recordings, mix, listening tests and reproducible gameplay comparisons.
* The separate Jackpot movie is a scripted spin with a simplified score panel. It pays 500 chips into a 200-chip balance. Run jackpot.mjs with Node and sound/playback.py with Python after synthesizing the audio, then combine the numbered frames in ../tests/jack at 30 fps with ../proof/prize.wav using FFmpeg. CountUp plays 25, 150, 500 and 3,200 chips in sequence.

* Run `python sound/chain.py` to rebuild the 50 stereo samples for relics, fusions, styles, suit matches and rising accents. The sequence tests run with `npm test`.
* RelicChain.mp4 shows a scripted three-relic spin and another spin during the count, with a simplified score panel. After generating the audio banks and Wheel-Mechanism.wav, run `node chain-reel.mjs`, then `python sound/reel.py`. Combine the numbered frames from ../tests/chain/%03d.jpg at 30 fps with ../proof/RelicChain.wav using FFmpeg.
* Run `python sound/crescendo.py` after rebuilding the music to generate the interaction cues, four non-percussive layers and a twelve-second comparison. Finish with `npm run audio:build` for the current interaction and card banks. The browser schedules each clip from src/deal.js and plays its tail through a separate gain envelope.

* Run `npm run audio:build` for the current Spin switch, plunger and skull samples.

See [Neon Artifacts](perf/README.md#neon-artifacts) for the hidden bonuses, fusion models, effect triggers, Blender exports and performance comparison.
