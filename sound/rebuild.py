"""Compatibility entry point for the offline recording edit."""
from pathlib import Path
import subprocess

if __name__ == '__main__':
    subprocess.run(['node', 'sound/edit.mjs'], cwd=Path(__file__).resolve().parents[1], check=True)
