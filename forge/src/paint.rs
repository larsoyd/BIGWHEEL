//! Paints a built model without a graphics card, in the light of the game's own shader
use crate::mold::STEP;

/// Half the width that a picture shows, and how many samples each side of a point has
const HALF: f32 = 1.031;
const FINE: usize = 3;

type V = [f32; 3];

fn dot(a: V, b: V) -> f32 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

fn unit(a: V) -> V {
    let long = dot(a, a).sqrt().max(1e-9);
    [a[0] / long, a[1] / long, a[2] / long]
}

fn line(u: f32, at: f32, wide: f32) -> f32 {
    let d = (u - at) / wide;
    (-d * d).exp()
}

fn light(p: V, n: V, ink: V, time: f32) -> V {
    let mut n = unit(n);
    if n[2] < 0.0 {
        n = [-n[0], -n[1], -n[2]];
    }
    let e = unit([-0.14 * p[0], -0.14 * p[1], 1.0]);
    let face = dot(n, e);
    let r = [2.0 * face * n[0] - e[0], 2.0 * face * n[1] - e[1], 2.0 * face * n[2] - e[2]];
    let key = dot(n, unit([-0.42, 0.84, 0.59])).max(0.0);
    let fill = dot(n, unit([0.71, 0.34, 0.45])).max(0.0);
    let edge = (1.0 - face.clamp(0.0, 1.0)).powi(2);
    let k = 0.81 * r[1] - 0.31 * r[0] + 0.32 * p[0] + 0.16 * p[1] + 0.3 * (time * 1.7).sin();
    let shine = line(k, 0.55, 0.18) + 0.6 * line(k, 0.85, 0.042) + 0.57 * line(k, -0.4, 0.11);
    let gleam = dot(r, unit([-0.48, 0.61, 0.66])).max(0.0).powi(24);
    let glint = dot(r, unit([0.89, 0.22, 0.46])).max(0.0).powi(10);
    let white = 1.12 * gleam + 0.79 * glint + 0.56 * edge + 0.31 * shine.powi(4);
    let base = 0.39 + 0.57 * key + 0.18 * fill + 0.24 * shine + 0.092 * p[1];
    let (cool, warm, low) = ([0.045, 0.018, 0.104], [1.0, 0.98, 0.82], [0.48, 0.25, 0.7]);
    let under = (-n[1] * 0.35).max(0.0);
    let thin = line(k, 0.29, 0.014) * 0.17;
    let mut out = [0.0; 3];
    for c in 0..3 {
        out[c] = ink[c] * base + ink[c] * ink[c] * shine * 0.31 + cool[c] * fill + warm[c] * white + low[c] * under + ink[c] * thin;
    }
    // gold has a warmer and deeper tone than its ink
    if ink[1] > 0.49 && ink[0] > 0.87 && ink[2] < 0.28 {
        out[0] += 0.163;
        out[1] += 0.135 * key - 0.148 + 0.089 * (6.0 * k).sin() - 0.12 * line(k, -0.153, 0.11);
        out[2] = out[2] * 0.7 + 0.095 * shine;
    }
    out
}

/// Seven numbers to a corner, as they are packed for the game, with the pose and ink of their part
fn corner(bytes: &[i16], at: usize, pose: &[f32]) -> (V, V) {
    let c = &bytes[at..at + 7];
    let (p, n) = ([c[0], c[1], c[2]].map(|x| x as f32 / STEP as f32), [c[3], c[4], c[5]].map(|x| x as f32));
    let row = |k: usize, v: V| pose[k] * v[0] + pose[k + 4] * v[1] + pose[k + 8] * v[2];
    ([row(0, p) + pose[12], row(1, p) + pose[13], row(2, p) + pose[14]], [row(0, n), row(1, n), row(2, n)])
}

/// Paints parts of so many corners and indices. The desk holds the time, the inks and sixteen numbers of a pose for each part
pub fn paint(bytes: &[i16], parts: &[(usize, usize)], inks: &[f32], poses: &[f32], time: f32, side: usize) -> Vec<u8> {
    let wide = side * FINE;
    let mut depth = vec![f32::MIN; wide * wide];
    let mut tint = vec![[0.0f32; 3]; wide * wide];
    let mut from = 0;
    for (k, &(corners, indices)) in parts.iter().enumerate() {
        let pose = &poses[16 * k..16 * k + 16];
        let ink = bytes[from + 6] as usize * 3;
        let ink = [inks[ink], inks[ink + 1], inks[ink + 2]];
        let seen: Vec<(V, V)> = (0..corners).map(|i| corner(bytes, from + 7 * i, pose)).collect();
        let faces = &bytes[from + 7 * corners..from + 7 * corners + indices];
        from += 7 * corners + indices;
        for t in faces.chunks_exact(3) {
            let [a, b, c] = [t[0], t[1], t[2]].map(|i| &seen[i as u16 as usize]);
            let on = |p: V| [(p[0] / HALF + 1.0) * 0.5 * wide as f32, (1.0 - p[1] / HALF) * 0.5 * wide as f32];
            let (pa, pb, pc) = (on(a.0), on(b.0), on(c.0));
            let area = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pc[0] - pa[0]) * (pb[1] - pa[1]);
            if area.abs() < 1e-6 {
                continue;
            }
            let span = |k: usize| {
                let (low, high) = (pa[k].min(pb[k]).min(pc[k]), pa[k].max(pb[k]).max(pc[k]));
                (((low - 0.5).ceil().max(0.0)) as usize, ((high + 0.5).floor().clamp(0.0, wide as f32)) as usize)
            };
            let ((x0, x1), (y0, y1)) = (span(0), span(1));
            for y in y0..y1 {
                for x in x0..x1 {
                    let (px, py) = (x as f32 + 0.5, y as f32 + 0.5);
                    let v = ((px - pa[0]) * (pc[1] - pa[1]) - (pc[0] - pa[0]) * (py - pa[1])) / area;
                    let w = ((pb[0] - pa[0]) * (py - pa[1]) - (px - pa[0]) * (pb[1] - pa[1])) / area;
                    let u = 1.0 - v - w;
                    if u < 0.0 || v < 0.0 || w < 0.0 {
                        continue;
                    }
                    let mix = |a: V, b: V, c: V| [0, 1, 2].map(|k| u * a[k] + v * b[k] + w * c[k]);
                    let p = mix(a.0, b.0, c.0);
                    if p[2] > depth[y * wide + x] {
                        depth[y * wide + x] = p[2];
                        tint[y * wide + x] = light(p, mix(a.1, b.1, c.1), ink, time).map(|x| x.clamp(0.0, 1.0));
                    }
                }
            }
        }
    }
    let mut out = vec![0; side * side * 4];
    for (i, dot) in out.chunks_exact_mut(4).enumerate() {
        let (x, y) = (i % side * FINE, i / side * FINE);
        let (mut sum, mut hits) = ([0.0; 3], 0);
        for at in (0..FINE * FINE).map(|k| (y + k / FINE) * wide + x + k % FINE) {
            if depth[at] > f32::MIN {
                hits += 1;
                for c in 0..3 {
                    sum[c] += tint[at][c];
                }
            }
        }
        if hits > 0 {
            for c in 0..3 {
                dot[c] = (sum[c] / hits as f32 * 255.0).round() as u8;
            }
            dot[3] = (hits * 255 / (FINE * FINE)) as u8;
        }
    }
    out
}
