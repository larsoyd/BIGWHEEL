//! Builds what a recipe says: solids that use earlier ones, then the parts and joints of a model
use crate::csg::{boolean, union_all, Op};
use crate::math::{v3, Mat, V3};
use crate::mesh::*;
use crate::ops::{bevel, shell};
use crate::real::{rl, Real};
use crate::shade::{shade, weld};
use recipe::{fit, HEAD, JOINT, PART};

pub const FRAMES: usize = 48;
const CORNERS: usize = 60000;
/// How much of its picture a model fills
const FILL: f64 = 0.94;
pub const STEP: f64 = 14000.0;
const SLOPE: f64 = 32000.0;

/// Why a recipe was refused, as the first figure of the answer
pub const FINE: f64 = 0.0;
pub const GARBLED: f64 = 1.0;
pub const HOLLOW: f64 = 2.0;
pub const OPEN: f64 = 3.0;
pub const HUGE: f64 = 4.0;

#[derive(Default)]
pub struct Model {
    pub figures: Vec<f64>,
    pub bytes: Vec<i16>,
}

struct Refusal(f64, usize);

/// Reads on through numbers that the check has let through. A sign is kept in the lowest bit
struct Reader<'a> {
    words: &'a [u32],
    at: usize,
}

impl Reader<'_> {
    fn next(&mut self) -> u32 {
        self.at += 1;
        self.words[self.at - 1]
    }
    fn count(&mut self) -> usize {
        self.next() as usize
    }
    fn signed(&mut self) -> f64 {
        let n = self.next() as f64;
        if n % 2.0 == 0.0 { n / 2.0 } else { -(n + 1.0) / 2.0 }
    }
    fn share(&mut self) -> f64 {
        self.next() as f64 / 1000.0
    }
    fn long(&mut self) -> Real {
        rl(self.share())
    }
    fn place(&mut self) -> Real {
        rl(self.signed() / 1000.0)
    }
    fn point(&mut self) -> V3 {
        v3(self.place(), self.place(), self.place())
    }
    fn angle(&mut self) -> Real {
        rl(self.signed() * std::f64::consts::PI / 1800.0)
    }
    fn outline(&mut self, n: usize) -> Vec<(Real, Real)> {
        (0..n).map(|_| (self.place(), self.place())).collect()
    }
}

/// A wheel's edge: each tooth has a flank, a flat tip and a gap
fn teeth(n: usize, root: Real, tip: Real, share: f64) -> Vec<(Real, Real)> {
    let mut out = Vec::new();
    let pitch = 2.0 * std::f64::consts::PI / n as f64;
    for k in 0..n {
        for (at, r) in [(-0.5 * share, root), (-0.28 * share, tip), (0.28 * share, tip), (0.5 * share, root)] {
            let a = rl((k as f64 + at) * pitch);
            out.push((r * a.cos(), r * a.sin()));
        }
    }
    out
}

fn star(n: usize, inner: Real, outer: Real) -> Vec<(Real, Real)> {
    (0..2 * n)
        .map(|k| {
            let a = rl(std::f64::consts::PI * (0.5 + k as f64 / n as f64));
            let r = if k % 2 == 0 { outer } else { inner };
            (r * a.cos(), r * a.sin())
        })
        .collect()
}

fn softened(m: BoxMesh, width: Real) -> BoxMesh {
    if width <= rl(0.0) {
        return m;
    }
    let out = bevel(&m, "all", width, 1);
    if is_watertight(&out) && out.volume() > rl(0.0) { out } else { m }
}

/// The solids so far, and how many steps had to be left out to keep them closed
struct Bench {
    solids: Vec<BoxMesh>,
    mended: usize,
}

impl Bench {
    fn solid(&self, r: &mut Reader) -> &Mesh {
        &self.solids[r.count() - 1]
    }

    /// Joins or cuts two solids. One that would leave a hole gives way to the first of them
    fn combined(&mut self, r: &mut Reader, op: Op) -> BoxMesh {
        let (a, b) = (self.solid(r).dup(), self.solid(r).dup());
        let out = boolean(&a, &b, op);
        self.kept(a, Some(out))
    }

    fn kept(&mut self, before: BoxMesh, after: Option<BoxMesh>) -> BoxMesh {
        match after {
            Some(out) if is_watertight(&out) && out.volume() > rl(1e-9) => out,
            _ => {
                self.mended += 1;
                before
            }
        }
    }

