# Builds contact-sheet.png: the seven slides side by side at phone-thumbnail size, to judge the swipe as a whole.
# Why: a carousel is read as a sequence; one image shows pacing, repetition and colour balance at a glance.
import sys
from pathlib import Path
from PIL import Image

here = Path(__file__).resolve().parent
slides = sorted((here / "slides").glob("[0-9][0-9].png"))
if not slides:
    sys.exit("no slides found; run render.js first")
# 4 columns x 2 rows at 1/3 scale keeps text legible in the sheet while fitting one screen.
cols, gap, scale = 4, 24, 3
tw, th = 1080 // scale, 1350 // scale
rows = -(-len(slides) // cols)
sheet = Image.new("RGB", (cols * tw + (cols + 1) * gap, rows * th + (rows + 1) * gap), (40, 40, 52))
for i, p in enumerate(slides):
    im = Image.open(p).convert("RGB").resize((tw, th), Image.LANCZOS)
    sheet.paste(im, (gap + (i % cols) * (tw + gap), gap + (i // cols) * (th + gap)))
sheet.save(here / "contact-sheet.png")
print("wrote", here / "contact-sheet.png")
