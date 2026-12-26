"""tags.tsv(손으로 단 꼬리표) → photos.js + img/*.webp
사용: python3 build.py            (Pillow 필요)
- tags.tsv 한 줄(탭으로 나눔): 위키미디어 파일 이름, 만든 이, 사용 조건, 너비x높이, 종류·표시, 한글 이름, 장면들, 분위기들, 초점 가로%, 초점 세로%
- 종류: photo 요즘 사진 · old 고전 사진 · art 명화 · film 무성영화 · comic 만화·판화. 표시: f 웃긴 것(말풍선 짤에 먼저), e 시선 끄는 것(표지에 먼저), x 표정이 뚜렷한 얼굴('표정' 갈래)
- 장면·분위기 이름은 match.js의 SCENES·MOODS id. 장면은 앞에 쓴 것이 중심.
- CC0나 퍼블릭 도메인으로 확인한 것만 넣는다. 작은 그림(500px)이 img/에 없으면 위키미디어에서 천천히 받는다."""
import colorsys, hashlib, io, json, os, re, time, urllib.error, urllib.parse, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
UA = "PhotoSetBuilder/1.0 (https://dohyeon-ceo.github.io/personal-site./)"


def thumb(name, width):
    n = name.replace(" ", "_")
    h, q = hashlib.md5(n.encode()).hexdigest(), urllib.parse.quote(n)
    return f"https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{width}px-{q}"


def fetch(url):
    for _ in range(40):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(int(e.headers.get("retry-after") or 10) + 1)
    raise RuntimeError("요청 제한: " + url)


def tone(im):
    """[밝기, 채도, 따뜻함] 0~1. 세트의 색을 맞출 때 쓴다."""
    raw = im.convert("RGB").resize((24, 24)).tobytes()
    px = [raw[i:i + 3] for i in range(0, len(raw), 3)]
    r, g, b = (sum(p[k] for p in px) / len(px) / 255 for k in range(3))
    sat = sum(colorsys.rgb_to_hsv(*(v / 255 for v in p))[1] for p in px) / len(px)
    return [round(.3 * r + .59 * g + .11 * b, 2), round(sat, 2), round(min(1, max(0, .5 + (r - b))), 2)]


src = open(os.path.join(ROOT, "match.js"), encoding="utf-8").read()
scenes = set(re.findall(r"^    (\w+): \['", src.split("const MOODS")[0], re.M))
moods = set(re.findall(r"^    (\w+): \['", src.split("const MOODS")[1], re.M))
def best(im, fx, fy, moving):
    """글을 얹기 좋은 자리. 4:5로 자른 그림을 위·가운데·아래로 나눠 가장 잔잔하고 얼굴(초점)에서 먼 곳.
    움직임이 큰 그림에 큰 글을 한가운데 얹으면 반응이 떨어진다(Farace 외, Journal of Marketing 2026) → 가운데를 피한다."""
    w, h = im.size; k = max(4 / w, 5 / h); sw, sh = 4 / k, 5 / k
    sx = min(max(w * fx / 100 - sw / 2, 0), w - sw); sy = min(max(h * fy / 100 - sh / 2, 0), h - sh)
    g = im.convert("L").crop((int(sx), int(sy), int(sx + sw), int(sy + sh))).resize((40, 50)); px = g.tobytes(); face = (h * fy / 100 - sy) / sh
    cost = {}
    for name, a, b, c in (("top", 5, 17, .22), ("mid", 19, 31, .5), ("bot", 34, 46, .8)):
        edge = [abs(px[y * 40 + x] - px[y * 40 + x + 1]) + abs(px[y * 40 + x] - px[y * 40 + x + 40]) for y in range(a, b) for x in range(4, 36)]
        cost[name] = sum(edge) / len(edge) + max(0, .3 - abs(c - face)) * 60 + (12 if name == "mid" and moving else 0) + (3 if name == "top" else 0)
    return min(cost, key=cost.get)


def detail(im):
    """그림이 얼마나 복잡한가 0~1 (윤곽의 양). 중간쯤일 때 반응이 가장 높았다(Overgoor 외 2022, 인스타그램 이미지 약 14만 8천 장)."""
    px = im.convert("L").resize((64, 64)).tobytes()
    e = [abs(px[y * 64 + x] - px[y * 64 + x + 1]) + abs(px[y * 64 + x] - px[y * 64 + x + 64]) for y in range(63) for x in range(63)]
    return round(min(1, sum(e) / len(e) / 50), 2)


out = []
os.makedirs(os.path.join(ROOT, "img"), exist_ok=True)
for line in open(os.path.join(HERE, "tags.tsv"), encoding="utf-8"):
    if not line.strip() or line.startswith("#"):
        continue
    name, author, lic, size, kind, title, t, m, x, y = line.rstrip("\n").split("\t")
    t, m, kind = t.split(), m.split(), kind.split()
    assert lic in ("CC0", "퍼블릭 도메인") and kind[0] in ("photo", "old", "art", "film", "comic"), name
    assert t and set(t) <= scenes and set(m) <= moods, (name, set(t) - scenes, set(m) - moods)
    pid = hashlib.md5(name.encode()).hexdigest()[:8]
    path = os.path.join(ROOT, "img", pid + ".webp")
    if not os.path.exists(path):
        Image.open(io.BytesIO(fetch(thumb(name, 500)))).convert("RGB").save(path, quality=80, method=6)
    im = Image.open(path)
    ow = int(size.split("x")[0])
    # 원본보다 큰 크기는 요청할 수 없다. 표준 크기 중 원본보다 작은 가장 큰 것, 없으면 원본
    big = next((w for w in (1280, 960, 500) if w < ow), 0)
    n = name.replace(" ", "_"); h = hashlib.md5(n.encode()).hexdigest()
    url = thumb(name, big) if big else f"https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(n)}"
    p = dict(id=pid, f=name, a=author, l=lic, n=title, k=kind[0], u=url, w=im.width, h=im.height, t=t, m=m, c=tone(im), q=detail(im), x=int(x), y=int(y), b=best(im, int(x), int(y), bool({"run", "gym", "fight", "ball"} & set(t))))
    for flag in kind[1:]:
        if flag[0] == "z":   # z150 = 처음부터 1.5배로 확대 (액자·흰 모서리 빼기)
            p["z"] = int(flag[1:]) / 100
            continue
        p[{"f": "fun", "e": "eye", "x": "face"}[flag]] = 1
    out.append(p)
assert len({p["id"] for p in out}) == len(out), "같은 사진이 두 번 들어감"
with open(os.path.join(ROOT, "photos.js"), "w", encoding="utf-8") as f:
    f.write("// scripts/build.py가 만든 파일. 직접 고치지 말고 scripts/tags.tsv를 고친다.\nconst PHOTOS = [\n" + "".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) + ",\n" for p in out) + "];\n")
for s in sorted(scenes):
    n = sum(s in p["t"] for p in out)
    print(s, n, "← 적음" if n < 4 else "")
print("사진", len(out))
