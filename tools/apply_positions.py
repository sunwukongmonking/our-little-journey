"""Write tools/cache/positions.json into site/data/trips.js (x/y of each spot)."""
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parent.parent
pos = json.loads((ROOT / "tools/cache/positions.json").read_text(encoding="utf-8"))
data_file = ROOT / "site/data/trips.js"
lines = data_file.read_text(encoding="utf-8").splitlines(keepends=True)

city = None
spot = None
done = set()
out = []
for line in lines:
    m = re.match(r'^      id: "([^"]+)",\s*$', line)
    if m:
        city = m.group(1)
        spot = None
    m = re.match(r'^          id: "([^"]+)",\s*$', line)
    if m:
        spot = m.group(1)
    if spot and city and re.match(r'^          x: [0-9.]+, y: [0-9.]+,', line):
        if city in pos and spot in pos[city]:
            p = pos[city][spot]
            line = f'          x: {p["x"]}, y: {p["y"]},\n'
            done.add((city, spot))
    out.append(line)

expected = {(c, s) for c, spots in pos.items() for s in spots}
missing = sorted(expected - done)
if missing:
    print("没有替换到：", missing)
data_file.write_text("".join(out), encoding="utf-8")
print(f"已把 {len(done)} 个标点坐标写入 {data_file.name}")
