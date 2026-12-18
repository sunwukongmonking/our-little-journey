from pathlib import Path
from PIL import Image, ImageOps, ImageDraw, ImageFont

ROOT = Path(r"D:\临时工作\贺卡")
SRC = ROOT / "素材"
OUT = ROOT / "tools" / "cache" / "preview"
OUT.mkdir(parents=True, exist_ok=True)

dates = sorted([p for p in SRC.iterdir() if p.is_dir()])
font_path = r"C:\Windows\Fonts\msyh.ttc"
try:
    font = ImageFont.truetype(font_path, 18)
except Exception:
    font = ImageFont.load_default()

for date in dates:
    imgs = sorted([p for p in date.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")])
    print(f"===== {date.name} ({len(imgs)}) =====")
    for p in imgs:
        try:
            with Image.open(p) as im:
                t = ImageOps.exif_transpose(im)
                print(f"  {p.name:14s} {t.width}x{t.height}  ratio={t.width/t.height:.2f}  bytes={p.stat().st_size}")
        except Exception as e:
            print("  ERR", p.name, e)

# contact sheets, 6 images per sheet, thumb height 300
all_imgs = []
for date in dates:
    for p in sorted([p for p in date.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")]):
        all_imgs.append((date.name, p))

per_sheet = 6
for si in range(0, len(all_imgs), per_sheet):
    chunk = all_imgs[si:si+per_sheet]
    cells = []
    for date_name, p in chunk:
        with Image.open(p) as im:
            t = ImageOps.exif_transpose(im).convert("RGB")
            t.thumbnail((360, 360))
            cells.append((date_name, p.name, t.copy()))
    sheet = Image.new("RGB", (3 * 380 + 20, 2 * 400 + 20), (245, 240, 230))
    d = ImageDraw.Draw(sheet)
    for i, (dn, fn, t) in enumerate(cells):
        cx = 20 + (i % 3) * 380
        cy = 10 + (i // 3) * 400
        sheet.paste(t, (cx, cy + 30))
        d.text((cx, cy), f"{dn} {fn}", fill=(40, 30, 20), font=font)
    out = OUT / f"contact-{si // per_sheet + 1}.jpg"
    sheet.save(out, quality=82)
    print("WROTE", out)
