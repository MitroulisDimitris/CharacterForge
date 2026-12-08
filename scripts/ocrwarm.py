"""Fills the second-reading cache (scripts/out/ocr2) for page ranges, so rulebook.py doesn't wait for it:  python ocrwarm.py DMG 99 134"""
import sys
sys.path.insert(0, ".")
from textcheck import second_reading
book, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
for p in range(a, b + 1):
    second_reading(book, p)
    print(book, p, flush=True)
