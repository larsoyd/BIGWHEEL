# BIGWHEEL performance lab

## Run the game on the target display

Use Node.js 22.12 or later and Chromium on the desktop under test. Close a running copy of BIGWHEEL. Make the 3440×1440, 180 Hz panel primary, leave both 60 Hz panels connected and keep the game foregrounded. Leave normal compositor, power, browser and display settings in place for both versions. Run from the repository root.

```console
npm ci
npm run desktop:setup
npm run perf
```

Set `CHROMIUM` to an executable path if the binary is not named `chromium`. The output directory defaults to `perf-results/<timestamp>`. The runner builds the minified production game, starts Chromium against loopback, then launches Electron with the game's own main process, sandbox, asset protocol and window preferences. Each gets an isolated temporary profile that holds only the shader programs of the last run. The injected probe, chosen wedge indices and inspector connection exist only in the temporary benchmark. They never enter a distributed build or use your save.

The native path requests fullscreen and uses the desktop's real scale. Verify the **reported** viewport, DPR, active renderer, context sizes, acceleration flags and compositor cadence. A window request alone proves none of these. Look at the renderer of the actual high-performance wheel context, the other four contexts and the browser GPU process. Mixed devices, integrated graphics, a lost context, a baked wheel and software paths are flagged or unverified. Electron also reports display bounds, frequencies and scale factors. A display server may omit a frequency.

An RTX 4070 device match and a 180 Hz scheduler interval are separate checks. Even both together do not guarantee smooth presentation. Compare presentation timestamps and missed frames with the 5.556 ms refresh budget. A software run cannot establish native performance.

## Shader programs

A browser keeps the shader programs that it has finished, and so does the graphics driver. A player has them after the first evening. An empty profile has none, makes each one when it is first drawn, and stalls for up to 100 ms where a player's browser takes 20 to 40.

The tools therefore keep them between runs, in `bw-programs` in the system's temporary folder or in the folder named by `PROGRAMS`. Each run says what it had and what it added:

```text
[launch] engine=chromium programs=none made_kb=6261 note="run it again before judging frame times"
[launch] engine=chromium programs=kept made_kb=0
```

Time the run that says `kept` with few new ones. A new version of the game, the browser or the driver needs one run first. `COLD=1` starts without any, like the first start after an installation. The comparison refuses a first start beside a later one.

## What runs

One first-play cycle in a fresh process, then ten new runs in the same process, per engine. The cold measurement includes the first payout and the first reveals. Startup and initial page load are outside the timed region. The game uses its real clocks, animation loop, Web Audio and production shader paths. No screenshot readbacks, artificial frame waits or pixel captures occur in the timed loop.

1. Start a new run with Hyper, music, sound and choir on, normal spin speed, then idle for at least 1.1 seconds. The run always deals the same playstyles, and the one that is picked leaves these spins alone.
2. Spin the 100-chip wedge, then the gold 500. The floor target is 500. The run passes through clear and surplus.
3. Issue the next 100-chip spin on the first enabled frame, checking the payout overlay, the accepted input and the resulting bank of 700. Verify actual concurrent rendering with `rollingPayout`. Slow machines may unlock between frames or miss the visible overlap.
4. Trigger the real Settings previews for the 3,200-chip Supernova and three-relic 900-chip chain. They restore the original score. Previews exercise the payout paths without modifying run state.

The probe seeds visual randomness, decides where each benchmark spin stops and dispatches the same button handlers as the UI. Input latency here measures handler time and time to the next game callback. It excludes physical input, display scanout and system audio latency.

## Compare an existing revision

Use a fresh destination for each build and results folder. The following commands compare the v1.2.0 source to the current checkout using the same installed runtime and analysis code.

