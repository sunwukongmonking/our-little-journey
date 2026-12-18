"""Compose the three hand-inked city map pages.

Tiles come from tile.openstreetmap.de (cached under tools/cache/tiles).
The result is a warm, muted paper page (1200x1600 logical, rendered 2x)
with a brush city name, a red seal, a compass and a tiny hand note.

Run:  python tools/build_maps.py
Also writes tools/cache/positions.json with the normalized pin coordinates
computed from tools/spots-geo.json (+ manual overrides).
"""
from pathlib import Path
import json
import math
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "tools" / "cache"
TILES = CACHE / "tiles"
OUT = ROOT / "site" / "assets" / "maps"
OUT.mkdir(parents=True, exist_ok=True)

SCALE = 2
CW, CH = 1200, 1600
W, H = CW * SCALE, CH * SCALE

INK = (53, 42, 33)
INK_SOFT = (92, 75, 60)
MUTED = (137, 117, 96)
ACCENT = (180, 81, 58)
PAPER = (246, 238, 222)

FONT_BRUSH = CACHE / "fonts" / "MaShanZheng-Regular.ttf"
FONT_KAI = Path(r"C:\Windows\Fonts\simkai.ttf")
FONT_LATIN = Path(r"C:\Windows\Fonts\georgia.ttf")
FONT_LATIN_IT = Path(r"C:\Windows\Fonts\georgiai.ttf")

CITY_EXTRA = {
    "tianjin": {"num": "01", "latin": "TIANJIN", "seal": "津", "note": "故事从这里的机场开始。"},
    "changsha": {"num": "02", "latin": "CHANGSHA", "seal": "湘", "note": "湘江边的风，吹过我们的夏天。"},
    "chongqing": {"num": "03", "latin": "CHONGQING", "seal": "渝", "note": "山城的灯，亮在记忆里。"},
}

ranges = json.loads((CACHE / "tile-ranges.json").read_text(encoding="utf-8"))
geo_spots = json.loads((ROOT / "tools" / "spots-geo.json").read_text(encoding="utf-8"))
override_file = ROOT / "tools" / "positions-override.json"
overrides = json.loads(override_file.read_text(encoding="utf-8")) if override_file.exists() else {}


def world_px(lon, lat, z):
    n = 256 * 2 ** z
    r = math.radians(lat)
    x = (lon + 180) / 360 * n
    y = (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n
    return x, y


def font(path, size):
    return ImageFont.truetype(str(path), size)


def tracked(draw, xy, text, fnt, fill, tracking=0.0):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=fnt, fill=fill)
        x += draw.textlength(ch, font=fnt) + tracking


def hex_or_rgb(c):
    return c if isinstance(c, tuple) else tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))


