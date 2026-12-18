from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(r"D:\临时工作\贺卡")
src = Image.open(root / "site/assets/maps/chongqing.jpg").convert("RGB")
W, H = src.size
x0, x1, y0, y1 = 0.42, 0.98, 0.28, 0.68
crop = src.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
cw, ch = crop.size
scale = 1300 / cw
crop = crop.resize((round(cw * scale), round(ch * scale)), Image.Resampling.LANCZOS)
d = ImageDraw.Draw(crop)
f = ImageFont.truetype(r"C:\Windows\Fonts\msyh.ttc", 18)
for gx in [i / 100 for i in range(int(x0 * 100), int(x1 * 100) + 1, 3)]:
    px = (gx - x0) / (x1 - x0) * crop.width
    d.line([(px, 0), (px, crop.height)], fill=(180, 80, 50), width=1)
    d.text((px + 3, 4), f"{gx:.2f}", fill=(150, 40, 20), font=f)
for gy in [i / 100 for i in range(int(y0 * 100), int(y1 * 100) + 1, 3)]:
    py = (gy - y0) / (y1 - y0) * crop.height
    d.line([(0, py), (crop.width, py)], fill=(180, 80, 50), width=1)
    d.text((4, py + 3), f"{gy:.2f}", fill=(150, 40, 20), font=f)
out = root / "tools/cache/preview/chongqing-grid.jpg"
crop.save(out, quality=88)
print(out, crop.size)
