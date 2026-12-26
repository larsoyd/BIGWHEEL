# Evidence

One row for each goal. *Proved* names a checked statement about the rules. *Tied* says how the shipped code is bound to it. *Tested* is what was run. *Seen* is what was looked at. An empty cell means that there is no such evidence.

| Goal | Status | Proved | Tied | Tested | Seen | Open |
|---|---|---|---|---|---|---|
| G01 Optimal play over the voyage | open |  |  |  |  | all |
| G02 Strength from decisions | open |  |  |  |  | all |
| G03 Synergy with the inventory | open |  |  |  |  | all |
| G04 Search for broken builds | open |  |  |  |  | all |
| G05 Language for mechanics | open |  |  |  |  | all |
| G06 Packs with a case for each card | open |  |  |  |  | all |
| G07 Fair coach | open |  |  |  |  | all |
| G08 Strategic diversity | open |  |  |  |  | all |
| G09 Verification through the shipped build | open |  |  |  |  | all |
| G10 Research and replication | open |  |  |  |  | all |
| G11 Specialized plans | open |  |  |  |  | all |
| G12 Larger exact problems | open |  |  |  |  | all |
| G13 Search with a small checker | open |  |  |  |  | all |
| G14 Generated voyage in New Run | open |  |  |  |  | all |
| G15 Embedded modeling and rigs | open |  |  |  |  | all |
| G16 Truthful wheel | open |  |  |  |  | all |
| G17 Reversible histories | in review | `verified/past`, for any rules at all: going back to a move from the nearest kept position gives what playing all moves up to it gives, however a run went on going back restores the journal and the position it went on from, what is left is a journal like any other, a move that was not played can't be asked for. A branch draws again only what was drawn at the same place from as many sides, a result is never made up, and while a run goes on its branches don't depend on its seed | `past.mjs` asks the compiled crate which kept position to start from, what a branch may draw again and which seed it has, and plays every move through the game's own functions | `past-test`: 24 runs, dealt and old ones, with lost floors, looks ahead, wins and the sea. Back to each of 932 moves, the same moves in a branch give the same run, other moves draw alike at the same place, a branch of a live run is dealt other packs and is the same whatever the seed was. Saves, the system's chance and the net throw when touched, and no file of the page or the desktop version knows the tool. Caught: 26 of 27 faults planted in the tool, the last one changes nothing, 8 in the crate, 6 false theorems | nothing to see, the game has no control for it | A place is the floor, the try at it, the turn and which draw of which move. That is a choice, other couplings would be as fair. The analysis stream takes its words from SHA-256, whose even spread is assumed. The game keeps no journal, so only runs played in the tool can be taken back |
| G18 Metagame | open |  |  |  |  | all |
| G19 Competing implementations | open |  |  |  |  | all |
| G20 New strategic structures | open |  |  |  |  | all |
| G21 Honest randomness | in review | `verified/draws`: every result of a draw comes from equally many lists of words, every seed from equally many pairs, a wedge comes up by its parts, two landings by the product, each bonus by its faces. What play and views answer doesn't depend on the seed, over whole histories and for any rules | the page draws through the compiled crate, and every order that plays or views a run passes it without its seed | `chance-test`, `veil-test`. Caught: 14 faults planted in the page, 4 in the crate, 5 false theorems | nothing to see | That the system's random words are equally likely is assumed. How long a look ahead takes may depend on the coming pack |
| G22 Interruptible analysis | in review | `verified/desk`: over any list of events a ticket counts at most once, one that was dropped or never given out counts never, an event that isn't counted leaves the position as it was, no more tickets are open than there is room for, and answers may come in any order | every question to a worker and every pack or new run that the page waits for holds a ticket from the compiled crate, and its answer counts only through it | `request-test` (calling off at each waiting point, echoes, late answers, dead workers, a full queue), `foresight-test 0`. Caught: 21 faults planted in the page, 3 in the crate, 3 false theorems. All workers busy at the end of a floor: the next answer after 117 ms in the middle and 215 ms at most, before 448 and 540 | `perf/taps.mjs` in Chrome on a saved run: a card taken during a reroll, five taps on it, a reload, going home, taps on cards and wheel, workers that never answer. Four of its eight cases fail on 1.6.0 | A worker can't stop in the middle of a question, so it is ended and another one starts. The times are from threads of node, not from the browser. If no worker answers, the page draws the pack itself after 1.5 s and stands still for up to 0.4 s |
| G23 Crash recovery and saves | in review | `verified/vault`: from any disk, a write that is refused, done or torn leaves the old position or the new one, over any list of writes nothing older comes back, a page that says it is done has its position on the disk, a page that missed a write changes nothing, an original that can't be read stays until a copy was put aside, four writes are always enough. A text that was cut is refused whatever it says, and so is one with a changed character | the page asks the compiled crate whether a text is whole, which copy to go on from and what to write next | `store-test`: six ways to fail at each write between ten real positions, cut and changed at every character, records from before styles, classic, practice, dealt and a six-floor win, two pages, storage off or full, a run cut off at each write ends with the same chips. Caught: 25 faults planted in the page, 8 in the crate, 6 false theorems. `desktop/crash.mjs` kills the desktop version: before, all of the last 3 s was lost, now nothing in 18 of 18 | `perf/disk.mjs` in Chrome: six cases pass, the notice on the front page was looked at | localStorage has no lock across pages, so two pages that write within the same few milliseconds are only told apart afterwards. Nothing is promised for a power cut. Damage to several characters is found by a 48-bit stamp, which is very likely and not certain. If an older version writes the very text that the last save replaced, the newer one counts |
| G24 Receipt for every chip | open |  |  |  |  | all |
| G25 Portable replays | open |  |  |  |  | all |
| G26 Difficult choices | open |  |  |  |  | all |
| G27 Equivalent play | open |  |  |  |  | all |
| G28 Dealer boss | open |  |  |  |  | all |
| G29 Matched voyages | open |  |  |  |  | all |
| G30 Invisible director | open |  |  |  |  | all |