    fn step(&mut self, r: &mut Reader) -> BoxMesh {
        let (op, n) = (r.next(), r.count());
        match op {
            // a box with its edges broken
            0 => {
                let (x, y, z, soft) = (r.long(), r.long(), r.long(), r.long());
                softened(make_box(x, y, z), soft)
            }
            // a profile turned round the z axis
            1 => {
                let (segs, phase) = (r.count(), r.angle());
                let profile = (0..(n - 2) / 2).map(|_| (r.long(), r.place())).collect();
                revolve(&profile, segs, phase)
            }
            // an outline pushed up from z0 to z1
            2 => {
                let (z0, z1, soft) = (r.place(), r.place(), r.long());
                softened(extrude2d(&r.outline((n - 3) / 2), z0, z1), soft)
            }
            3 => {
                let (x, y, z, segs) = (r.long(), r.long(), r.long(), r.count());
                make_sphere(rl(1.0), segs, (segs * 3 / 5).max(4)).transformed(&Mat::scale(v3(x, y, z)))
            }
            4 => make_torus(r.long(), r.long(), r.count(), r.count()),
            // a tube along points, which a curve can run through
            5 => {
                let (radius, last, segs, bends, closed) = (r.long(), r.long(), r.count(), r.count(), r.next() == 1);
                let path = (0..(n - 5) / 3).map(|_| r.point()).collect();
                let path = if bends > 1 { spline(&path, bends, closed) } else { path };
                sweep(&path, &circle(rl(1.0), segs), &vec![radius, last], rl(0.0), closed, false, V3::zero(), if closed { 0 } else { 1 })
            }
            6 => {
                let (n, root, tip, share, z0, z1, soft) = (r.count(), r.long(), r.long(), r.share(), r.place(), r.place(), r.long());
                softened(extrude2d(&teeth(n, root, tip, share), z0, z1), soft)
            }
            7 => {
                let (n, inner, outer, z0, z1, soft) = (r.count(), r.long(), r.long(), r.place(), r.place(), r.long());
                softened(extrude2d(&star(n, inner, outer), z0, z1), soft)
            }
            // a spring round the z axis
            8 => {
                let (radius, wire, height, turns, segs) = (r.long(), r.long(), r.long(), r.count(), r.count());
                let n = 14 * turns;
                let path = (0..=n)
                    .map(|k| {
                        let a = rl(k as f64 * std::f64::consts::PI / 7.0);
                        v3(radius * a.cos(), radius * a.sin(), height * (k as f64 / n as f64))
                    })
                    .collect::<Vec<_>>();
                tube(&path, wire, segs, false)
            }
            // rounded outlines at rising heights, each by its width, depth and corner
            9 => {
                // every ring has as many points at each corner, so that corner joins corner
                let ring = |r: &mut Reader| {
                    let (z, x, y) = (r.place(), r.long() * 0.5, r.long() * 0.5);
                    let c = (if x < y { x } else { y }) * r.share();
                    let mut line = Vec::new();
                    for (q, (sx, sy)) in [(1.0, 1.0), (-1.0, 1.0), (-1.0, -1.0), (1.0, -1.0)].into_iter().enumerate() {
                        for k in 0..=4 {
                            let a = rl((q as f64 + k as f64 / 4.0) * std::f64::consts::FRAC_PI_2);
                            line.push(v3(sx * (x - c) + a.cos() * c, sy * (y - c) + a.sin() * c, z));
                        }
                    }
                    line
                };
                skin(&(0..n / 4).map(|_| ring(r)).collect(), false)
            }
            10 => make_pipe(r.long(), r.long(), r.long(), r.count()),
            // letters and digits
            11 => {
                let (height, deep) = (r.long(), r.long());
                let text: String = (2..n).map(|_| FONT_CHARS.as_bytes()[r.count()] as char).collect();
                text3d(&text, height, deep, false)
            }
            12 => self.combined(r, Op::Subtract),
            13 => self.combined(r, Op::Union),
            14 => self.combined(r, Op::Intersect),
            // turned about x, then y, then z, and set down
            15 => {
                let m = self.solid(r);
                let (to, x, y, z) = (r.point(), r.angle(), r.angle(), r.angle());
                m.transformed(&Mat::translate(to).mul(&Mat::rot_z(z)).mul(&Mat::rot_y(y)).mul(&Mat::rot_x(x)))
            }
            16 => {
                let mut out = self.solid(r).transformed(&Mat::scale(r.point()));
                out.orient();
                out
            }
            // copies round the z axis
            17 => {
                let (m, n, from) = (self.solid(r), r.count(), r.angle());
                let turn = |k: usize| from + rl(2.0 * std::f64::consts::PI * k as f64 / n as f64);
                together((0..n).map(|k| m.transformed(&Mat::rot_z(turn(k)))).collect())
            }
            18 => {
                let (m, n, by) = (self.solid(r), r.count(), r.point());
                together((0..n).map(|k| m.transformed(&Mat::translate(by.mul(rl(k as f64))))).collect())
            }
            19 => {
                let (m, wall, open) = (self.solid(r).dup(), r.long(), r.next() == 1);
                let out = shell(&m, wall, open);
                self.kept(m, out)
            }
            20 => {
                let (m, edges, wide, segs) = (self.solid(r).dup(), r.count(), r.long(), r.count());
                let out = bevel(&m, ["all", "top", "vertical", "rims"][edges], wide, segs);
                self.kept(m, Some(out))
            }
            // several solids that are drawn as one
            _ => {
                let mut all = Mesh::new();
                for _ in 0..n {
                    all.append(self.solid(r));
                }
                all
            }
        }
    }
}

