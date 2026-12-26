//! Builds the models of dealt cards from recipes, with the geometry of Bob
#[macro_use]
mod macros;
#[allow(dead_code)]
mod at;
#[allow(dead_code)]
mod blend;
#[allow(dead_code)]
mod conv;
#[allow(dead_code)]
mod csg;
#[allow(dead_code)]
mod elementary;
#[allow(dead_code)]
mod flat;
#[allow(dead_code)]
mod inset;
#[allow(dead_code)]
mod kernel;
#[allow(dead_code)]
mod math;
#[allow(dead_code)]
mod mesh;
#[allow(dead_code)]
mod num;
#[allow(dead_code)]
mod ops;
#[allow(dead_code)]
mod real;
#[allow(dead_code)]
mod shade;
#[allow(dead_code)]
mod text;
mod stand;
pub mod mold;
mod paint;
pub(crate) use stand::{cli, lang, packed, render, rig, uv};

use std::cell::RefCell;

#[derive(Default)]
struct Bench {
    words: Vec<u32>,
    figures: Vec<f64>,
    bytes: Vec<i16>,
    pose: Vec<f32>,
    picture: Vec<u8>,
}
thread_local!(static BENCH: RefCell<Bench> = RefCell::default());

#[no_mangle]
pub extern "C" fn room(count: usize) -> *mut u32 {
    BENCH.with(|b| {
        let words = &mut b.borrow_mut().words;
        words.clear();
        words.resize(count, 0);
        words.as_mut_ptr()
    })
}

/// Builds the recipe that was put in the room. Gives how many figures tell of it
#[no_mangle]
pub extern "C" fn build() -> usize {
    BENCH.with(|b| {
        let b = &mut *b.borrow_mut();
        let model = mold::build(&b.words);
        b.figures = model.figures;
        b.bytes = model.bytes;
        b.figures.len()
    })
}

#[no_mangle]
pub extern "C" fn figures() -> *const f64 {
    BENCH.with(|b| b.borrow().figures.as_ptr())
}

#[no_mangle]
pub extern "C" fn bytes() -> *const i16 {
    BENCH.with(|b| b.borrow().bytes.as_ptr())
}

#[no_mangle]
pub extern "C" fn size() -> usize {
    BENCH.with(|b| b.borrow().bytes.len())
}

#[no_mangle]
pub extern "C" fn desk(count: usize) -> *mut f32 {
    BENCH.with(|b| {
        let pose = &mut b.borrow_mut().pose;
        pose.clear();
        pose.resize(count, 0.0);
        pose.as_mut_ptr()
    })
}

/// Paints the model that was built last. The desk holds the time, how many inks, the inks, and a pose for each part
#[no_mangle]
pub extern "C" fn paint(side: usize) -> *const u8 {
    BENCH.with(|b| {
        let b = &mut *b.borrow_mut();
        let count = |k: usize| b.figures[k] as usize;
        let parts: Vec<_> = if count(0) > 0 { Vec::new() } else { (0..count(1)).map(|k| (count(5 + 7 * k), count(6 + 7 * k))).collect() };
        let inks = 3 * b.pose[1] as usize;
        b.picture = paint::paint(&b.bytes, &parts, &b.pose[2..2 + inks], &b.pose[2 + inks..], b.pose[0], side);
        b.picture.as_ptr()
    })
}
