"""Writes Bob's geometry as Rust into a work folder, by Bob's own translator and four changes for 32 bits."""
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here / "bob"))
import compat

MODULES = "at conv real num text math mesh csg ops inset flat blend kernel".split()
OPEN = "#![allow(unused_parens, unused_imports, unused_assignments, unused_comparisons, dead_code)]\n"


def swap(name: str, text: str, old: str, new: str) -> str:
    if text.count(old) != 1:
        raise SystemExit(f"{name}: expected {old!r} once, found it {text.count(old)} times")
    return text.replace(old, new)


def main(out: Path) -> None:
    (out / "render").mkdir(parents=True, exist_ok=True)
    for name in MODULES:
        text = compat.convert(name, (here / f"bob/{name}.rt").read_text())
        if name == "conv":
            # a usize has 32 bits here, so its upper half has to be looked for in a wider number
            text = swap(name, text, "(self >> 32)", "(self as u64 >> 32)")
            text = swap(name, text, "if self > 0x7fff_ffff_ffff_ffff", "if self as u64 > 0x7fff_ffff_ffff_ffff")
        (out / f"{name}.rs").write_text(text)
    # nobody reads its messages here, so they stay empty and their texts stay out of the module
    macros = swap("macros", (here / "bob/macros.rt").read_text(), "crate::text::message($text)", "0")
    (out / "macros.rs").write_text(macros)
    shade = compat.convert("shade", (here / "bob/shade.rt").read_text())
    (out / "shade.rs").write_text(OPEN + "use crate::at::{At, AtMut};\nuse crate::conv::*;\nuse crate::math::*;\nuse crate::mesh::*;\nuse crate::real::*;\n" + shade.replace(OPEN, ""))
    (out / "noise.rs").write_text(OPEN + "use crate::conv::*;\nuse crate::math::*;\nuse crate::real::*;\n" + (here / "bob/noise.rt").read_text())
    (out / "near.rs").write_text(OPEN + "use crate::math::*;\nuse crate::real::*;\n" + (here / "bob/near.rt").read_text())
    (out / "elementary.rs").write_text((here / "bob/elementary.rs").read_text())
    (out / "render/lanes.rs").write_text((here / "bob/lanes.rs").read_text())
    for own in (here / "src").glob("*.rs"):
        (out / own.name).write_text(own.read_text())


main(Path(sys.argv[1]))
