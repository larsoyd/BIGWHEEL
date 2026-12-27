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

## X05 · Does each card of a pack have a case?

- **First version**, written before any measurement: four aims (the next floor on its steady way, its bold way, the mark for a Rare card, the floor three further on), a lead of 0.5 points, and no pack of three or four without a case for each card.
- **What development seeds said** (264 packs of runs 4001 to 4504, the old packs, no held-out seed opened). With these four aims a set of three such cards is there among the first 12 candidates in 82 of 100 packs. Builds that are far too strong or too weak for the next floor put all cards at the same end. So the aims now follow the build, and two of them ask what happens after a poor or a good start. The lead stays as it was.
- **Aims of this version**, the same nine for every pack and fixed before the rule was written. Each is an exact chance with the card in the build, worked out from what is known when the floor before begins.
  1. The next floor, with the dealer if one waits there.
  2. The same after two poor landings. A poor landing is the one that pays least of all that hit no skull, and it is played out by the rules.
  3. The same after one good landing, the one that pays most.
  4. The mark of the build on the next floor: 1.25, 1.5, 2 or 3 times its target, the last of these that the build without a new card reaches every second time, and at least 1.25. A build that reaches the target itself less often than that gets a quarter, a half or three quarters of it, by the same rule.
  5. The mark after two poor landings.
  6. The mark after one good landing.
  7. The floor two after the next one, or the last.
  8. The last floor.
  9. The next floor on its bold way. Where a dealer waits, the next floor with one spin fewer.
- **A case**: a card has one if it is the best of its pack for one of these aims, by at least the lead. Two cards can't be the best for the same aim, so each has its own. The aim is the witness, and the pack says which it is.
- **Lead**: 0.5 points. A smaller one is called a tie.
- **Rule**: candidates come up in the order of the seed, at most 12 of them, and from the whole deck once the relics of a floor run out. Each gets the aims that are quickly worked out, and the first set with a case for each card is the pack. If there is none, the aims that take long follow one after another for all candidates. If there is still none, the pack is the set in which most cards have a case, and the others are marked as having none. Never a card past the cap on strength.
- **Effort**: a pack stops looking after a fixed amount of work and makes do with what it knows. Work is counted in landings and banks and never in time, so a slow machine deals the same pack.
- **Sample**: development seeds first. Then 1,000 held-out runs from seed 20001 on, rerolls included. One half takes random cards, the other the card that is best for the next floor. A run goes on by the exact chance that best play clears its floor. All packs count. 100 more runs are carried past every floor, whatever their chance. They are reported beside it, without a limit.
- **Limits**: cards without a case in at most 3 of 100 packs of three, 0 cards marked with a case that they don't have, 0 cards past the cap, 0 pairs of cards in a run with the same gains. Packs of four only come up with one kind of relic. How many of them have a case for each card is reported, without a limit.
- **What changed before a held-out seed was opened**: the mark below the target, the order of the aims, the effort and the sample. Runs that were carried past floors they had no chance on ended up with builds for which every aim is 0 or 100%, so no card could have a case (15 of 204 packs). Such a run ends in a real game. The lead, the limits and the times stayed as they were. On 60 development runs that go on by their chance, 6 of 281 packs had a card without a case and none a wrong one.
- **Time**: the middle of all packs in a worker at most 400 ms, 99th percentile at most 2.5 s, since a floor takes far longer to play.
