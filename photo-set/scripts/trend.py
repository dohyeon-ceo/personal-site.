"""요즘 많이 찾는 말: 한국어 위키백과에서 조회수가 갑자기 오른 문서 → trend.json

- 출처: 위키미디어 공개 통계(조회수 데이터는 CC0). 열쇠·비용 없음. 하루 늦게 나온다.
- 인스타그램 인기순은 공식 창구가 없고 긁어오기는 약관 위반이라 쓰지 않는다.
- 사람 이름은 뺀다: 사고·소문으로 오르는 일이 많아 게시물 소재로 권하면 안 된다.
- 받지 못하면 예전 trend.json을 그대로 둔다.
"""
import datetime, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "trend.json")
UA = {"User-Agent": "PhotoSetTrend/1.0 (https://dohyeon-ceo.github.io/personal-site./)"}
SKIP = re.compile(r"^(위키백과|특수|분류|파일|포털|사용자|틀|도움말|토론)[ _]?:|^대문$|목록$|^\d+월|^\d+년$|섹스|성인|포르노|음경|질_|자위|AV")
BAD = re.compile(r"출생|사망|살아있는 사람|범죄|살인|사고|참사|테러|재난|성인|포르노|음란|성행위|성_|정당|선거|정치|이념|주의$|독재|음모|가문|음악 그룹|아이돌|보이 그룹|걸 그룹|전쟁|종교")


def get(url):
    for n in range(4):   # 너무 자주 부르면 서버가 말한 만큼 쉬었다가 다시
        try:
            time.sleep(1)
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30))
        except urllib.error.HTTPError as e:
            if e.code != 429 or n == 3: raise
            time.sleep(min(60, int(e.headers.get("retry-after") or 10) + 1))


def top(day):
    d = get(f"https://wikimedia.org/api/rest_v1/metrics/pageviews/top/ko.wikipedia/all-access/{day:%Y/%m/%d}")
    return {a["article"]: a["views"] for a in d["items"][0]["articles"] if not SKIP.search(a["article"])}


def pick(days, cats, n=12):
    """days: 새 날짜부터 {문서: 조회수}. 전날들보다 많이 오른 순서로, 사람·사건 문서는 뺀다."""
    now, before = days[0], days[1:]
    floor = min(min(d.values()) for d in before) if before else 1   # 전날 1000위 밖이면 그날 꼴찌 값으로 본다
    rise = lambda k: now[k] / max(1, sum(d.get(k, floor) for d in before) / max(1, len(before)))
    names = [k for k in sorted(now, key=now.get, reverse=True)[:300] if rise(k) >= 1.5]
    names = sorted(names, key=lambda k: rise(k) * now[k] ** .5, reverse=True)[:50]
    known = cats(names)
    return [k.replace("_", " ") for k in names if known.get(k) and not any(BAD.search(c) for c in known[k])][:n]


def cats(names):
    d = get("https://ko.wikipedia.org/w/api.php?" + urllib.parse.urlencode(dict(action="query", prop="categories", titles="|".join(names), cllimit="max", redirects=1, format="json", formatversion=2)))["query"]
    back = {x["to"]: x["from"] for k in ("normalized", "redirects") for x in d.get(k, [])}
    out = {}
    for p in d["pages"]:
        t = p["title"]
        for _ in range(3):
            t = back.get(t, t)
        out[t.replace(" ", "_")] = [c["title"] for c in p.get("categories", [])]
    return out


if __name__ == "__main__":
    today = datetime.datetime.now(datetime.timezone.utc).date(); days = []; at = None
    for back in range(1, 9):
        day = today - datetime.timedelta(days=back)
        try:
            days.append(top(day)); at = at or day
        except Exception as e:
            print(day, e)
        if len(days) == 4:
            break
    if len(days) < 2:
        sys.exit("조회수를 받지 못해 예전 것을 그대로 둔다")
    hot = pick(days, cats)
    if len(hot) < 3:
        sys.exit("쓸 만한 말이 적어 예전 것을 그대로 둔다")
    json.dump({"date": str(at), "hot": hot}, open(OUT, "w"), ensure_ascii=False)
    print(at, hot)
