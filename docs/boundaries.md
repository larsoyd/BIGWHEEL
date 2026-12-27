# How far the proofs reach

A move of the game passes through each of these steps. *Proved* means a checked statement about every case. *Validated* means that this very result of a build was checked against the statement, for every case. *Tested* means that it held in the cases that were run. *Trusted* means that nothing here checks it. *Unknown* means that it could be wrong without anybody noticing.

`node verified/prove.mjs bazel build` takes every verdict below again and writes `verified/proved.json`: the sums of all sources and proofs, of the five modules and of the native program, what each module lets in and out, and what was asked. `npm test` refuses a tree that differs from that record.

## From the rules to the page

| Step | Status | What holds | What does not follow |
|---|---|---|---|
| The specifications say what the game should do | trusted | they are short and meant to be read | |
| The rules in Rattle do what the specifications say | proved | all contracts of the 15 crates, for machine words of 64 bits and of 32 bits as in a browser. The clock (`verified/flow`) only for 64 bits | a crate promises only what its contracts say |
| One interface, version 1 (`verified/gate`) | proved | fair numbers, seeds, tickets, saves and the version have exactly one right answer. A recipe is legal or missing. What plays or shows a run says whose seed it has | see the first gap below |
| Reference questions (`verified/gate/specs/Reference.antt`) | proved | whatever keeps the contract gives these answers. The page and the native program are asked the same ones | |
| A native program answers from its input (`verified/native`) | proved | whole questions get their answers in order, whatever the input is, and the program ends with 0, down to its x86-64 instructions | the machine model stands for the machine. The program may still run out of memory |
| Contracts are taken out of the source for `rustc` | tested | a second reader goes over all files by tokens and finds that only contracts and marks are gone. It refuses what the two languages could read in two ways | that Rattle and Rust mean the same by the rest |
| `rustc` makes a module of it | validated for five decisions | the instructions that place a word on a wedge, make a seed, tell which questions play and which show, and choose the newer save do what the specification says, for all numbers | the meaning of these 19 kinds of steps is written down in `verified/gate/specs/Machine.antt` and agrees with an engine in 2,572 trials |
| | tested for all other rules | the module and the native program give the same answers to about 63,000 questions: from 12 runs of the rulesets 1 to 4, from 400 made-up runs with every effect that the rules allow, once and many times over, from voyages over 55 floors with a valve, crates, contracts, dealers and routes, dealt and made up, and from damaged questions. So does a build that stops where a number would overflow. The clock of the page (`verified/flow`) is compared in the same way, over 24 tapes with 78,730 questions | an answer that was not asked for. Of 39 small faults put at random into the rules for `rustc`, the comparison found 35 |
| The module as a file | validated | nothing is taken in, nothing starts by itself, and only `memory`, `room`, `ask` and `said` come out, with these types. It is the module that was compared, by its sum | |
| The door between the page's numbers and words (`verified/loot/door`) | tested | whole numbers up to 2^53 pass unchanged, anything else becomes a word that every range refuses | |
| The page writes, asks and reads (`src/engine.js`) | tested | also when the memory grows in the middle of a question. One voice serves the page and the worker, and no other file reaches the rules | |
| The engine of the browser | trusted | the talks are played in Node | other engines were not asked |
| Cards, words, models, drawing and sound | tested | see the row of each goal in `evidence.md` | none of it is proved |

## Known gaps

- The comparison misses about one small fault in seven, mostly in tables of cards and words that a deal rarely draws from.
- Nothing is proved about the answers of `loot`, `tell` and `call` as a whole, nor about what `form` says of a silhouette. The functions below them have contracts for moves, payouts, ranges, odds and dealt cards. That each number of a question reaches the right one of them is tested by the comparison.
- That an answer about a run doesn't depend on its seed is proved in `verified/draws` for any rules that see only the question without it. The interface asks the rules in that way, but its contract doesn't say so. `veil-test.mjs` compares runs that differ only in their seed.
- The comparison plays the same source twice, once through Rattle and once through `rustc`. A rule that is wrong in the source is wrong in both.
- An answer above 2^53 loses its last digits on the page. Among all questions of the comparison this only happens for a ticket that is no number, and the page never sends that.
- A run of ruleset 3 is saved in the words of the release that dealt it, so that release can go on with it. This is tested and not proved: it read 24 of its own saves and 394 positions of 36 whole runs after this version had written them. It can't read a run of ruleset 4.
- Of a pack of a newer run it is proved that no card is past the cap, and that a named case is true of the nine numbers that the rules worked out for its cards. That these numbers are the chances they stand for is tested: `verified/packs.mjs` opens the same floors through the moves of the game and asks again. A card may be left without a case. The pack says so.
- No claim is made about time or memory. A table grows up to 128 MB, and a module without memory stops with an error.
- The five validated decisions were chosen because each has a function of its own. Loops, calls and memory are not in the checked part of the instructions.

## What everything rests on

The checker AnTT and its cache, Rattle's front end, its definitions and its model of x86-64 and Linux, the build tools, and SHA-256. Rattle's own page on its threat model lists known faults in the first three. The versions that were used are in `verified/proved.json`.