```console
git worktree add --detach ../bigwheel-base 3bce3d77f5493a03bf1ce208732b2d0069bc855c
npm ci --prefix ../bigwheel-base
(cd ../bigwheel-base && node build.mjs ../bigwheel-before --site)
node build.mjs ../bigwheel-after --site
npm run perf -- --build=../bigwheel-before --out=perf-results/before
npm run perf -- --build=../bigwheel-after --out=perf-results/after
node perf/compare.mjs perf-results/before perf-results/after
npm run perf:visual -- ../bigwheel-before ../bigwheel-after perf-results/visual
npm run perf:parity -- perf-results/layers-before "" ../bigwheel-base/src
npm run perf:parity -- perf-results/layers-after perf-results/layers-before
```

Inspect the PNGs, `differences.json` and both `state.json` files. Visual tests use fixed clocks and selected frames, never performance timing. They compare score, camera, wheel, glow, awards and scheduled non-looping sound starts. They report whole-frame RGB errors, signed luma changes, and differences outside the logo and its shadow region. Small colour rounding differences are possible when the compositor blends live layers. The CPU layer test separately compares exact pixel hashes, alpha, particle populations, curves, cue plans and game states. It uses fixed assets and fonts from this checkout.

## Controls and output

| Option | Meaning |
| --- | --- |
| `--engine=chromium` or `--engine=electron` | Select one runtime. By default run both sequentially. |
| `--warm=15` | Change warm count. Fewer than ten are for diagnostics. |
| `--trace=sample` | Trace cold and first warm. Use `all` for every cycle or `none` for no traces. |
| `--timers` | Attempt WebGL elapsed queries on every run. By default only traced native cycles use them. |
| `--software` | Explicit headless SwiftShader diagnostic. Add as the last flag to the visual command for a headless comparison too. |
| `--size=3440x1440` | Requested window size. The native fullscreen display and DPR decide the actual size. The software comparison uses DPR 1. |

Read `*-summary.json` first. The runner also preserves system information, bundle hash, per-cycle callback records, inputs, audio events, score and counters. `comparison.json` is written into the second folder by the compare command. It checks render path, context dimensions, AA, viewport, DPR and cadence before comparing. Keep OS, drivers and browser versions fixed. Reverse test order on a second pass to check heat and cache effects.

* **Intervals** use positive animation timestamps and nearest-rank percentiles. The first timestamp and gaps across the two Settings menus have no continuous predecessor. Those menu spans are listed separately. Phase labels describe the arriving frame. Badges and overlapping effects are subsets, so totals across them can double count. Use sample and occurrence counts. `untracedWarm` excludes tracing overhead.
* **Presentation** includes scheduler intervals, presentation gaps and raw DroppedFrame event counts from traces. Estimated misses round each observed game interval to refresh slots. The 180 Hz estimate is hypothetical when the measured cadence differs. Trace markers and estimates have different coverage and may differ.
* **CPU and graphics** include wall time in the game callback, which can include driver waits, renderer thread CPU counters, raster and compositor work, GC, WebGL submissions and readbacks. Trace durations can overlap. Do not add them. Open the gzip traces in a Chromium trace viewer and filter user timing marks by `bw:`. Lost trace data is flagged.
* **GPU** uses nonblocking disjoint timer queries when exposed. Elapsed windows begin at a Three.js clear and end at a transfer, next pass or callback boundary. They can include submission gaps. Disjoint samples are discarded. A bounded queue avoids waiting for the GPU. Empty samples indicate unavailable timing. GPU process wall time is not a GPU execution timer.
* **Sound and memory** include buffer starts, scheduling lead, five music loops, AudioHandlers, DOM nodes, heap and process snapshots. Zero lead includes deliberately immediate cues. Never infer audible dropouts from it alone. Linux RSS and high-water marks come from readable process status files after a cycle. Shared pages can be counted in more than one process. These are not VRAM figures.

## Things that show for the first time

```console
node build.mjs perf-results/site --site
node perf/shows.mjs perf-results/site
```

Eighteen scenes each run in a browser of their own. The check fails if a shader is linked, a picture requested, a model still blank or a figure still worked out when it shows. It counts and does not time, so the scenes share the machine. Add `--alone` on a small graphics card, which gets only one ready in time. Name scenes behind the folder to run only those. Set `CHROMIUM` to test another browser.

