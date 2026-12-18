"""Turn the original photos in 素材/<date>/ into web-sized WebP files.

Naming follows the user's material: image <n>.jpg pairs with <n>.txt.
The photo -> output mapping below is the single source of truth used by
site/data/trips.js.
"""
from pathlib import Path
import sys

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "素材"
OUT = ROOT / "site" / "assets" / "photos"

MAPPING = [
    ("2026.5.20/1.jpg", "tianjin/airport-01.webp"),
    ("2026.5.20/2.jpg", "tianjin/cauc-01.webp"),
    ("2026.11.8/1.jpg", "tianjin/west-station-01.webp"),
    ("2026.11.8/2.jpg", "tianjin/tianjin-ifc-01.webp"),
    ("2026.11.8/3.jpg", "tianjin/tianjin-eye-01.webp"),
    ("2026.8.22/1.jpg", "changsha/benluobo-01.webp"),
    ("2026.8.22/2.jpg", "changsha/benluobo-02.webp"),
    ("2026.8.23/1.jpg", "changsha/yunnan-01.webp"),
    ("2026.8.23/2-1.jpg", "changsha/juzizhou-01.webp"),
    ("2026.8.23/2-2.jpg", "changsha/juzizhou-02.webp"),
    ("2026.8.24/1.jpg", "changsha/world-window-01.webp"),
    ("2026.8.24/2.jpg", "changsha/world-window-02.webp"),
    ("2026.8.25/1.jpg", "chongqing/train-01.webp"),
    ("2026.8.25/2.jpg", "chongqing/riverside-01.webp"),
    ("2026.8.26/1.jpg", "chongqing/huguang-01.webp"),
    ("2026.8.26/2-1.jpg", "chongqing/chaotianmen-01.webp"),
    ("2026.8.26/2-2.jpg", "chongqing/chaotianmen-02.webp"),
    ("2026.8.26/3.jpg", "chongqing/hongyadong-01.webp"),
    ("2026.8.27/1-1.jpg", "chongqing/ume-01.webp"),
    ("2026.8.27/1-2.jpg", "chongqing/ume-02.webp"),
    ("2026.8.28/1.jpg", "chongqing/oceanarium-01.webp"),
    ("2026.8.28/2.jpg", "chongqing/oceanarium-02.webp"),
    ("2026.8.28/3.jpg", "chongqing/oceanarium-03.webp"),
    ("2026.8.28/4.jpg", "chongqing/oceanarium-04.webp"),
    ("2026.8.28/5-1.jpg", "chongqing/hotpot-01.webp"),
    ("2026.8.28/5-2.jpg", "chongqing/hotpot-02.webp"),
    ("2026.8.28/6.jpg", "chongqing/cat-cafe-01.webp"),
]

MAX_EDGE = 1600
TARGET_BYTES = 350 * 1024


def main():
    missing = [src for src, _ in MAPPING if not (SRC / src).exists()]
    if missing:
        print("缺少素材：", missing)
        sys.exit(1)

    if OUT.exists():
        for p in OUT.rglob("*.webp"):
            p.unlink()
    OUT.mkdir(parents=True, exist_ok=True)

    total_in = total_out = 0
    biggest = (0, "")
    for src_rel, out_rel in MAPPING:
        src = SRC / src_rel
        dest = OUT / out_rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(src) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode not in ("RGB", "L"):
                im = im.convert("RGB")
            if im.mode == "L":
                im = im.convert("RGB")
            w, h = im.size
            scale = min(1.0, MAX_EDGE / max(w, h))
            if scale < 1.0:
                im = im.resize((round(w * scale), round(h * scale)), Image.Resampling.LANCZOS)
            quality = 80
            while True:
                im.save(dest, "WEBP", quality=quality, method=6)
                if dest.stat().st_size <= TARGET_BYTES or quality <= 58:
                    break
                quality -= 4
            size = dest.stat().st_size
        total_in += src.stat().st_size
        total_out += size
        if size > biggest[0]:
            biggest = (size, out_rel)
        print(f"{out_rel:44s} {w}x{h} -> {im.size[0]}x{im.size[1]}  {size/1024:6.1f} KB  q{quality}")
    print(f"\n{len(MAPPING)} photos, {total_in/1024/1024:.1f} MB in -> {total_out/1024/1024:.2f} MB out; biggest: {biggest[1]} {biggest[0]/1024:.1f} KB")


if __name__ == "__main__":
    main()
