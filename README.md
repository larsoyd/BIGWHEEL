# Big Wheel · Neon Royale

A six-floor, single-player wheel roguelike built with Three.js, Blender and Web Audio. Pick a suit, bend the odds with relics, and keep spinning after a clear to raise your run score and improve your next pack. The game uses play chips only. Your run, best score and settings save locally in your browser when storage is available.

## Start the game

Use Node.js 22 or later. Run `npm ci` and `npm run build` in the project directory. Open `output/index.html` in a current desktop browser. The built game runs offline. The Studio archive also includes a ready-to-play copy named `BigWheel.html`.

Press **Escape** and choose **Legendary pack** for a replayable three-card demo. The preview leaves your inventory, reroll and score untouched.

## Play

Select a suit with 1, 2 or 3, then use Space or click Spin. A matching suit starts at double. Aim for 500 chips in five spins. Use A or D after a spin to move to a higher-paying neighboring wedge, once per floor. The two buttons show how many chips the swap adds. A nudge keeps the original suit choice. Reaching the target secures the floor. Keep spinning to add to your run score, or click Pick relic or press F to finish early. All unused spins expire when you leave. The final floor uses the same controls and counts the win when you finish. One reroll is available in each six-floor run. Use the Relics panel to view the full collection. M toggles audio. Escape opens settings for music, effects and faster spins.

Press S before the first spin of a floor to select your playstyle. Overdrive builds up to three stacks of heat. Prism collects sets of three suits for 22% of the target, with gold as a wildcard. Burnout spends two spins at double value, then a lone spin at 1.25×. Mirror adds the opposite number and 100 chips when you switch picks and match. Select the score to see the last payout. Draft from 36 relics, including six pairs with extra bonuses. Runs already in progress keep their original targets.

## Relic drafts

Three face-down cards arrive together and turn over one at a time. A Legendary pauses the deal for its own buildup, gold rays, flying foil and crowd response. Press Space or Enter during a reveal to skip to the choice. A reroll deals another full pack.

Each slot rolls a grade, then a random unowned relic in that grade. The baseline weights are 51% Common, 29% Rare, 15% Epic and 5% Legendary. No relic appears twice in one draft. Rerolls exclude the previous three. At 150% of the target one random slot is guaranteed at least Rare. At 200% that minimum rises to Epic. A guaranteed slot uses the same relative weights among eligible grades. You keep the guarantee on a reroll. The gallery filters by grade. Press 1, 2 or 3 to pick the corresponding draft card.

## Sound and effects

The large counter follows your total for the run. The smaller counter tracks the current floor against its target. The music builds on the total at 400, 1,500, 3,600 and 7,200 chips. Reeds, brass, voices and the upper melody share the same 160 BPM clock as the 32-bar theme. All percussion stays in that theme. The four eight-bar layers fade in on the same sixteenth-note grid, including when a file finishes decoding late.

Click or press a control to start audio. Sound credits are in Settings and [sound/CREDITS.txt](sound/CREDITS.txt). The crowd mix includes recordings by qubodup and Gregor Quendel.

Press Escape and select Relic chain to try Bottoms Up, Opening Act and Crown Jewel. The 50-chip wedge gains 100, doubles to 300 and triples to 900. Each step lights its relic, plays its own sound and shows the running total. The 3,200 test previews the highest count tier. Previews temporarily animate the balance, then restore it without spending a spin or adding chips.

The final amount flies into your score. Press Space or click Spin as soon as the counter starts rising. The next wheel spin and the payout can run together. Spinning during a preview starts a real turn. Each real result is saved before the wheel moves. If the goal is secure and spins remain, Space keeps spinning. When you are out of spins, Space continues during the count. A nudge shows only the additional chips. At normal speed the score ramps through eight sound tiers from seven impacts for 25 chips to 38 at 2,500 and above.

With Hyper effects off, the transfer uses a short fade. Music, sound, choir, Hyper effects and Fast spins have independent controls. Reduced motion starts with Hyper effects off.

## Work on the game

Run `npm test` to check the wheel, relic combinations, payout timing, saved runs, score thresholds, all 256 pack order and speed combinations, and exported mesh indices. Run `node balance.mjs` to compare seeded playstyles. Run `npm run build` for the self-contained output/index.html. For separate assets use `node build.mjs dist --site`. All runtime assets are present under art. Source code is in src. The WebGL path uses Three.js with custom GLSL materials and indexed geometry. The fallback uses pre-rendered Blender parts and multi-angle animation sheets. The game logic and probabilities are the same in both modes.