def paper_background():
    # warm paper base with a little fibre noise and a soft light in the upper left
    rng = np.random.default_rng(20261222)
    base = np.array([246, 238, 222], dtype=np.float32)
    noise = rng.normal(0, 2.4, (H // 2, W // 2, 1)).astype(np.float32)
    noise_img = Image.fromarray(np.uint8(np.clip(128 + noise[..., 0] * 6, 0, 255))).resize((W, H), Image.Resampling.BICUBIC)
    n = (np.asarray(noise_img, dtype=np.float32) - 128) / 6
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # gentle warm falloff toward the edges
    dx = (xx / W - 0.5) ** 2
    dy = (yy / H - 0.5) ** 2
    shade = 1.0 - 0.085 * (dx * 4 + dy * 3)
    light = 1.035 - 0.035 * np.clip(xx / W + yy / H, 0, 2)
    arr = base[None, None, :] * (shade * light)[..., None] + n[..., None] * 0.9
    # tiny warm flecks
    fleck = rng.random((H, W)) > 0.9993
    arr[fleck] -= 8
    return Image.fromarray(np.uint8(np.clip(arr, 0, 255)), "RGB")


def compose_city(city_id, cfg):
    z = cfg["zoom"]
    x0, x1, y0, y1 = cfg["x0"], cfg["x1"], cfg["y0"], cfg["y1"]
    mw, mh = (x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256
    mosaic = Image.new("RGB", (mw, mh), (248, 244, 236))
    for tx in range(x0, x1 + 1):
        for ty in range(y0, y1 + 1):
            p = TILES / str(z) / str(tx) / f"{ty}.png"
            if p.exists() and p.stat().st_size > 1500:
                try:
                    tile = Image.open(p).convert("RGB")
                    mosaic.paste(tile, ((tx - x0) * 256, (ty - y0) * 256))
                except Exception:
                    pass

    left_w, top_w = world_px(cfg["west"], cfg["north"], z)
    right_w, bottom_w = world_px(cfg["east"], cfg["south"], z)
    crop = mosaic.crop((round(left_w - x0 * 256), round(top_w - y0 * 256),
                        round(right_w - x0 * 256), round(bottom_w - y0 * 256)))
    cw, ch = crop.size

    # Muted, warm version of the OSM map.
    band = ImageEnhance.Color(crop).enhance(0.44)
    band = ImageEnhance.Contrast(band).enhance(0.88)
    band = ImageEnhance.Brightness(band).enhance(1.05)
    warm = Image.new("RGB", band.size, (247, 234, 208))
    band = Image.blend(band, warm, 0.20)

    band_w = 1072 * SCALE
    band_h = round(ch * band_w / cw)
    band = band.resize((band_w, band_h), Image.Resampling.LANCZOS)

    left = (W - band_w) // 2
    # center the map inside the area between the title and the footer
    area_top, area_bottom = 330 * SCALE, 1330 * SCALE
    top = area_top + max(0, (area_bottom - area_top - band_h) // 2)
    if top + band_h > 1390 * SCALE:
        top = 1390 * SCALE - band_h

    paper = paper_background()
    mask = Image.new("L", (band_w, band_h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, band_w - 1, band_h - 1], radius=34, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(0.7))
    paper.paste(band, (left, top), mask)

    draw = ImageDraw.Draw(paper, "RGBA")

    # thin double border around the map sheet
    draw.rounded_rectangle([left - 10, top - 10, left + band_w + 10, top + band_h + 10],
                           radius=44, outline=(158, 133, 103, 165), width=3)
    draw.rounded_rectangle([left - 3, top - 3, left + band_w + 3, top + band_h + 3],
                           radius=38, outline=(255, 250, 240, 160), width=2)

    # washi tape corners (subtle)
    def tape(cx, cy, ang, w=150, h=44, col=(224, 205, 170, 180)):
        tile = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        td = ImageDraw.Draw(tile)
        td.rectangle([0, 0, w, h], fill=col)
        td.line([0, 7, w, 7], fill=(255, 255, 255, 50), width=2)
        td.line([0, h - 7, w, h - 7], fill=(120, 95, 65, 35), width=2)
        tile = tile.rotate(ang, expand=True, resample=Image.Resampling.BICUBIC)
        paper.paste(tile, (cx - tile.width // 2, cy - tile.height // 2), tile)

    tape(left + 80, top + 2, -24)
    tape(left + band_w - 70, top + band_h - 4, -22)

    # ---------- title block ----------
    f_title = font(FONT_BRUSH, 222)
    tx, ty = 128, 148
    draw.text((tx, ty), cfg["name"], font=f_title, fill=INK)

    # small red mark + latin name + dates under the brush title
    tw = draw.textlength(cfg["name"], font=f_title)
    f_latin = font(FONT_LATIN, 30)
    f_date = font(FONT_LATIN, 28)
    line_y = ty + 238
    draw.line([(tx + 6, line_y + 16), (tx + 122, line_y + 16)], fill=ACCENT + (215,), width=5)
    tracked(draw, (tx + 140, line_y), f'{CITY_EXTRA[city_id]["latin"]}  ·  {cfg.get("dateEn", "")}'.strip(" ·"), f_latin, INK_SOFT, tracking=5.0)

    # ---------- red seal (top right) ----------
    seal_text = CITY_EXTRA[city_id]["seal"]
    seal_size = 190
    seal = Image.new("RGBA", (seal_size, seal_size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(seal)
    sd.rounded_rectangle([7, 7, seal_size - 8, seal_size - 8], radius=24, outline=ACCENT + (215,), width=9)
    sd.rounded_rectangle([22, 22, seal_size - 23, seal_size - 23], radius=16, outline=ACCENT + (150,), width=3)
    f_seal = font(FONT_BRUSH, 116)
    bbox = sd.textbbox((0, 0), seal_text, font=f_seal)
    sd.text(((seal_size - (bbox[2] - bbox[0])) / 2 - bbox[0], (seal_size - (bbox[3] - bbox[1])) / 2 - bbox[1] - 4),
            seal_text, font=f_seal, fill=ACCENT + (225,))
    seal = seal.rotate(7, expand=True, resample=Image.Resampling.BICUBIC)
    paper.paste(seal, (W - 330, 136), seal)

    # little stars
    def star(cx, cy, r, color=ACCENT + (120,)):
        pts = []
        for i in range(8):
            a = math.pi / 4 * i
            rr = r if i % 2 == 0 else r * 0.28
            pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
        draw.polygon(pts, fill=color)

    star(1010, 410, 17, ACCENT + (110,))
    star(1052, 452, 9, ACCENT + (95,))
    star(104, 88, 15, ACCENT + (105,))

    # ---------- bottom note ----------
    f_note = font(FONT_KAI, 60)
    note = CITY_EXTRA[city_id]["note"]
    note_y = min(H - 300, top + band_h + 78)
    draw.text((128, note_y), note, font=f_note, fill=(78, 61, 47, 235))
    # a short underline stroke
    draw.line([(128, note_y + 94), (128 + 260, note_y + 88)], fill=ACCENT + (150,), width=4)

    # ---------- footer / page number ----------
    f_small = font(FONT_LATIN, 24)
    tracked(draw, (128, H - 94), f'OUR LITTLE JOURNEY   ·   {CITY_EXTRA[city_id]["num"]} / 03', f_small, (137, 117, 96), tracking=4.2)

    # compass bottom-right
    cx, cy, r = W - 196, H - 158, 66
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(150, 125, 95, 190), width=3)
    draw.ellipse([cx - r + 14, cy - r + 14, cx + r - 14, cy + r - 14], outline=(150, 125, 95, 120), width=2)
    draw.polygon([(cx, cy - 44), (cx + 12, cy), (cx, cy + 44), (cx - 12, cy)], fill=ACCENT + (205,))
    draw.polygon([(cx - 44, cy), (cx, cy - 10), (cx + 44, cy), (cx, cy + 10)], fill=(105, 87, 68, 140))
    draw.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=PAPER)
    f_n = font(FONT_LATIN, 24)
    draw.text((cx, cy - r - 34), "N", font=f_n, fill=INK_SOFT, anchor="ma")

    # ---------- pin positions ----------
    positions = {}
    display_w = band_w
    geo = geo_spots.get(city_id, {})
    for spot_id, lonlat in geo.items():
        if lonlat:
            pxw, pyw = world_px(lonlat[0], lonlat[1], z)
            lx = (pxw - left_w) / cw * band_w
            ly = (pyw - top_w) / ch * band_h
            gx = (left + lx) / W
            gy = (top + ly) / H
        else:
            gx, gy = None, None
        ov = overrides.get(city_id, {}).get(spot_id)
        if ov:
            if isinstance(ov, dict):
                gx, gy = ov.get("x"), ov.get("y")
            else:
                gx, gy = ov
        if gx is not None:
            positions[spot_id] = {"x": round(gx, 4), "y": round(gy, 4)}

    out_path = OUT / f"{city_id}.jpg"
    paper.save(out_path, "JPEG", quality=84, optimize=True, progressive=True, subsampling=1)
    print(f"{city_id}: crop {cw}x{ch} -> band {band_w}x{band_h}, top={top}, file={out_path.stat().st_size/1024:.0f} KB")
    return positions, band


def main():
    all_pos = {}
    for city_id in ("tianjin", "changsha", "chongqing"):
        cfg = dict(ranges[city_id])
        cfg["name"] = {"tianjin": "天津", "changsha": "长沙", "chongqing": "重庆"}[city_id]
        cfg["dateEn"] = {"tianjin": "2026.05.20 — 11.08", "changsha": "2026.08.22 — 08.25", "chongqing": "2026.08.25 — 08.28"}[city_id]
        pos, _ = compose_city(city_id, cfg)
        all_pos[city_id] = pos
        print("  positions:", json.dumps(pos, ensure_ascii=False))
    (CACHE / "positions.json").write_text(json.dumps(all_pos, ensure_ascii=False, indent=2), encoding="utf-8")
    print("wrote positions.json (unoverridden spots are geo-derived; add tools/positions-override.json to adjust)")


if __name__ == "__main__":
    main()
