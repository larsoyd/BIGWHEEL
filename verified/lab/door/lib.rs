// Copies numbers between a tool and the rules, and nothing else
use loot::{answer, card, laid, price, table, Card, Cursor, Table};
use std::cell::RefCell;

const PRICE: u64 = 50;
const KNOW: u64 = 51;
const PACK: u64 = 52;

struct Desk {
    words: Vec<f64>,
    table: Table,
    known: Vec<Option<Card>>,
}

thread_local!(static DESK: RefCell<Desk> = RefCell::new(Desk { words: Vec::new(), table: table(16 << 20), known: Vec::new() }));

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
        let said = match words.first() {
            Some(&PRICE) => price(&words[1..]),
            // all relics of a seed, kept for the packs that follow
            Some(&KNOW) => {
                let base = [words[2], words[3]];
                desk.known = (0..72).map(|k| card(&mut desk.table, words[1], k, &base, 0, &mut [0; 6])).collect();
                vec![1]
            }
            Some(&PACK) => laid(&mut desk.table, &words, &mut Cursor { at: 1, sound: true }, &desk.known),
            _ => answer(&mut desk.table, &words),
        };
        desk.words = said.iter().map(|&n| n as f64).collect();
        desk.words.len()
    })
}

#[no_mangle]
pub extern "C" fn said() -> *const f64 {
    DESK.with(|desk| desk.borrow().words.as_ptr())
}
