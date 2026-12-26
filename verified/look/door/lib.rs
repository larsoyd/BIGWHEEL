// Copies edges, boxes and colours between a page and the rules, and nothing else
use look::{aslant, crowd, glow, ragged, reads, stray, Place};
use std::cell::RefCell;

thread_local!(static WORDS: RefCell<Vec<u32>> = RefCell::new(Vec::new()));

fn place(w: &[u32]) -> Place {
    Place { left: w[0], top: w[1], right: w[2], bottom: w[3] }
}

fn pairs(words: &[u32]) -> Vec<(Place, Place)> {
    words.chunks_exact(8).map(|w| (place(w), place(&w[4..]))).collect()
}

fn told(found: Option<usize>) -> i32 {
    found.map_or(-1, |i| i as i32)
}

#[no_mangle]
pub extern "C" fn room(count: usize) -> *mut u32 {
    WORDS.with(|words| {
        let words = &mut *words.borrow_mut();
        words.clear();
        words.resize(count, 0);
        words.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn outside() -> i32 {
    WORDS.with(|words| told(stray(&pairs(&words.borrow()))))
}

#[no_mangle]
pub extern "C" fn uncentred(across: u32, down: u32) -> i32 {
    WORDS.with(|words| told(aslant(&pairs(&words.borrow()), across, down)))
}

#[no_mangle]
pub extern "C" fn uneven(slack: u32) -> i32 {
    WORDS.with(|words| told(ragged(&words.borrow(), slack)))
}

// two places in one number, the first one in the upper half
#[no_mangle]
pub extern "C" fn touching(gap: u32) -> i32 {
    WORDS.with(|words| {
        let boxes: Vec<Place> = words.borrow().chunks_exact(4).map(place).collect();
        crowd(&boxes, gap).map_or(-1, |(i, j)| (i << 16 | j) as i32)
    })
}

#[no_mangle]
pub extern "C" fn legible(ink: u32, ground: u32, tenths: u32) -> bool {
    let light = |c: u32| glow((c >> 16) as u8, (c >> 8) as u8, c as u8);
    tenths <= 210 && reads(light(ink), light(ground), tenths as u64)
}
