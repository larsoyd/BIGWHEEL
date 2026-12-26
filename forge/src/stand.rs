//! Stands in for the parts of Bob that a model never uses: its messages, its command line and its skins
#[path = "noise.rs"]
pub mod render;
#[path = "near.rs"]
mod near;

pub mod lang {
    pub use super::near::point_tri_dist;
    pub fn unpacked(_: usize) -> &'static str {
        ""
    }
}

pub mod packed {
    pub const MESSAGES: &str = "";
}

pub mod cli {
    pub fn wide_f32(bits: u32) -> f64 {
        let x = f32::from_bits(bits);
        if x.is_nan() { 0.0 } else { x as f64 }
    }
}

pub mod rig {
    use std::sync::Arc;
    #[derive(Debug)]
    pub struct Rest;
    #[derive(Debug)]
    pub struct Bind {
        pub key: u64,
        pub rest: Arc<Vec<Rest>>,
        pub rig: (),
        pub mark: u64,
    }
}

pub mod uv {
    use super::rig::Bind;
    use crate::math::V3;
    use crate::mesh::Mesh;
    use std::sync::Arc;

    // no recipe can ask for a skin, so one that has it is a fault here
    impl Mesh {
        fn bare(&self) {
            assert!(self.mat.uv().is_empty() && self.mat.bind().is_none());
        }
        pub fn hold(&mut self) {
            self.bare()
        }
        pub fn drape(&mut self, bind: Option<Arc<Bind>>) {
            self.bare();
            assert!(bind.is_none());
        }
        pub fn uv_with(&mut self, other: &Mesh) {
            self.bare();
            other.bare()
        }
        pub fn uvs(&self) -> Vec<V3> {
            self.bare();
            Vec::new()
        }
    }
}