/// One solid out of several, or all of them side by side where that would leave a hole
fn together(parts: Vec<BoxMesh>) -> BoxMesh {
    let mut all = Mesh::new();
    for part in &parts {
        all.append(part);
    }
    let one = union_all(parts);
    if is_watertight(&one) && one.volume() > rl(0.0) { one } else { all }
}

struct Part {
    solid: usize,
    ink: u32,
    crease: u32,
    /// The joint that it hangs on, counted from one, or 0
    joint: usize,
}

/// What moves a part: a turn about an axis or a slide along it, from low to high
struct Joint {
    parent: usize,
    slides: bool,
    pivot: V3,
    axis: usize,
    low: Real,
    high: Real,
}

impl Joint {
    fn pose(&self, share: f64, unit: Real) -> Mat {
        let by = self.low + (self.high - self.low) * share;
        let p = self.pivot.mul(unit);
        if self.slides {
            let d = by * unit;
            return Mat::translate([v3(d, rl(0.0), rl(0.0)), v3(rl(0.0), d, rl(0.0)), v3(rl(0.0), rl(0.0), d)][self.axis]);
        }
        let turn = [Mat::rot_x, Mat::rot_y, Mat::rot_z][self.axis](by);
        Mat::translate(p).mul(&turn).mul(&Mat::translate(p.mul(rl(-1.0))))
    }
}

fn placed(joints: &[Joint], k: usize, share: f64, unit: Real) -> Mat {
    let mut m = Mat::ident();
    let mut at = k;
    while at > 0 {
        let j = &joints[at - 1];
        m = j.pose(share, unit).mul(&m);
        at = j.parent;
    }
    m
}

/// How a card holds its model, as the game turns it through a loop
struct View {
    tilt: Real,
    yaw: Real,
    roll: Real,
    sway: Real,
    lift: Real,
}

impl View {
    fn at(&self, frame: usize) -> Mat {
        let a = rl(2.0 * std::f64::consts::PI * frame as f64 / FRAMES as f64);
        let (s, c) = (a.sin(), a.cos());
        let one = rl(std::f64::consts::PI / 180.0);
        Mat::translate(v3(rl(0.0), self.lift * s, rl(0.0)))
            .mul(&Mat::rot_x(self.tilt + one * c * 4.0))
            .mul(&Mat::rot_y(self.yaw + self.sway * s))
            .mul(&Mat::rot_z(self.roll + one * c * 3.0))
    }
}

fn read(words: &[u32]) -> Result<(Bench, Vec<Part>, Vec<Joint>, View), Refusal> {
    if !fit(words) {
        return Err(Refusal(GARBLED, 0));
    }
    let mut r = Reader { words, at: 1 };
    let view = View { tilt: r.angle(), yaw: r.angle(), roll: r.angle(), sway: r.angle(), lift: r.long() };
    let (solids, parts, joints) = (r.count(), r.count(), r.count());
    assert!(r.at == HEAD);
    let mut bench = Bench { solids: Vec::new(), mended: 0 };
    for k in 0..solids {
        let m = bench.step(&mut r);
        if m.faces.is_empty() {
            return Err(Refusal(HOLLOW, k));
        }
        if m.verts.len() > CORNERS {
            return Err(Refusal(HUGE, k));
        }
        bench.solids.push(m);
    }
    assert!(words.len() - r.at == PART * parts + JOINT * joints);
    let parts = (0..parts).map(|_| Part { solid: r.count() - 1, ink: r.next(), crease: r.next(), joint: r.count() }).collect();
    let joints = (0..joints)
        .map(|_| {
            let (parent, slides, pivot, axis) = (r.count(), r.next() == 1, r.point(), r.count());
            let (low, high) = if slides { (r.place(), r.place()) } else { (r.angle(), r.angle()) };
            Joint { parent, slides, pivot, axis, low, high }
        })
        .collect();
    Ok((bench, parts, joints, view))
}

