"""Bakes the original animated GIFs into small WebP sprite sheets. Usage: make-sprites.py <folder holding the GIFs>
The sheets are committed, so this is only needed to change one. The GIFs are in the upstream v3.4.1 sources."""
import json, math, os, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'Jellyfin.Plugin.Seasonals', 'Web', 'sprites')
# name: (source, max frames, frame height[, length of the loop when the GIF repeats it])
SRC = {
    'bunny': ('easter_images/Osterhase.gif', 38, 200), 'cat': ('friday_assets/black-cat.gif', 15, 220),
    'mario': ('mario_assets/mario.gif', 8, 139), 'santa': ('santa_images/santa.gif', 12, 160),
    'torch': ('olympic_assets/torch.gif', 19, 300), 'trophy': ('sport_assets/trophy.gif', 24, 150),
    'bee': ('spring_assets/Bee.gif', 20, 110),
    'bird1': ('spring_assets/Bird_1.gif', 12, 84, 12),
    'bird2': ('spring_assets/Bird_2.gif', 12, 84, 12), 'bird3': ('spring_assets/Bird_3.gif', 12, 84, 12),
    'ladybug': ('spring_assets/ladybug.gif', 19, 100), 'crab1': ('underwater_assets/crab_1.gif', 18, 37),
    'crab2': ('underwater_assets/crab_2.gif', 4, 30), 'crab3': ('underwater_assets/crab_3.gif', 16, 32),
    'starfish': ('underwater_assets/starfish_2.gif', 24, 120), 'shell': ('underwater_assets/shell_1.gif', 3, 124),
    'seahorse1': ('underwater_assets/seahorse_1.gif', 10, 91), 'turtle': ('underwater_assets/turtle.gif', 36, 220),
    'satellite1': ('space_assets/Satellite_1.gif', 48, 150), 'satellite2': ('space_assets/Satellite_2.gif', 48, 150),
    'astronaut': ('space_assets/astronaut_1.gif', 19, 150), 'rocket': ('space_assets/rocket.gif', 21, 150),
    'fish1': ('underwater_assets/fish_1.gif', 1, 129), 'fish2': ('underwater_assets/fish_2.gif', 1, 129),
    'fish3': ('underwater_assets/fish_3.gif', 1, 129), 'butterfly1': ('spring_assets/Butterfly_1.gif', 1, 150),
    'butterfly2': ('spring_assets/Butterfly_2.gif', 1, 150),
}
os.makedirs(OUT, exist_ok=True)
meta = {}
for name, (src, most, height, *cycle) in SRC.items():
    im = Image.open(os.path.join(sys.argv[1], src))
    total = cycle[0] if cycle else getattr(im, 'n_frames', 1)
    frames, ms = [], 0
    for i in range(total):
        im.seek(i)
        frames.append(im.convert('RGBA'))
        ms += im.info.get('duration', 40) or 100
    n = min(most, total)
    chosen = [frames[total // 3]] if n == 1 else [frames[i * total // n] for i in range(n)]
    box = None
    for f in chosen:  # trim the empty border shared by every frame
        b = f.getchannel('A').getbbox()
        if b:
            box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    chosen = [f.crop(box) for f in chosen]
    scale = min(1, height / frames[0].height)
    w, h = (max(1, round(v * scale)) for v in chosen[0].size)
    pad = 2
    cols = math.ceil(math.sqrt(n * h / w)) or 1
    rows = math.ceil(n / cols)
    sheet = Image.new('RGBA', (cols * (w + 2 * pad), rows * (h + 2 * pad)))
    for i, f in enumerate(chosen):
        sheet.paste(f.resize((w, h), Image.LANCZOS), (i % cols * (w + 2 * pad) + pad, i // cols * (h + 2 * pad) + pad))
    sheet.save(os.path.join(OUT, name + '.webp'), quality=88, method=6)
    meta[name] = [n, cols, rows, round(n / (ms / 1000), 1), w + 2 * pad, h + 2 * pad]
with open(os.path.join(HERE, 'src', 'sprites.json'), 'w') as f:
    json.dump(meta, f, indent=1)
    f.write('\n')
print(json.dumps(meta), sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)))
