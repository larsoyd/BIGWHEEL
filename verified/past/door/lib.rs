// Copies numbers between the tool and the rules of a rewind, and nothing else
use past::answer;
use std::cell::RefCell;

thread_local!(static WORDS: RefCell<Vec<f64>> = RefCell::new(Vec::new()));

// anything but a whole number turns into one that no place and no count has
fn whole(n: f64) -> u64 {
    if n >= 0.0 && n <= 9007199254740991.0 && n.trunc() == n { n as u64 } else { u64::MAX }
}

#[no_mangle]
pub extern "C" fn room(count: usize) -> *mut f64 {
    WORDS.with(|words| {
        let words = &mut *words.borrow_mut();
        words.clear();
        words.resize(count, 0.0);
        words.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn ask() -> usize {
    WORDS.with(|words| {
        let words = &mut *words.borrow_mut();
        let said: Vec<u64> = words.iter().map(|&n| whole(n)).collect();
        *words = answer(&said).iter().map(|&n| n as f64).collect();
        words.len()
    })
}

#[no_mangle]
pub extern "C" fn said() -> *const f64 {
    WORDS.with(|words| words.borrow().as_ptr())
}
