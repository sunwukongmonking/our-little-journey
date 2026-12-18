from pathlib import Path
from PIL import Image, ImageEnhance, ImageOps, ImageDraw, ImageFont

root = Path(r"D:\临时工作\贺卡")
tile = root / "tools/cache/tiles/15/26669/13705.png"
im = Image.open(tile).convert("RGB")

variants = {}
# 1 desaturate + warm blend
a = ImageEnhance.Color(im).enhance(0.42)
a = ImageEnhance.Contrast(a).enhance(0.9)
a = ImageEnhance.Brightness(a).enhance(1.06)
warm = Image.new("RGB", a.size, (245, 233, 207))
variants["A desat+warm"] = Image.blend(a, warm, 0.22)

# 2 grayscale -> warm mid colorize
g = ImageOps.grayscale(im)
g = ImageOps.autocontrast(g, cutoff=1)
b = ImageOps.colorize(g, black=(92, 74, 56), white=(252, 246, 232), mid=(207, 187, 153), midpoint=135)
variants["B sepia"] = b

# 3 soft colorize via multiply with paper
c = ImageEnhance.Color(im).enhance(0.55)
c = ImageEnhance.Brightness(c).enhance(1.04)
tint = Image.new("RGB", c.size, (255, 243, 219))
from PIL import ImageChops
c = ImageChops.multiply(c, tint).point(lambda v: min(255, int(v * 1.12)))
variants["C tint"] = c

# 4 hue selective slight: desat + colorize mix
d = Image.blend(a, warm, 0.30)
d = Image.blend(d, b, 0.35)
variants["D mix"] = d

sheet = Image.new("RGB", (256 * 2 * len(variants) + 30, 560), (244, 236, 218))
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype(r"C:\Windows\Fonts\msyh.ttc", 16)
for i, (name, img) in enumerate(variants.items()):
    x = 10 + i * 522
    big = img.resize((512, 512), Image.Resampling.LANCZOS)
    sheet.paste(big, (x, 30))
    draw.text((x, 5), name, fill=(40, 30, 20), font=font)
out = root / "tools/cache/preview/style-test.jpg"
sheet.save(out, quality=88)
print("wrote", out)