/// Builds a model and packs it as the game reads its meshes: seven numbers to a corner, then three corners to a face
pub fn build(words: &[u32]) -> Model {
    match made(words) {
        Ok(model) => model,
        Err(Refusal(why, at)) => Model { figures: vec![why, at as f64], bytes: Vec::new() },
    }
}

fn made(words: &[u32]) -> Result<Model, Refusal> {
    let (bench, parts, joints, view) = read(words)?;
    let mut meshes = Vec::new();
    let (mut low, mut high) = (v3(rl(1e9), rl(1e9), rl(1e9)), v3(rl(-1e9), rl(-1e9), rl(-1e9)));
    for part in &parts {
        let mut m = bench.solids[part.solid].dup();
        m.smooth = rl(part.crease as f64);
        if !is_watertight(&m) {
            return Err(Refusal(OPEN, part.solid));
        }
        let (a, b) = m.bbox();
        low = v3(crate::math::fmin(low.x, a.x), crate::math::fmin(low.y, a.y), crate::math::fmin(low.z, a.z));
        high = v3(crate::math::fmax(high.x, b.x), crate::math::fmax(high.y, b.y), crate::math::fmax(high.z, b.z));
        let sh = weld(&shade(&m), &mut Vec::new());
        if sh.pos.len() > CORNERS || sh.idx.is_empty() {
            return Err(Refusal(if sh.idx.is_empty() { HOLLOW } else { HUGE }, part.solid));
        }
        meshes.push((m, sh));
    }
    // the middle of the model goes to the origin, and its size follows from its widest pose
    let middle = low.add(high).mul(rl(0.5));
    let home = Mat::translate(middle.mul(rl(-1.0)));
    let mut far = rl(1e-6);
    for frame in (0..FRAMES).step_by(4) {
        let look = view.at(frame);
        let still = Mat::translate(v3(rl(0.0), view.lift * rl(2.0 * std::f64::consts::PI * frame as f64 / FRAMES as f64).sin(), rl(0.0)));
        for (part, (m, _)) in parts.iter().zip(&meshes) {
            for share in if part.joint == 0 { &[0.0][..] } else { &[0.0, 0.25, 0.5, 0.75, 1.0][..] } {
                let all = look.mul(&home).mul(&placed(&joints, part.joint, *share, rl(1.0)));
                for p in &m.verts {
                    let q = all.point(*p);
                    let q = q.sub(still.point(V3::zero()));
                    far = crate::math::fmax(far, crate::math::fmax(q.x.abs(), q.y.abs()));
                }
            }
        }
    }
    let unit = (rl(FILL) - view.lift.abs()) / far;
    let whole = Mat::scale(v3(unit, unit, unit)).mul(&home);
    let mut figures = vec![FINE, parts.len() as f64, joints.len() as f64, bench.mended as f64, unit.0];
    let mut bytes = Vec::new();
    for (part, (m, sh)) in parts.iter().zip(&meshes) {
        let short = |x: Real, by: f64| (x.0 * by).round().clamp(-32767.0, 32767.0) as i16;
        for (p, n) in sh.pos.iter().zip(&sh.nrm) {
            let p = whole.point(*p);
            for x in [p.x, p.y, p.z] {
                if !x.0.is_finite() || (x.0 * STEP).abs() > 32767.0 {
                    return Err(Refusal(HUGE, part.solid));
                }
                bytes.push(short(x, STEP));
            }
            bytes.extend([short(n.x, SLOPE), short(n.y, SLOPE), short(n.z, SLOPE), part.ink as i16]);
        }
        bytes.extend(sh.idx.iter().map(|&i| i as u16 as i16));
        let shells = shells(m) as f64;
        let unit3 = unit.0 * unit.0 * unit.0;
        figures.extend([sh.pos.len() as f64, sh.idx.len() as f64, part.joint as f64, part.ink as f64, shells, m.volume().0 * unit3, m.area().0 * unit.0 * unit.0]);
    }
    for j in &joints {
        let p = whole.point(j.pivot);
        let by = if j.slides { unit.0 } else { 1.0 };
        figures.extend([j.parent as f64, j.slides as u8 as f64, p.x.0, p.y.0, p.z.0, j.axis as f64, j.low.0 * by, j.high.0 * by]);
    }
    Ok(Model { figures, bytes })
}
