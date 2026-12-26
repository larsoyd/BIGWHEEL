# Experiments

Each entry names its question, sample, measure and limit before the first result. Results are added below the plan and never change it. A result that misses its limit stays in the log.

Seeds of a sample are `first + i`. Development looks at seeds below 1,000,000. Held-out seeds start at 1,000,000 and are opened once for each accepted version of the generator.

## X01 · Is a new build as fast as the old one?

- **Sample**: three blocks of each build, alternated, with ten warm cycles in each block. One browser at a time on the 3440 x 1440, 180 Hz screen. The old build runs three blocks against itself first.
- **Measure**: for each scene (idle, ordinary, jackpot, overlap, supernova, chain) the middle over cycles of the 50th, 95th and 99th percentile of the frame interval, the share of late frames, and the 50th and 95th percentile of the work in the frame callback. A cycle is one sample, its frames are not independent.
- **Limit**: twice the spread of the old build against itself, but at least 0.05, 0.15 and 0.5 ms for the three intervals, 0.3 points for late frames, 0.03 and 0.08 ms for the work. At most 0.15, 0.5 and 1.5 ms, 1 point, 0.1 and 0.25 ms. A spread above the upper figure decides nothing and the run is repeated.
- **Command**: `node perf/gate.mjs --engine=chromium --base=A1,A2,A3 --new=B1,B2,B3`

## X02 · Are relics new, or old ones with other numbers?

- **Sample**: 10,000 independent run seeds with all cards that the run can offer, held out. All attempts count, also refused and repaired ones.
- **Measure and limit**
  - Two cards of one run with the same normalized name: 0.
  - Names that occur in more than one run in 1,000: at most 1 in 100 of all names.
  - The largest share that one noun, one body shape or one colour scheme takes among cards with the same first effect: at most 0.35. A fixed link gives 1.
  - Mutual information between first effect and name noun, first effect and body, and name noun and body, corrected for the sample size, as a share of the smaller entropy: at most 0.35 each. Meaning may lean, it may not decide.
  - Classes of equal mechanics after names and looks are removed: at least 1,000 in the sample, and no class above 1 in 100 of all cards.
- **Control**: a build with the old fixed link between effect, name and model has to fail each of the three shares.

## X03 · Are the models sound and different?

- **Sample**: 1,000 held-out cards that are really built, 200 of them moved through all joints at 48 steps.
- **Measure and limit**
  - Refused recipes that reach a player: 0. Recipes that fell back to the plain coin: at most 1 in 1,000.
  - Models with a step left out to keep a solid closed: at most 1 in 50.
  - Open edges, corners outside the picture, normals that point inwards: 0.
  - A part that touches nothing else: 0.
  - Pairs of different cards whose outlines, brought to one size and place, overlap by more than 0.97: at most 1 in 100 pairs with the same body, 1 in 1,000 of all.
  - Time to build in a worker: middle at most 60 ms and 99th percentile at most 250 ms on the measured machine.
- **By eye**: 100 held-out models beside drawn ones at card and inventory size. The weakest ten are described and corrected, then a fresh sample is taken.
