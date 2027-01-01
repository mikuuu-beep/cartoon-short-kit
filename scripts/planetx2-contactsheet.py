#!/usr/bin/env python3
"""Hoja de contacto para los stills de Planet X2.

usage: python scripts/planetx2-contactsheet.py <stillsDir> [--cols=4] [--tile=320]
Genera <stillsDir>/<Block>_sheet.jpg por bloque y <stillsDir>/contact_sheet.jpg global.
"""
import glob
import os
import re
import sys
from PIL import Image, ImageDraw

if len(sys.argv) < 2:
    raise SystemExit("usage: python scripts/planetx2-contactsheet.py <stillsDir> [--cols=4] [--tile=320]")

d = sys.argv[1]
cols = 4
tile_w = 320
for a in sys.argv[2:]:
    if a.startswith("--cols="):
        cols = int(a.split("=")[1])
    elif a.startswith("--tile="):
        tile_w = int(a.split("=")[1])

BLOCKS = ["PlanetX2Block1", "PlanetX2Block2", "PlanetX2Block3"]
all_rows = []

for comp in BLOCKS:
    files = sorted(glob.glob(os.path.join(d, comp + "_*.jpg")))
    if not files:
        continue
    ims = [Image.open(f).convert("RGB") for f in files]
    w, h = ims[0].size
    th = int(h * tile_w / w)
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tile_w, rows * (th + 28)), (10, 14, 26))
    dr = ImageDraw.Draw(sheet)
    for i, (f, im) in enumerate(zip(files, ims)):
        fr = int(re.search(r"_(\d+)\.jpg$", f).group(1))
        x = (i % cols) * tile_w
        y = (i // cols) * (th + 28)
        sheet.paste(im.resize((tile_w, th)), (x, y))
        dr.text((x + 8, y + th + 6), f"{comp} f{fr} ({fr/30:.2f}s)", fill=(255, 255, 255))
    out = os.path.join(d, comp + "_sheet.jpg")
    sheet.save(out, quality=88)
    print(out, sheet.size)

# Hoja de contacto global: los 3 bloques apilados
block_sheets = [
    os.path.join(d, comp + "_sheet.jpg")
    for comp in BLOCKS
    if os.path.exists(os.path.join(d, comp + "_sheet.jpg"))
]
if block_sheets:
    gw = 1080
    resized = []
    for p in block_sheets:
        im = Image.open(p).convert("RGB")
        gh = int(im.height * gw / im.width)
        resized.append(im.resize((gw, gh), Image.LANCZOS))
    total_h = sum(i.height for i in resized) + 12 * (len(resized) - 1)
    sheet = Image.new("RGB", (gw, total_h), (8, 12, 22))
    y = 0
    for im in resized:
        sheet.paste(im, (0, y))
        y += im.height + 12
    out = os.path.join(d, "contact_sheet.jpg")
    sheet.save(out, quality=86)
    print(out, sheet.size)
