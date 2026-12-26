// Copies numbers between the page and the rules, and nothing else
use loot::{answer, table, Table};
use std::cell::RefCell;

// the question that asks for a line of a card and not for the rules
const TELL: u64 = 40;
// and the one for the recipe of its model
const SHAPE: u64 = 41;
// and the one for its name
const CALL: u64 = 42;
// and the one for what the model shows
const SEEN: u64 = 43;
// those for fair numbers and for the seed of a run
const DRAW: u64 = 50;
const SEED: u64 = 51;
// who still waits for an answer
const WAIT: u64 = 52;
// whether a save is whole, and what to write next
const SAVE: u64 = 53;

struct Desk {
    words: Vec<f64>,
    table: Table,
}

// a table grows as it fills, up to 128 MB
thread_local!(static DESK: RefCell<Desk> = RefCell::new(Desk { words: Vec::new(), table: table(16 << 20) }));

// anything but a whole number turns into one that every range refuses
fn whole(n: f64) -> u64 {
    if n >= 0.0 && n <= 9007199254740991.0 && n.trunc() == n { n as u64 } else { u64::MAX }
}

#[no_mangle]
pub extern "C" fn room(count: usize) -> *mut f64 {
    DESK.with(|desk| {
        let words = &mut desk.borrow_mut().words;
        words.clear();
        words.resize(count, 0.0);
        words.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn ask() -> usize {
    DESK.with(|desk| {
        let desk = &mut *desk.borrow_mut();
        let words: Vec<u64> = desk.words.iter().map(|&n| whole(n)).collect();
        desk.words = match words.first() {
            Some(&TELL) => tell::answer(&words[1..]).iter().map(|&n| n as f64).collect(),
            Some(&SHAPE) => form::answer(&words[1..]).iter().map(|&n| n as f64).collect(),
            Some(&CALL) => call::answer(&words[1..]).iter().map(|&n| n as f64).collect(),
            Some(&SEEN) => form::seen(&words[1..]).iter().map(|&n| n as f64).collect(),
            Some(&DRAW) => draws::answer(&words[1..]).iter().map(|&n| n as f64).collect(),
            Some(&SEED) => draws::sown(&words[1..]).iter().map(|&n| n as f64).collect(),
            Some(&WAIT) => desk::answer(&words[1..]).iter().map(|&n| n as f64).collect(),
            Some(&SAVE) => vault::answer(&words[1..]).iter().map(|&n| n as f64).collect(),
            _ => draws::seal(&words, answer(&mut desk.table, &draws::hide(&words))).iter().map(|&n| n as f64).collect(),
        };
        desk.words.len()
    })
}

#[no_mangle]
pub extern "C" fn said() -> *const f64 {
    DESK.with(|desk| desk.borrow().words.as_ptr())
}