| Scenes | What they open |
| --- | --- |
| `hurry` | Play before the lobby is ready, which must not lock a button |
| `cards` `picker` | the three playstyles of a new run, once and three times in a row |
| `floor` `wheel` | a floor with relics, and a wheel that relics have changed |
| `hand` `reveals` | a pack with its synergy window, then three rerolls in a row |
| `build` `sheets` | a run with eleven relics, and every page of the dialog three times in a row |
| `sail` `lives` | the crossing, and a floor that is played again |
| `pack` `pair` `gold` `loss` `windfall` `gallery` `sea` | runs from older saves |

## Texts that overlap, sit off centre or fade

```console
node perf/look.mjs perf-results/site size=1920x1080 shots=perf-results
node perf/look.mjs perf-results/site size=3440x1440 hands=1-12
```

Opens the pack, inventory, gallery and dialog pages and measures the ink of every text, plate and picture. The proved rules in `verified/look` then say what leaves its frame, comes too close, is off centre, uneven or hard to read. `hands` plays random runs, where the long texts are. `only` names scenes and `shots` keeps pictures of pages with a fault. `look-test.mjs` breaks each rule once without a browser. The check says nothing about taste.

## Movements that break, jump or hang on the frame rate

```console
node perf/flow/lab.mjs perf-results/site perf-results/flow only=take,twice hz=240,60,24,any,dropped,hidden
node perf/flow/landing.mjs perf-results/site perf-results/landing
node perf/flow/landing.mjs perf-results/site perf-results/clicks clicks
node perf/flow/faults.mjs perf-results/faults
```

These turn the clock of the page by hand, so none of them measures speed. The lab plays the scenes of `perf/flow/scenes.mjs`, follows every part from frame to frame and writes the traces and a sheet of pictures. It fails when a part flashes, vanishes, jumps, stalls, loses its speed, returns to its origin or changes its layer, unless the scene names that cut. The first rate in `hz` is judged by itself. The others have to show the same way at the same times, and may be late by one frame of their own.

| Rate | Frames |
| --- | --- |
| a number | that many a second |
| `any` | 4 to 63 ms each, never the same |
| `dropped` | 180 a second, and one in three comes one to six frames late |
| `hidden` | 60 a second, and the page is hidden for five seconds after every 17th |

The landing check reads the wedge under the pointer from pictures of the wheel and compares it with the saved run, while tabs are hidden, frames freeze, the window changes its size and keys are pressed. `flat` does it without WebGL. `clicks` takes a picture whenever a pin is heard. `faults.mjs` plants the faults of `perf/flow/planted.mjs` into copies of the source, one at a time, and fails when one is not named or the untouched copy is not clean.

## Neon Artifacts

During a run, **Relics → Artifacts** opens the nine-piece collection. Select a piece to see its animation and activation condition. Hidden rewards use Nudge, Spin and Reroll. Supernova, Black Hole, Aurora, Arc Flash, Showtime and Skeleton Crew are medals for the pairs of cards that help each other the most. In runs from older saves they still belong to six fixed pairs of relics. In the collection grid, the game draws compact animation sheets. Individual pieces and reward toasts use the shared 3D icon renderer when available. Reduced motion holds a still pose.

With **Settings → Hyper effects** on, spin to see a trail keyed to the selected style and an accent on landing. A gold wedge starts 14 brass chips, sparks and a localized pulse. A payout of 2,500 or more gathers sparks at the hub, then launches a single 18-chip cascade. Only **Settings → Debug → 3,200 test** uses the Supernova payout title. Try **Preview jackpot** and **Relic chain** for the other cues. The original score and audio clock drives the transitions. The effects stop on reset, visibility changes or Hyper shutdown. They never write the save.

The wheel has one WebGL renderer. A shared Quarks sprite batch and ribbon batch sit outside the rotor. One instanced draw follows a bounded Matter world at 60 steps per second. A ShaderPass copies a 35.6% wide square from the resolved wheel surface and composites back into that patch. The remainder of the UI stays outside the effect. The first two Hyper draws prepare the shaders. The wheel element's data-enhancement attribute reports ready, partial or disabled status. A context loss uses the original baked wheel.

