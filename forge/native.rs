// Reads one recipe to a line and writes what the modeler makes of it, to compare with the module of the game
use std::io::{read_to_string, stdin};

fn main() {
    for line in read_to_string(stdin()).unwrap().lines() {
        let words: Vec<u32> = line.split_whitespace().map(|n| n.parse().unwrap()).collect();
        let model = forge::mold::build(&words);
        let figures: Vec<String> = model.figures.iter().map(|n| format!("{:016x}", n.to_bits())).collect();
        let bytes: Vec<String> = model.bytes.iter().map(|n| n.to_string()).collect();
        println!("{}|{}", figures.join(" "), bytes.join(" "));
    }
}
