"""글 얹는 배경을 직접 만든다 → img/bg-*.webp + made.js. 사용: python3 make_bg.py (Pillow, numpy 필요)
스톡 사진에서 가장 많이 받는 갈래가 배경·질감이라 넣었다. 남의 그림을 쓰지 않으므로 출처 표시가 필요 없다."""
import json, os
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W, H = 1080, 1350
R = np.random.default_rng(7)
def noise(s, a):
    n = Image.fromarray((R.random((max(2, H // s), max(2, W // s))) * 255).astype("uint8")).resize((W, H), Image.BICUBIC); return (np.asarray(n, float)[..., None] / 255 - .5) * a
def flat(c): return np.ones((H, W, 3)) * np.array(c, float)
def cloud(a): return noise(400, a) + noise(160, a * .5) + noise(60, a * .25)
Y, X = np.mgrid[0:H, 0:W] / np.array([H, W]).reshape(2, 1, 1)
def blob(base, spots):
    o = flat(base)
    for x, y, r, c in spots:
        k = np.exp(-(((X - x) * W / H) ** 2 + (Y - y) ** 2) / (2 * r * r))[..., None]; o = o * (1 - k) + np.array(c, float) * k
    return o
def crease(o):
    for i in range(14):
        a = R.random() * np.pi; d = (X - R.random()) * np.cos(a) + (Y - R.random()) * np.sin(a); o = o + (np.tanh(d * 60) * np.exp(-np.abs(d) * 9) * 13)[..., None]
    return o
def brush(o):
    n = np.asarray(Image.fromarray((R.random((H, 60)) * 255).astype("uint8")).resize((W, H), Image.BICUBIC), float); return o + ((n - 128) * .16)[..., None]
S = [("종이", [.9, .1, .55], ["minimal", "write"], ["calm", "cozy"], crease(flat([236, 230, 218])) + noise(2, 16) + cloud(12)),
     ("검은 벽", [.12, .05, .5], ["minimal", "night"], ["strong", "empty", "chic"], flat([30, 30, 32]) + cloud(34) + noise(2, 12)),
     ("콘크리트", [.6, .03, .5], ["minimal", "city"], ["chic", "calm"], flat([152, 150, 146]) + cloud(46) + noise(3, 22)),
     ("노을빛 번짐", [.6, .5, .7], ["sunset", "minimal"], ["romantic", "dreamy", "cozy"], blob([250, 176, 130], [(.2, .15, .3, [255, 214, 165]), (.85, .55, .32, [236, 92, 110]), (.2, .95, .32, [112, 70, 148])]) + noise(2, 16)),
     ("새벽빛 번짐", [.35, .5, .35], ["night", "sky", "minimal"], ["calm", "dreamy", "sad"], blob([38, 52, 104], [(.8, .15, .32, [96, 128, 208]), (.15, .6, .3, [70, 44, 120]), (.7, 1, .3, [18, 24, 52])]) + noise(2, 16)),
     ("크림과 분홍", [.85, .2, .65], ["minimal", "love"], ["romantic", "happy", "cozy"], blob([250, 238, 224], [(.2, .2, .3, [255, 206, 206]), (.9, .7, .34, [255, 226, 178])]) + noise(2, 12)),
     ("쨍한 네온", [.45, .8, .5], ["party", "music", "minimal"], ["happy", "free", "chic"], blob([90, 40, 230], [(.1, .2, .26, [255, 40, 160]), (.9, .35, .28, [40, 220, 255]), (.35, .95, .3, [220, 255, 70])]) + noise(2, 30)),
     ("붓으로 칠한 초록", [.25, .3, .45], ["forest", "minimal"], ["calm", "strong"], brush(flat([44, 68, 52])) + cloud(26) + noise(2, 12))]
out = []
for i, (n, c, t, m, a) in enumerate(S, 1):
    Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(f"{ROOT}/img/bg-{i}.webp", quality=72, method=6)
    out.append({"id": f"bg-{i}", "made": 1, "a": "직접 만듦", "l": "자유롭게 써도 돼요", "n": n, "k": "bg", "u": f"img/bg-{i}.webp", "w": W, "h": H, "t": t, "m": m, "c": c, "x": 50, "y": 50, "b": "mid"})
open(f"{ROOT}/made.js", "w", encoding="utf-8").write("// scripts/make_bg.py가 만든 파일\nPHOTOS.push(\n" + ",\n".join(json.dumps(p, ensure_ascii=False) for p in out) + "\n);\n")
