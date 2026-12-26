// Copies questions and answers between the page and the proved timelines, and nothing else
use flow::{answer, Deeds};
use std::cell::RefCell;

struct Desk {
    asked: Vec<f64>,
    said: Vec<f64>,
    deeds: Deeds,
}

thread_local!(static DESK: RefCell<Desk> = RefCell::new(Desk { asked: Vec::new(), said: Vec::new(), deeds: Deeds { last: 0, held: vec![0; 256] } }));

#[no_mangle]
pub extern "C" fn room(count: usize) -> *mut f64 {
    DESK.with(|desk| {
        let desk = &mut *desk.borrow_mut();
        desk.asked.clear();
        desk.asked.resize(count, 0.0);
        desk.asked.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn ask() -> usize {
    DESK.with(|desk| {
        let desk = &mut *desk.borrow_mut();
        let whole = desk.asked.iter().all(|&w| w >= 0.0 && w <= 9007199254740991.0 && w == w.trunc());
        let words: Vec<u64> = desk.asked.iter().map(|&w| w as u64).collect();
        desk.said = if whole { answer(&mut desk.deeds, &words) } else { Vec::new() }.into_iter().map(|w| w as f64).collect();
        desk.said.len()
    })
}

#[no_mangle]
pub extern "C" fn said() -> *const f64 {
    DESK.with(|desk| desk.borrow().said.as_ptr())
}