## Blender

Open the six .blend files in art using Blender 4.3 or later. Cabinet.blend includes the embossed card backs, four rarity faces, counter, keys, panels and spin button. Midnight-Strip.blend contains the skyline, palm trees and chip stacks. The new scenes draw on art/Cabinet-Study.png and the original art/sky.webp. The browser uses rendered cabinet parts and animated card transforms, then draws the 3D city with a second shader pass for glowing windows, searchlights and moving reflections. A pre-rendered view of the same waterfront is included for browsers without WebGL 2.

Press Space in the 3D viewport to play the keyframes. The crown, wings and beveled letters in BigWheel-Logo.blend have a 96-frame show. The wheel has a 120-frame spin, the separate set of 36 unique relics has looping 48-frame animations, and the standalone prize globe has a 60-frame reveal. The browser adds particle effects, a suit emblem, labels, music and synchronized sound. The globe scene is a sample +150 award. In-game digits come from the same numeral library and adapt to the actual total.

## Source assets

The included editable Blender scenes and exported game assets are ready to use. For procedural regeneration, work from this directory. The generator scripts replace their generated outputs. Create directories named proof and tests next to the project folder for intermediate files.

* Run `blender -b -P deco.py` from the project directory to rebuild the cabinet and skyline. It runs strip.py automatically. Run `python deco_bake.py` and `python coast_bake.py` with ModernGL, NumPy, Mesa EGL and Pillow for the cabinet pieces and the fallback skyline.

* Run print.mjs with Node normally and with --blank to generate the two wheel prints. The font comes from Fontsource Anton.
* Run Blender in background mode with model.py followed by bake.py for the cabinet and initial render plates. Run wheel_take.py on the wheel to add keyframes. Run globe.py in a fresh Blender instance to generate the number models and animated sphere. Run attach.py with the animated wheel open to add raised numbers, then rotor.py to render the new rotating layer. Use FFmpeg to convert the resulting PNG plates to WebP. The reference wheel is oriented with +Z toward the viewer.
* Run relics.py with Blender for the animated pieces. It loads vault.py for the bottom three rows of art/Relic-Reference.png. The top three rows use the original eighteen rigs with additional detailing. Run reel.py and bonus_bake.py with Python, ModernGL, NumPy, Mesa EGL and Pillow to generate the fallback sheets. Create a proof directory and a tests/turntable directory alongside the project before running these tools.
* The Python scripts in sound synthesize and master the audio assets. Run forge.py, score.py and globe.py in that order from the project directory with NumPy, SciPy and FFmpeg available.
* The run simulation uses seeded policies for repeatability. Browser spins use the device's random number generator.
* The reference art was generated for this project. The wheel, globe, numerals and animated relics were modeled separately. The font and Three.js license texts are included with the game.

* Run marque.py in Blender to rebuild the modeled title, then logo_bake.py in Python with ModernGL to generate the fallback animation.
* The choir uses a 1.94-second excerpt of Handel's Hallelujah Chorus performed by the Oratorio Chorus around 1916, available from [Project Gutenberg](https://www.gutenberg.org/ebooks/10277). The trimmed mono source is in sound/chorus.flac. Run sound/remix.py to rebuild the scratch, choir and horns. Run sound/counter.py for the impact bank.
* The separate Jackpot movie is a scripted spin with a simplified score panel. It pays 500 chips into a 200-chip balance. Run jackpot.mjs with Node and sound/playback.py with Python after synthesizing the audio, then combine the numbered frames in ../tests/jack at 30 fps with ../proof/prize.wav using FFmpeg. CountUp plays 25, 150, 500 and 3,200 chips in sequence.

* Run `python sound/chain.py` to rebuild the 50 stereo samples for relics, fusions, styles, suit matches and rising accents. The sequence tests run with `npm test`.
* RelicChain.mp4 shows a scripted three-relic spin and another spin during the count, with a simplified score panel. After generating the audio banks and Wheel-Mechanism.wav, run `node chain-reel.mjs`, then `python sound/reel.py`. Combine the numbered frames from ../tests/chain/%03d.jpg at 30 fps with ../proof/RelicChain.wav using FFmpeg.
* Run `python sound/crescendo.py` after rebuilding the music to generate the interaction cues, four non-percussive layers and a twelve-second comparison. Run `python sound/foil.py` to regenerate the pack samples, Legendary flourish and crowd clips. The browser schedules each clip from src/deal.js and plays its tail through a separate gain envelope.
