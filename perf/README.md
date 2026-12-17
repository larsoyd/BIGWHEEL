# BIGWHEEL performance lab

## Run the game on the target display

Use Node.js 22.12 or later and Chromium on the desktop under test. Close a running copy of BIGWHEEL. Make the 3440×1440, 180 Hz panel primary, leave both 60 Hz panels connected and keep the game foregrounded. Leave normal compositor, power, browser and display settings in place for both versions. Run from the repository root.

```console
npm ci
npm run desktop:setup
npm run perf
```

Set `CHROMIUM` to an executable path if the binary is not named `chromium`. The output directory defaults to `perf-results/<timestamp>`. The runner builds the minified production game, starts Chromium against loopback, then launches Electron with the game's own main process, sandbox, asset protocol and window preferences. Each gets an isolated temporary profile. The injected probe, chosen wedge indices and inspector connection exist only in the temporary benchmark. They never enter a distributed build or use your save.

The native path requests fullscreen and uses the desktop's real scale. Verify the **reported** viewport, DPR, active renderer, context sizes, acceleration flags and compositor cadence. A window request alone proves none of these. Look at the renderer of the actual high-performance wheel context, the other four contexts and the browser GPU process. Mixed devices, integrated graphics, a lost context, a baked wheel and software paths are flagged or unverified. Electron also reports display bounds, frequencies and scale factors. A display server may omit a frequency.

An RTX 4070 device match and a 180 Hz scheduler interval are separate checks. Even both together do not guarantee smooth presentation. Compare presentation timestamps and missed frames with the 5.556 ms refresh budget. A software run cannot establish native performance.

## What runs

One first-play cycle on a fresh process and profile, then ten new runs in the same process, per engine. The cold measurement includes the first payout and the first reveals. Startup and initial page load are outside the timed region. The game uses its real clocks, animation loop, Web Audio and production shader paths. No screenshot readbacks, artificial frame waits or pixel captures occur in the timed loop.

1. Start a new run with Hyper, music, sound and choir on, normal spin speed, then idle for at least 1.1 seconds.
2. Spin the 100-chip wedge, then the gold 500. The floor target is 500. The run passes through clear and surplus.
3. Issue the next 100-chip spin on the first enabled frame, checking the payout overlay, the accepted input and the resulting bank of 700. Verify actual concurrent rendering with `rollingPayout`. Slow machines may unlock between frames or miss the visible overlap.
4. Trigger the real Settings previews for the 3,200-chip Supernova and three-relic 900-chip chain. They restore the original score. Previews exercise the payout paths without modifying run state.

The probe seeds visual randomness, supplies two bytes for each benchmark spin and dispatches the same button handlers as the UI. Input latency here measures handler time and time to the next game callback. It excludes physical input, display scanout and system audio latency.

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
