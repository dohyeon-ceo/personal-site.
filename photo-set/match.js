// 글을 읽고 어울리는 사진 세트를 고르는 규칙. 전부 브라우저 안에서 계산하고 글은 어디로도 보내지 않는다.
// 장면(SCENES)·분위기(MOODS): id → [이름, 글에서 찾을 말(정규식), 가까운 것{id: 비중}]
// 한 글자 말(비·눈·밤·개…)은 다른 낱말 속에 섞이기 쉬워 앞뒤를 확인한다.
(function (root) {
  const J = '(?=$|[^가-힣]|이|가|은|는|을|를|도|만|에|의|와|과|랑|로|처럼|까지|부터)'; // 조사나 낱말 끝
  const B = '(?:^|[^가-힣])'; // 낱말 시작
  const one = w => `${B}(?:${w})${J}`;
  const SCENES = {
    cafe: ['카페', '카페|커피|라떼|아메리카노|에스프레소|카푸치노|바리스타|아아(?=$|[^가-힣])|모닝커피', { window: .3, dessert: .3 }],
    dessert: ['디저트', '디저트|케이크|케잌|도넛|쿠키|빵집|베이커리|빵|마카롱|아이스크림|달달|달콤|초콜릿|와플|팬케이크', { cafe: .4 }],
    food: ['음식', '맛집|먹방|먹었|먹고|먹는|먹으|먹자|배고|배불|식사|점심|저녁밥|저녁 ?식사|아침밥|브런치|밥|피자|버거|햄버거|파스타|스테이크|고기|라면|치킨|떡볶이|다이어트', { cook: .4, dessert: .3 }],
    cook: ['요리', '요리|집밥|레시피|주방|부엌|만들어 ?먹|장보', { food: .6, home: .3 }],
    fruit: ['과일', '과일|딸기|사과(?!드|했|하|를 했)|레몬|오렌지|수박|귤|건강식|샐러드', { food: .4 }],
    drink: ['술 한잔', `맥주|와인|소주|칵테일|한잔|한 잔 ?했|건배|짠(?=$|[^가-힣])|혼술|회식|${one('술')}|술집|술자리`, { party: .4, friends: .3 }],
    friends: ['친구', '친구|우정|동창|동기들|우리들|같이 놀|다 같이|다같이|함께한|함께라|모임|수다|크루', { party: .3, drink: .2 }],
    party: ['파티', '파티|축제|페스티벌|신나는 밤|클럽', { celebrate: .5, friends: .4, music: .3 }],
    celebrate: ['축하', '축하|생일|기념일|졸업|합격|승진|새해|연말|올해도|카운트다운|불꽃놀이|풍선', { party: .5 }],
    music: ['음악', '음악|노래|콘서트|공연|기타 ?(?:치|연주)|피아노|밴드|플레이리스트|플리|이어폰|헤드폰|LP|엘피|재즈', {}],
    love: ['사랑', '사랑|연애|남친|여친|남자친구|여자친구|애인|커플|데이트|설레|결혼|웨딩|프로포즈|신혼|기념일', { flower: .4 }],
    family: ['가족', '가족|엄마|아빠|부모님|아이들|아기|육아|동생|할머니|할아버지', { home: .5 }],
    sea: ['바다', `바다|해변|해수욕|파도|제주|부산|강릉|속초|양양|해운대|서핑|${one('섬')}`, { sunset: .15 }],
    summer: ['여름', '여름|무더위|더위|더워|수영|물놀이|휴가', { sea: .7, fruit: .3 }],
    sunset: ['노을', '노을|석양|해질|해 질|일몰|저녁 ?하늘|퇴근길', { sky: .4 }],
    sunrise: ['아침 해', '일출|해돋이|해뜨|해 뜨|새벽|동틀', { sunset: .5, sky: .3 }],
    mountain: ['산', `등산|산행|정상에|한라산|북한산|설악산|지리산|하이킹|트레킹|산길|산책로|${one('산')}`, { forest: .4 }],
    forest: ['숲', `${one('숲')}|숲속|숲길|나무|자연|산림욕|초록|폭포`, { mountain: .4, lake: .3 }],
    lake: ['호수', '호수|강가|한강|물가|계곡|강변', { forest: .3, sunset: .2 }],
    road: ['드라이브', `드라이브|운전|로드 ?트립|국도|고속도로|자동차|캠핑카|${B}차 타고|차박`, { travel: .3 }],
    travel: ['여행', '여행|비행기|공항|출국|입국|캐리어|여권|해외|휴가|유럽|일본|도쿄|오사카|파리|떠나|배낭', { train: .2, road: .2 }],
    train: ['기차·지하철', '기차|지하철|전철|KTX|열차|기차역|플랫폼|출근|통근', { city: .3 }],
    city: ['도시', '도시|서울|빌딩|거리|골목|시내|강남|홍대|성수|산책|뉴욕', { citynight: .3 }],
    citynight: ['도시의 밤', '야경|네온|밤거리|밤산책|야근|막차|불빛', { city: .4, night: .4 }],
    night: ['밤', `${one('밤|오늘밤|한밤')}|밤늦|한밤중|밤하늘|새벽 ?감성|불면|잠이 안|잠 안`, { star: .4, citynight: .4 }],
    star: ['별과 달', `${B}별(?!로)${J}|${one('달')}|별빛|달빛|보름달|은하수|밤하늘|우주`, { night: .4 }],
    rain: ['비', `${one('비|장마')}|비오|비 ?내리|비 ?내린|비 ?맞|빗소리|빗방울|빗길|빗속|소나기|우산|장마`, { window: .3 }],
    snow: ['눈', `${one('첫눈|함박눈|눈사람|눈길')}|첫눈|${B}눈(?:이|도)? ?(?:오|온|와|왔|내리|내린|쌓|펑펑)|겨울|눈싸움|스키|보드 ?타|추워|추운|추위`, { xmas: .3 }],
    xmas: ['크리스마스', '크리스마스|성탄|산타|트리|캐럴|캐롤|연말', { snow: .5, candle: .3 }],
    autumn: ['가을', '가을|단풍|낙엽|은행잎|코스모스|쌀쌀', { forest: .3 }],
    flower: ['꽃', `${one('꽃')}|꽃길|꽃다발|꽃놀이|꽃구경|벚꽃|장미|튤립|해바라기|봄날|봄이|${one('봄')}|봄바람|개화`, { forest: .1 }],
    camp: ['캠핑', '캠핑|텐트|모닥불|불멍|캠프|차박|글램핑', { star: .3, forest: .3 }],
    book: ['책', `${one('책')}|독서|책방|서점|도서관|소설|에세이|읽고 있|책 ?읽`, { study: .3, window: .2 }],
    study: ['공부', '공부|시험|과제|수능|자격증|학교|강의|수업|개강|종강|중간고사|기말|대학|스터디|공시', { book: .5, work: .4, write: .4 }],
    work: ['일', '직장|회사|업무|야근|출근|퇴근|노트북|재택|프로젝트|개발|코딩|회의|사무실|마감|월요일|창업|사업', { study: .3, write: .3, cafe: .2 }],
    write: ['기록', '일기|다이어리|기록|메모|글쓰기|글을 쓰|편지|플래너|계획|목표|버킷리스트', { book: .3, work: .2 }],
    run: ['달리기', '러닝|달리기|달렸|달리는|마라톤|조깅|런데이|오런완|뛰었', { gym: .3, road: .2 }],
    gym: ['운동', '운동|헬스|오운완|웨이트|덤벨|근육|벌크|스쿼트|데드리프트|크로스핏|체력|땀', { run: .4 }],
    yoga: ['요가', '요가|필라테스|명상|스트레칭', { gym: .3 }],
    bike: ['자전거', '자전거|라이딩|따릉이|스케이트보드|보드 ?타', { road: .3, city: .2 }],
    ball: ['공놀이', '축구|농구|야구|풋살|배구|테니스|경기장|골대', { gym: .3 }],
    cat: ['고양이', '고양이|냥이|냥냥|야옹|집사|캣|길냥', {}],
    dog: ['강아지', `강아지|멍멍|댕댕|반려견|퍼그|리트리버|웰시코기|시바견|${one('개|우리 개')}`, {}],
    animal: ['동물', '동물|원숭이|알파카|다람쥐|부엉이|올빼미|염소|동물원|목장|양떼|판다', {}],
    bed: ['침대', '침대|이불|늦잠|낮잠|졸려|졸린|졸리|잠들|잠이|잠을|꿀잠|자고 싶|주말 ?아침|뒹굴|눕|누워', { home: .4, window: .2 }],
    home: ['집', `${one('집|우리집|내 방|내방|자취방')}|집콕|집순이|집돌이|자취|이사|인테리어|홈카페|소파|방 ?꾸미`, { plant: .4, bed: .3, candle: .3 }],
    plant: ['식물', '식물|화분|선인장|다육|식집사|정원|텃밭', { home: .3 }],
    window: ['창가', '창가|창문|창밖|햇살|햇빛', { home: .2 }],
    candle: ['촛불', '촛불|캔들|향초|조명', { home: .3 }],
    alone: ['혼자', '혼자|홀로|나 ?홀로|혼밥|혼술|혼영|혼카페|나만의 시간|솔로', {}],
    sky: ['하늘', '하늘|구름|맑은 날|맑음|날씨 ?(?:가 ?)?(?:좋|맑)', { sunset: .2 }],
    fog: ['안개', '안개|흐린|흐림|몽환', { forest: .3 }],
    camera: ['사진', '카메라|필름|출사|사진 ?찍|스냅|필카', {}],
    fight: ['싸움·도전', '싸우|싸움|맞서|도전|역경|이겨|버텨|버티|견디|견뎌|시련|고난|전쟁|용기|두려|강해|강한|한계|복싱|권투|격투', { gym: .5, hero: .6 }],
    hero: ['영웅·승리', '승리|성공|왕|리더|위대|영웅|정상|최고가|1등|1%|상남자|남자의|남자가|남자는|야망|전사|장군', { fight: .6, mountain: .3 }],
    think: ['철학·생각', '철학|명언|인생|진실|진리|생각|지혜|깨달|이유|의미|질문|결정|습관|운명|미래|선택|시간|기회|준비|스승|선생님|제자|가르침', { alone: .4, book: .3 }],
    fall: ['무너짐', '무너|실패|좌절|추락|포기|바닥|끝났|망했|잃고|잃었|넘어지|넘어져', { alone: .5, fight: .3 }],
    talk: ['대화', '대화|물었|말했|대답|조언|충고|친구가|형이|선배|후배', { friends: .5, drink: .3 }],
    money: ['돈', '돈|부자|월급|투자|주식|통장|가난|재테크|대출|도박|카드값', { hero: .2 }],
    fashion: ['패션', '패션|옷|코디|자켓|재킷|코트|청바지|니트|신발|운동화|스니커즈|모자|가방|오오티디|OOTD|핏이|데일리룩', { city: .3 }],
    minimal: ['여백', '심플|미니멀|여백|공지|안내|이벤트|단순', { sky: .2 }],
  };
  const MOODS = {
    calm: ['잔잔한', '잔잔|차분|고요|조용|평온|평화|여유|느긋|쉼|쉬는|휴식|힐링|멍때|멍 때|천천히'],
    cozy: ['포근한', '포근|아늑|따뜻|따듯|편안|소소|행복한 하루|온기|집콕'],
    happy: ['신나는', '신나|신난|즐거|즐겁|행복|최고|좋았|좋다|재밌|재미|기분 ?좋|기쁘|기쁨|웃음|설레|야호|드디어|불금'],
    funny: ['웃긴', 'ㅋㅋ|ㅎㅎ|웃긴|웃기|웃겨|웃프|개그|유머|어이없|황당|현타|짤|멍청|바보|월요병|월요일|텅장|망했|망함|실화|레전드|나야나|살짝 웃'],
    sad: ['쓸쓸한', '슬프|슬픈|눈물|울었|울고|외로|외롭|쓸쓸|그리워|그리운|그립|이별|헤어졌|헤어진|우울|공허|보고 ?싶|힘들|힘든|허전|상처'],
    romantic: ['설레는', '사랑|설레|로맨틱|데이트|고백|연인|두근'],
    free: ['자유로운', '자유|떠나|훌쩍|모험|도전|탈출|바람 ?쐬|시원'],
    tired: ['지친', '지친|지쳐|지쳤|피곤|피로|번아웃|졸려|졸린|졸리|야근|월요일|월요병|녹초|퇴근하고 ?싶|귀찮|힘들|방전|출근 ?싫'],
    hope: ['다짐하는', '다짐|시작|새해|목표|노력|성장|꿈을|꿈꾸|도전|할 수 있|화이팅|파이팅|포기하지|이겨|성공|열심히|응원|합격|갓생'],
    dreamy: ['몽환적인', '몽환|감성|추억|그 시절|꿈 ?같|신비|센치|새벽 ?감성|아련'],
    empty: ['공허한', '공허|허무|무감각|무기력|텅 ?빈|아무 ?느낌|아무것도 ?하기|이 기분|고독|외로'],
    strong: ['강한', '강해|강한|반드시|절대|멈추지|나아가|버텨|버티|이겨|독하|단단|묵묵|계속|끝까지|상남자|남자'],
    shock: ['충격받은', '충격|헐|헉|실화|뭐라고|미친|놀라|깜짝|소름|대박|경악|어떻게 이런|말이 돼|말이 되'],
    angry: ['화난', '화나|화가 ?나|빡치|빡쳐|짜증|분노|열받|킹받'],
    smug: ['비웃는', '비웃|한심|관상|편견|바보|어이없|그럴 줄|거봐|내가 뭐랬|웃기고|허세'],
    hush: ['쉿', '비밀|쉿|조용히|말하지 ?마|너만 모르|몰래'],
    chic: ['도시적인', '시크|힙한|힙하|쿨한|멋진|세련|트렌디|모던'],
  };
  const comp = o => Object.entries(o).map(([id, v]) => ({ id, name: v[0], re: new RegExp(v[1], 'gi'), near: v[2] || {} }));
  const S = comp(SCENES), M = comp(MOODS);
  const NAME = Object.fromEntries([...S, ...M].map(x => [x.id, x.name]));
  const isMood = id => id in MOODS;

  // 바로 뒤에 부정이 오면(카페 말고, 비는 안 오고) 그 말은 세지 않는다
  const NEG = /^[가-힣]{0,3} ?(?:말고|대신|빼고|없이|없는|없었|아니|안 ?[가-힣]|못 ?[가-힣])/;
  function read(text, off) {
    const t = ' ' + text.replace(/\s+/g, ' ') + ' ', found = [];
    for (const c of [...S, ...M]) {
      let n = 0, at = -1;
      for (const m of t.matchAll(c.re)) {
        if (!(isMood(c.id) ? /^[가-힣]{0,2}지[도는]? ?(?:않|못)/ : NEG).test(t.slice(m.index + m[0].length))) { n++; if (at < 0) at = m.index; }
      }
      if (n) found.push({ id: c.id, name: c.name, mood: isMood(c.id), n, at, w: 1 + Math.min(n - 1, 3) * .35 });
    }
    // 장면은 많이 나온 것부터, 같으면 먼저 나온 것부터. 긴 글이면 중심 장면 6개만
    const sc = found.filter(f => !f.mood).sort((a, b) => b.w - a.w || a.at - b.at).slice(0, 6);
    const md = found.filter(f => f.mood).sort((a, b) => b.w - a.w || a.at - b.at).slice(0, 3);
    return [...sc, ...md].filter(f => !(off && off.has(f.id)));
  }

  // 사진 p: {t: 장면들(앞이 중심), m: 분위기들, c: [밝기, 채도, 따뜻함] 0~1}
  function score(p, found) {
    let s = 0;
    const by = {};
    for (const f of found) {
      if (f.mood) { if (p.m.includes(f.id)) { by[f.id] = .45 * f.w; s += by[f.id]; } continue; }
      const i = p.t.indexOf(f.id);
      let v = i === 0 ? 1 : i > 0 ? .8 : 0;
      if (!v) { const near = S.find(x => x.id === f.id).near; for (const k of p.t) v = Math.max(v, (near[k] || 0) * .55); }
      if (v) { by[f.id] = v * f.w; s += by[f.id]; }
    }
    return { s, by };
  }
  const dist = (a, b) => Math.hypot((a[0] - b[0]) * 1.1, (a[1] - b[1]) * .7, (a[2] - b[2]) * 1.3);

  // 한 장씩 고른다: 글과 맞음 + 색이 앞 사진들과 비슷함 − 이미 고른 장면의 반복 − 방금 본 사진
  function pick(photos, found, n, o) {
    o = o || {};
    const seen = o.seen || new Map(), rnd = o.random || Math.random, ban = o.ban || new Set();
    const chosen = (o.keep || []).slice(), cover = {};
    const bias = o.bias || (() => 0);
    const pool = photos.filter(p => !ban.has(p.id)).map(p => Object.assign({ p }, score(p, found))).map(x => { x.s += bias(x.p); return x; });
    chosen.forEach(p => { const b = score(p, found).by; for (const k in b) cover[k] = (cover[k] || 0) + b[k]; });
    const total = found.length || 1;
    while (chosen.length < n) {
      let best = null, bv = -1e9;
      for (const x of pool) {
        if (chosen.includes(x.p)) continue;
        let v = 0;
        for (const k in x.by) v += x.by[k] / (1 + (cover[k] || 0) * (total > 1 ? .8 : 0));
        v += bias(x.p) + x.s * .35;
        if (chosen.length) {
          v -= .9 * chosen.reduce((a, c) => a + dist(c.c, x.p.c), 0) / chosen.length;
          if (chosen.some(c => c.g === x.p.g)) v -= .5;       // 거의 같은 피사체
        }
        v -= seen.get(x.p.id) || 0;
        v += rnd() * .45;
        if (v > bv) { bv = v; best = x; }
      }
      if (!best) break;
      chosen.push(best.p);
      for (const k in best.by) cover[k] = (cover[k] || 0) + best.by[k];
    }
    return chosen;
  }

  // 한 장 바꾸기 후보: 글과 맞고 나머지 사진들과 색이 어울리는 순서
  function others(photos, found, set, idx, n, bias) {
    const rest = set.filter((_, i) => i !== idx), cur = set[idx];
    return photos.filter(p => !set.includes(p)).map(p => {
      let v = score(p, found).s + (bias ? bias(p) : 0);
      v += p.t.some(k => (cur ? cur.t : []).includes(k)) ? .5 : 0;
      if (rest.length) v -= .8 * rest.reduce((a, c) => a + dist(c.c, p.c), 0) / rest.length;
      return { p, v };
    }).sort((a, b) => b.v - a.v).slice(0, n).map(x => x.p);
  }
  // ---- 그림 갈래: 많이 쓰이는 사진·짤 서비스가 나누는 방식(주제 + 반응·표정 + 느낌)을 우리 꼬리표로 옮긴 것 ----
  const has = (...k) => p => p.t.some(x => k.includes(x)), real = f => p => p.k !== 'comic' && p.k !== 'art' && f(p);
  const KINDS = [
    ['', '골고루', () => true], ['photo', '요즘', p => p.k === 'photo'], ['face', '표정', p => p.face], ['fun', '웃긴', p => p.fun], ['alone', '혼자', real(has('alone'))], ['dark', '어두운', p => p.c[0] < .27],
    ['move', '운동·도전', real(has('gym', 'run', 'fight'))], ['us', '친구·사랑', real(has('friends', 'love', 'party', 'family'))], ['animal', '동물', has('cat', 'dog', 'animal')], ['city', '도시', real(has('city', 'citynight', 'train'))], ['trip', '여행·자연', real(has('travel', 'sea', 'mountain', 'sky', 'forest', 'sunrise'))],
    ['fashion', '패션', p => p.t.includes('fashion')], ['work', '일·돈', real(has('work', 'money', 'study'))], ['daily', '일상', real(has('bed', 'home', 'cafe', 'cook', 'window', 'write', 'book'))], ['bg', '배경', p => p.k === 'bg'],
    ['food', '음식', real(has('food', 'dessert', 'cafe', 'drink', 'cook'))], ['space', '우주', has('star')], ['old', '고전', p => p.k === 'old' || p.k === 'film'], ['art', '명화', p => p.k === 'art'], ['comic', '옛 만화', p => p.k === 'comic'],
  ];
  // ---- 추천: 글의 느낌 → 글씨체와 틀, 사진 수·모양 → 배치 ----
  const TONE = {
    soft: ['sad', 'empty', 'calm', 'dreamy', 'romantic', 'love', 'alone', 'night', 'rain', 'snow'], fun: ['funny', 'shock', 'angry', 'smug', 'happy', 'party', 'hush'],
    strong: ['strong', 'hope', 'fight', 'hero', 'gym', 'run'], think: ['think', 'book', 'talk', 'fall'], warm: ['cozy', 'family', 'cat', 'dog', 'home', 'write', 'friends', 'dessert'],
  };
  const FACE = {
    soft: ['batang', 'song', 'hahm', 'dodum'], fun: ['jua', 'dohyeon', 'dot', 'bagel', 'gaegu'], strong: ['fat', 'sans', 'dohyeon', 'brush'],
    think: ['serif', 'hahm', 'song', 'batang'], warm: ['gaegu', 'dodum', 'pen', 'jua'], info: ['sans', 'dohyeon', 'fat', 'hahm'],
  };
  const NAMES = { soft: '감성', fun: '재미', strong: '힘', think: '생각', warm: '포근함', info: '정보' };
  const FIT = {
    check: { info: 1.9, warm: .7 }, steps: { info: 1.9, strong: 1 }, table: { info: 1.6, fun: 1.4 }, stat: { info: 1.3, strong: 1.2, fun: .8 }, receipt: { fun: 1.6 }, search: { fun: 1.5, think: .5 }, dict: { think: 1.4, fun: 1.2, soft: .7 }, mag: { info: 1.1, strong: 1.2, soft: .8, fun: .8 }, versus: { fun: 1.8 }, type: { strong: 1.8, fun: 1, think: .7 }, bingo: { fun: 2 }, chart: { fun: 2, info: 1 },
    scrap: { warm: 1.5, soft: .8 }, memo: { think: 1, warm: .6, info: .5 }, slash: { fun: 1.1, info: 1.2 }, item: { info: 1.8, warm: .5 }, side: { fun: 1.3, info: 1 }, frame: { info: .8, think: .8, warm: .7, soft: .5 },
    soft: { soft: 2, warm: 1.2, think: .8 }, dark: { soft: 1.3, strong: 1.3, think: 1 }, quote: { think: 1.8, strong: 1.2 }, joke: { fun: 2 }, face: { fun: 1.5 }, strips: { fun: 1.1 }, news: { fun: 1 },
    say: { fun: 1.2, warm: 1, info: .9 }, poster: { strong: 1.6, info: .6 }, bar: { info: 1.4, strong: .8 }, cover: { info: 1.5, strong: .7 }, topset: { info: 1.3, think: .8, warm: .6 }, inset: { fun: 1.3 }, trio: { info: .7, warm: .8 }, bands: { warm: .5, fun: .5 },
    stagger: { soft: .9, warm: .9 }, pair: { warm: 1.1, info: .4 }, four: { warm: .5, info: .5 }, noti: { strong: .8, warm: .5 }, title: { strong: 1.1, info: .5 }, mark: { think: .8, info: .7 }, duo: { info: .9, fun: .5 }, list: { info: .5 }, post: { think: .6 }, two: { fun: .5 }, page: { info: .5 },
  };
  function tone(text) {
    const f = read(text), v = {};
    for (const k in TONE) v[k] = f.reduce((a, x) => a + (TONE[k].includes(x.id) ? x.w * (x.mood ? 1.2 : .8) : 0), 0);
    v.info = .6 + (/방법|정리|모음|추천|이유|가지|총정리|꿀팁|하는 법|\d+(?:원|개|곳|일|분|위)/.test(text) ? 1.6 : 0);
    return Object.entries(v).sort((a, b) => b[1] - a[1]);
  }
  // 긴 글에는 손글씨·붓처럼 읽기 힘든 글씨체를 권하지 않는다
  function faces(text) {
    const [a, b] = tone(text), long = text.length > 60, hard = ['pen', 'brush', 'dokdo', 'bagel', 'fat', 'bw'];
    return { why: NAMES[a[0]], list: [...new Set([...FACE[a[0]], ...(b[1] > .8 ? FACE[b[0]] : [])])].filter(x => !long || !hard.includes(x)).slice(0, 3) };
  }
  // 사진이 칸에 들어갈 때 얼마나 잘리나 (0 = 안 잘림)
  const crop = (p, [, , w, h]) => Math.abs(Math.log(((p.w || 4) / (p.h || 5)) / (w / h)));
  function arrange(ps, cells) {
    if (ps.length < 2 || ps.length !== cells.length) return ps;
    let best = ps, bv = Infinity;
    (function go(left, got, v) { if (v >= bv - 1e-6) return; if (!left.length) { bv = v; best = got; return; } left.forEach((p, i) => go(left.filter((_, k) => k !== i), [...got, p], v + crop(p, cells[got.length]))); })(ps, [], 0);
    return best;
  }
  // 배치 점수: 글 느낌 + 내 사진 수와 칸 수가 맞는지 + 덜 잘리는지
  function layout(id, n, cells, text, own) {
    if (n) n = cells.length; const t = tone(text), f = FIT[id] || {}; let v = t.reduce((a, [k, x]) => a + (f[k] || 0) * Math.min(x, 2), 0);
    if (own && own.length) {
      const have = Math.min(own.length, 4); v = v * .5 + (n === have ? 3 : n ? 1.6 - Math.abs(n - have) : -3);
      if (n && n <= own.length) { const use = arrange(own.slice(0, n), cells); v -= 1.1 * use.reduce((a, p, i) => a + crop(p, cells[i]), 0) / n; }
    }
    return v;
  }
  root.Match = { KINDS, faces, arrange, layout, read, pick, others, score, NAME, isMood, scenes: Object.keys(SCENES), moods: Object.keys(MOODS) };
})(typeof window !== 'undefined' ? window : globalThis);