### Comparison on the target PC

Use the same desktop and displays for all four blocks. From the extracted source bundle's BIGWHEEL folder, run one command with Node.js 22.12 or newer, npm and Chromium in PATH.

```console
node perf/target.mjs
```

This creates a temporary results directory and prints its path. It uses the hashed original files in the adjacent reference folder, performs two clean installs, then runs both engines in original, new, new, original order. Each block gets a new profile, one cold cycle, ten warm cycles and two sample traces per engine. Finish by reviewing the immediate gold test, screenshots and measured display data. If the reference folder is absent, give the command a path to a separate clean checkout of c73c5620f8568125006b65c60031f2eedf961543. BW_BUILD_ONLY=1 stops after both web builds. BW_SOFTWARE=1 selects a separate software diagnostic.

For additional diagnostics use the individual commands below from a checkout with npm ci and npm run desktop:setup completed. Replace BASE and SITE with the two built site directories. Append --software to browser checks only when diagnosing without a native display.

```console
npm test
node effects-bench.mjs
node perf/first.mjs BASE SITE perf-results/immediate
node perf/celebration.mjs SITE perf-results/replay
node perf/saves.mjs BASE SITE perf-results/saves
node perf/variants.mjs perf-results/variants
node perf/inspect.mjs perf-results/variants perf-results/inspection
node perf/visual.mjs BASE perf-results/variants/original perf-results/bypass
```

The first-spin test goes straight from Start to the gold wedge. The save fixtures use real storage in an isolated profile, including a forced texture copy error. The variants are disposable compiled sites for attribution. They expose private instrumentation and must never be shipped. Inspect compares an untouched direct draw, zero-strength pass, individual effects and the combination. It also runs 100 cleanup cycles and checks the same 360 callbacks at 180 Hz on both sides of the stress run. These submission times include possible driver stalls.

The CPU parity check counts confetti using the actual rectangle and token dimensions so the lamp glints cannot change that count. It retains the original 172 and 344 assertions and standalone Skia ring fixture. The live cabinet uses a radial gradient and four rectangles in place of a path stroke during its flash. Review the live changes separately in perf:visual.

### Art sources

The two reference sheets in art/ guided the new meshes. Open art/NeonArtifacts.blend for the keyframed scene. To regenerate the committed export from code use Blender 4.3 with the repository root as working directory. The second command needs Python with NumPy, Pillow, ModernGL and a working EGL context. It also writes 48 preview frames into the supplied directory. Both steps overwrite the corresponding artwork.

```console
blender -b -t 4 --python-exit-code 1 -P artifacts.py
python3 artifact_reel.py perf-results/art-frames
```

## Wheel and Supernova CPU checks

Use two source trees with the same dependency versions. The commands below run from the updated checkout and use v1.5.4 for comparison. Install its dependencies in the second checkout before running the particle test.

```console
git worktree add --detach ../bigwheel-154 v1.5.4
npm ci --prefix ../bigwheel-154
node perf/dials.mjs perf-results/before-dials.json "" ../bigwheel-154/src
node perf/dials.mjs perf-results/after-dials.json perf-results/before-dials.json
node perf/sparks.mjs perf-results/before-sparks.json "" ../bigwheel-154/src
node perf/sparks.mjs perf-results/after-sparks.json perf-results/before-sparks.json
```

The wheel test measures number and inlay construction in milliseconds. It hashes every vertex attribute and the visible triangles for five skull arrangements on each dial, including restoration of hidden sectors. The particle test hashes the two Quarks batches at 60, 120 and 180 Hz with all four styles, overflow and collisions. It times the CPU cost of a gather, Supernova and reset in microseconds per sequence. Each comparison fails on a data mismatch. Hashing runs outside the timed samples.

These checks measure specific CPU costs. Use the live game test above to investigate frame times, GPU load or input latency.
