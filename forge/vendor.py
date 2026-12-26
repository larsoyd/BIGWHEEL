"""Takes the geometry of Bob from a copy of its pinned revision: whole files and single items, without their comments."""
import hashlib
import io
import re
import sys
import tokenize
from pathlib import Path

REVISION = "3cf0390702a8fcc2bcec4c53d822e604b845525a"
WHOLE = {f"{name}.rt": f"src/{name}.rt" for name in "at conv real num text math mesh csg ops inset flat blend".split()}
WHOLE |= {"kernel.rt": "kernel/src/lib.rt", "elementary.rs": "tools/native/elementary.rs", "lanes.rs": "tools/metal/lanes.rs"}
WHOLE |= {"compat.py": "tools/metal/compat.py", "LICENSE": "LICENSE"}
ITEMS = {
    "noise.rt": ("src/render.rt", ["pub fn value_noise", "fn smooth_t", "fn spread", "fn mix", "const SPREAD"]),
    "near.rt": ("src/lang.rt", ["pub fn point_tri_dist"]),
    "shade.rt": ("src/export.rt", ["pub struct Shaded", "impl Shaded", "const LEVEL", "type Bent", "fn bends", "pub fn shade", "fn canon", "fn snap_nrm",
                                   "fn mix", "fn same", "pub fn weld"]),
    "macros.rt": ("src/main.rt", [f"macro_rules! {name}" for name in "cat words put free w t m".split()]),
}
TOKEN = re.compile(r'"(?:\\.|[^"\\])*"|\'(?:\\[^\n]+?|[^\\\n])\'|//[^\n]*|/\*.*?\*/', re.S)


def bare(text: str) -> str:
    """The code without comments, and without the lines that held nothing else."""
    marked = TOKEN.sub(lambda m: "\0" if m[0].startswith(("//", "/*")) else m[0], text)
    lines = [line for line in marked.split("\n") if not re.fullmatch(r"[\s\0]*\0[\s\0]*", line)]
    return re.sub(r"\n{3,}", "\n\n", "\n".join(re.sub(r"\s*\0", "", line) for line in lines)).strip("\n") + "\n"


def bare_python(text: str) -> str:
    lines = text.split("\n")
    for token in reversed(list(tokenize.generate_tokens(io.StringIO(text).readline))):
        if token.type == tokenize.COMMENT:
            row, column = token.start
            before = lines[row - 1][:column].rstrip()
            lines[row - 1 : row] = [before] if before else []
    return "\n".join(lines)


def item(text: str, start: str) -> str:
    """One item with the attributes above it, to the brace or semicolon that ends it."""
    found = [m.start() for m in re.finditer(rf"^(?:#\[.*\]\n)*{re.escape(start)}\b", text, re.M)]
    if len(found) != 1:
        raise SystemExit(f"{start}: found {len(found)} times")
    depth, end, quiet = 0, found[0], TOKEN.sub(lambda m: " " * len(m[0]), text)
    while True:
        depth += (quiet[end] in "{[(") - (quiet[end] in "}])")
        end += 1
        if not depth and (quiet[end - 1] == ";" or quiet[end - 1] == "}"):
            return text[found[0] : end]


def main(source: Path, out: Path) -> None:
    sums = []

    def read(name: str) -> str:
        data = (source / name).read_bytes()
        sums.append(f"{hashlib.sha256(data).hexdigest()}  {name}")
        return data.decode()

    out.mkdir(parents=True, exist_ok=True)
    for name, origin in WHOLE.items():
        text = read(origin)
        (out / name).write_text(text if name == "LICENSE" else bare_python(text) if name.endswith(".py") else bare(text))
    for name, (origin, items) in ITEMS.items():
        text = bare(read(origin))
        (out / name).write_text("\n\n".join(item(text, start) for start in items) + "\n")
    (out / "ORIGIN").write_text(f"Bob 1.3.1, github.com/Bndrwe/bob at {REVISION}\nMIT License, see LICENSE. Comments and unused parts are left out.\n\n" + "\n".join(sums) + "\n")


main(Path(sys.argv[1]), Path(sys.argv[2]))
