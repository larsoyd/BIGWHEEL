"""Run from the project root. Every bank starts with the same seeded forge state."""
import subprocess
import sys
from pathlib import Path

if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    for bank in ('impact', 'counter', 'press', 'milestones', 'remix', 'mechanism', 'landing'):
        subprocess.run([sys.executable, 'sound/'+bank+'.py'], cwd=root, check=True)
