// 카드 틀: 글과 그림으로 1080×1350 게시물을 그린다. 전부 이 기기의 canvas에서 계산한다.
(function () {
  const W = 1080, H = 1350;
  const SANS = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif', SERIF = '"Nanum Myeongjo", AppleMyungjo, "Noto Serif KR", serif', FAT = '"Black Han Sans", "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  const FONTS = { sans: `700 40px ${SANS}`, serif: `700 40px ${SERIF}`, fat: `400 40px ${FAT}` };

  const bare = t => t.replace(/\*([^*\n]+)\*/g, '$1');
  function wrap(g0, text, max) {
    const g = { measureText: t => g0.measureText(t.replace(/\*/g, '')) }, out = [];
    text = text.replace(/\*([^*\n]+)\*/g, (_, x) => x.split(' ').map(w => `*${w}*`).join(' '));
    for (const raw of text.split('\n')) {
      let line = '';
      for (const word of raw.split(' ')) {
        let t = line ? line + ' ' + word : word;
        if (g.measureText(t).width <= max || !t) { line = t; continue; }
        if (line) out.push(line);
        line = word;
        while (g.measureText(line).width > max) { let k = line.length - 1; while (k > 1 && g.measureText(line.slice(0, k)).width > max) k--; out.push(line.slice(0, k)); line = line.slice(k); }
      }
      out.push(line);
    }
    return out;
  }
  // 상자 안에 들어가는 가장 큰 크기로 (hi부터 줄여 간다)
  function fit(g, text, o) {
    let size = o.size, lines;
    for (;;) {
      g.font = `${o.weight || 700} ${size}px ${o.face || SANS}`; lines = wrap(g, text, o.w);
      if (lines.length * size * (o.lh || 1.5) <= o.h || size <= 20) break;
      size -= 2;
    }
    return { size, lines, height: lines.length * size * (o.lh || 1.5) };
  }
  // y: 상자 기준점, at: top | mid | bot
  // 별표로 감싼 말은 강조색으로 이어 쓴다
  function pieces(g, l, o, f, y) {
    let x = o.align === 'left' ? o.x : o.x - g.measureText(bare(l)).width / 2; const hi = o.accent || (/^#(111|2b251d|17181a|555)/.test(o.color || '') ? '#d6342c' : '#ffe45c'); g.textAlign = 'left';
    if (o.box) { const w = g.measureText(bare(l)).width, p = f.size * .24; g.fillStyle = o.box; g.fillRect(x - p, y - f.size * .66, w + p * 2, f.size * 1.32); }
    for (const s of l.split(/(\*[^*]+\*)/).filter(Boolean)) { const t = bare(s); g.fillStyle = s !== t ? (o.box ? '#d6342c' : hi) : o.color || '#fff'; if (o.stroke) { g.lineJoin = 'round'; g.lineWidth = f.size * o.stroke; g.strokeStyle = o.strokeColor || '#000'; g.strokeText(t, x, y); } if (o.glow) { g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = f.size * .35 * (g.getTransform().a || 1); } g.fillText(t, x, y); g.shadowBlur = 0; x += g.measureText(t).width; }
    g.textAlign = o.align || 'center'; g.fillStyle = o.color || '#fff';
  }
  // tx: 사용자가 고른 글씨체·글자색과 끌어 옮긴 거리. box: 이번에 그린 글이 차지한 높이(끌기 판정용)
  const BOX = { '#fff': '#fff', '#ffe45c': '#ffe45c', '#ff4b3e': '#ff4b3e', '#111': '#fff' };
  let tx = {}, box = null;
  function write(g, text, o) {
    if (!text) return { top: o.y, bottom: o.y };
    if (!o.keep && !o.fix && tx.deco === 'box') o = { ...o, box: BOX[tx.color] || '#ffe45c', lh: Math.max(1.45, o.lh || 1.5), glow: false, stroke: 0, color: tx.color === '#ff4b3e' ? '#fff' : '#111' };
    else if (!o.keep) o = { ...o, ...(tx.face ? { face: tx.face, weight: tx.face === FAT ? 400 : o.weight } : {}), ...(tx.color && !o.fix ? { color: tx.color, strokeColor: tx.color === '#111' ? '#fff' : '#000', glow: o.glow && tx.color !== '#111' } : {}) };
    const f = fit(g, text, o), lh = f.size * (o.lh || 1.5);
    const top = o.at === 'top' ? o.y : o.at === 'bot' ? o.y - f.height : o.y - f.height / 2;
    g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.fillStyle = o.color || '#fff';
    box = box ? [Math.min(box[0], top), Math.max(box[1], top + f.height)] : [top, top + f.height]; g.save(); g.translate(tx.dx || 0, tx.dy || 0);
    f.lines.forEach((l, i) => {
      if (/\*[^*]+\*/.test(l)) { pieces(g, l, o, f, top + lh * (i + .5)); return; }
      const y = top + lh * (i + .5);
      if (o.box && !o.keep) { const w = g.measureText(l).width, x = o.align === 'left' ? o.x : o.x - w / 2, p = f.size * .24; if (l) { g.fillStyle = o.box; g.fillRect(x - p, y - f.size * .66, w + p * 2, f.size * 1.32); } g.fillStyle = o.color; g.fillText(l, o.x, y); return; }
      if (o.stroke) { g.lineJoin = 'round'; g.lineWidth = f.size * o.stroke; g.strokeStyle = o.strokeColor || '#000'; g.strokeText(l, o.x, y); }
      if (o.glow) { g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = f.size * .35 * (g.getTransform().a || 1); }
      g.fillText(l, o.x, y); g.shadowBlur = 0; g.shadowColor = 'transparent';
    }); g.restore();
    return { top, bottom: top + f.height, size: f.size };
  }
  function pic(g, im, x, y, w, h, o) {
    o = o || {};
    g.fillStyle = '#111'; g.fillRect(x, y, w, h);
    if (im) {
      const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.max(w / iw, h / ih) * (o.z || 1), sw = w / k, sh = h / k;
      const fx = (o.fx ?? 50) / 100, fy = (o.fy ?? 50) / 100;
      const sx = Math.min(Math.max(iw * fx - sw / 2, 0), iw - sw), sy = Math.min(Math.max(ih * fy - sh / 2, 0), ih - sh);
      g.drawImage(im, sx, sy, sw, sh, x, y, w, h);
      // ctx.filter는 사파리에서 안 되므로 색 섞기로 흑백을 만든다
      if (o.tone === 'film' || o.tone === 'flash') tone(g, x, y, w, h, o.tone);
      if (o.tone === 'gray') { g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(x, y, w, h); g.restore(); }
    }
    if (o.dim) { g.fillStyle = `rgba(0,0,0,${o.dim})`; g.fillRect(x, y, w, h); }
  }
  // 필름: 노르스름하고 검정이 살짝 뜬 색 + 알갱이 / 디카: 가운데가 번쩍하고 둘레가 어두운 플래시
  let grainTile;
  function tone(g, x, y, w, h, kind) {
    if (!grainTile) { grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 256; const p = grainTile.getContext('2d'), d = p.createImageData(256, 256); let s = 11; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; d.data[i] = d.data[i + 1] = d.data[i + 2] = 128 + (s / 2147483647 - .5) * 150; d.data[i + 3] = 255; } p.putImageData(d, 0, 0); }
    const fill = (op, a, st) => { g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = st; g.fillRect(x, y, w, h); };
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (kind === 'film') { fill('saturation', .25, '#808080'); fill('soft-light', .5, '#ffae5e'); fill('lighten', 1, '#262026'); fill('multiply', .35, '#ffe9c9'); }
    else { const v = g.createRadialGradient(x + w / 2, y + h * .42, 0, x + w / 2, y + h * .45, Math.hypot(w, h) * .56); v.addColorStop(0, '#fff'); v.addColorStop(.45, '#9a9a9a'); v.addColorStop(1, '#111'); fill('soft-light', .85, v); fill('overlay', .12, '#5f86ff'); }
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = kind === 'film' ? .32 : .16; for (let a = x; a < x + w; a += 512) for (let b = y; b < y + h; b += 512) g.drawImage(grainTile, a, b, 512, 512);
    g.restore();
  }
  // 잡지식 머리줄: 이름 — 가는 선 — 쪽수
  function head(g, o, color) {
    g.save(); g.fillStyle = color; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `900 36px ${SANS}`; let x = 80; if (o.name) { g.fillText(o.name, 80, 84); x = 80 + g.measureText(o.name).width + 26; }
    const page = o.total > 1 ? `${o.i + 1}/${o.total}` : ''; g.font = `500 28px ${SANS}`; const pw = page ? g.measureText(page).width : 0; if (page) { g.textAlign = 'right'; g.fillText(page, 1000, 84); }
    g.globalAlpha = .55; g.fillRect(x, 83, 1000 - pw - (page ? 26 : 0) - x, 2); g.restore();
  }
  const floor = g => { const s = g.createLinearGradient(0, 620, 0, H); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = s; g.fillRect(0, 620, W, H - 620); };
  const rows = t => t.trim().split('\n').map(x => x.trim()).filter(Boolean);
  let paperTile;
  function paper(g) {
    if (!paperTile) {
      const c = paperTile = document.createElement('canvas'); c.width = 270; c.height = 338; const p = c.getContext('2d'), d = p.createImageData(270, 338);
      let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < d.data.length; i += 4) { const n = (r() - .5) * 26 + (r() > .985 ? -16 : 0); d.data[i] = 206 + n; d.data[i + 1] = 198 + n; d.data[i + 2] = 184 + n; d.data[i + 3] = 255; }
      p.putImageData(d, 0, 0);
    }
    g.imageSmoothingEnabled = true; g.drawImage(paperTile, 0, 0, W, H);
    const v = g.createRadialGradient(W * .4, H * .35, 200, W / 2, H / 2, 950); v.addColorStop(0, 'rgba(255,250,238,.28)'); v.addColorStop(1, 'rgba(60,45,25,.24)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  function bubble(g, text, cy, tail, k) {
    if (!text) return;
    const f = fit(g, text, { w: 620, h: 190, size: 62 * k, lh: 1.35 }), tw = Math.max(...f.lines.map(l => g.measureText(bare(l)).width));
    const rx = Math.min(480, Math.max(230, tw / 2 * 1.32 + 40)), ry = Math.min(180, Math.max(110, f.height / 2 * 1.35 + 34));
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(W / 2, cy, rx, ry, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(W / 2 - 26, cy + tail * (ry - 14)); g.lineTo(W / 2 + 6, cy + tail * (ry + 74)); g.lineTo(W / 2 + 28, cy + tail * (ry - 14)); g.fill();
    write(g, text, { x: W / 2, y: cy, w: 620, h: 190, size: 62 * k, lh: 1.35, color: '#111', fix: true });
  }
  const AT = { top: [200, 'top'], mid: [H / 2, 'mid'], bot: [H - 230, 'bot'] };
  const SIZE = { s: .78, m: 1, l: 1.3 };
  const sign = (g, o, y, color, face) => { if (o.name) { g.font = `500 28px ${face || SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(o.name, W / 2, y); } };
  // 마지막 줄이 '- 이름'이면 말한 사람으로 따로 작게 쓴다
  function byline(text) { const l = text.trim().split('\n'), m = l.length > 1 && /^[-–—]\s*(.+)$/.exec(l[l.length - 1].trim()); return m ? { body: l.slice(0, -1).join('\n').trim(), by: m[1] } : { body: text.trim(), by: '' }; }
  // 두 사람·두 칸·말풍선 틀: 빈 줄 → 줄 → 문장 순서로 둘로 나눈다
  function halves(text) {
    const t = text.trim();
    for (const re of [/\n\s*\n/, /\n/, /(?<=[.?!…])\s+/]) { const p = t.split(re).map(x => x.trim()).filter(Boolean); if (p.length > 1) { const k = re.source === '\\n' ? Math.ceil(p.length / 2) : 1; const j = re.source.includes('?<=') ? ' ' : '\n'; return [p.slice(0, k).join(j), p.slice(k).join(j)]; } }
    return [t, ''];
  }
  const label = t => { const m = /^([^:\n]{1,12}):\s*([\s\S]+)$/.exec(t); return m ? [m[1], m[2]] : ['', t]; };

  const T = {
    cover: { name: '표지 + 소개 장', n: 2, dim: .06, multi: true, sample: '이번 주 리뷰\n막 입기 좋은\n자켓 어때?\n\n클래식 자켓\n베이지 · 면 100% *핏이 예쁨*\n어디에나 걸치기 좋은 자켓.\n봄가을 내내 손이 가요.',
      draw(g, im, o) { if (o.i > 0) return T.page.draw(g, im, o); pic(g, im[0], 0, 0, W, H, o.p(0)); floor(g); const top = g.createLinearGradient(0, 0, 0, 200); top.addColorStop(0, 'rgba(0,0,0,.45)'); top.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = top; g.fillRect(0, 0, W, 200); head(g, o, '#fff');
        const l = rows(o.text), tag = l.length > 2 ? l.shift() : ''; if (l.length > 1 && !/\*/.test(o.text)) l[l.length - 1] = `*${l[l.length - 1]}*`; const base = { top: 560, mid: 860, bot: 1220 }[o.pos || 'bot'];
        const r = write(g, l.join('\n'), { x: 80, y: base, at: 'bot', w: 920, h: 470, size: 98 * o.k, weight: 900, align: 'left', lh: 1.2, glow: true }); if (tag) write(g, `|  ${tag}  |`, { x: 82, y: r.top - 14, at: 'bot', w: 900, h: 60, size: 38, weight: 400, align: 'left', lh: 1.3, glow: true }); } },
    page: { name: '소개 장', n: 2, dim: 0, light: true, sample: '클래식 자켓\n베이지 · 면 100% *핏이 예쁨*\n어디에나 걸치기 좋은 자켓.\n봄가을 내내 손이 가요.',
      draw(g, im, o) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); head(g, o, '#17181a'); const l = rows(o.text), t = l.shift() || '', sub = l.length > 1 ? l.shift() : '', dark = { color: '#111', fix: true, align: 'left' };
        const num = String(o.total > 1 ? o.i : 1).padStart(2, '0') + '.'; write(g, num, { x: 60, y: 210, w: 200, h: 120, size: 96, weight: 900, ...dark }); write(g, t, { x: 270, y: sub ? 178 : 210, w: 740, h: 110, size: 56 * o.k, weight: 900, lh: 1.2, ...dark }); write(g, sub, { x: 270, y: 254, w: 740, h: 80, size: 34 * o.k, weight: 500, lh: 1.25, ...dark, color: '#555' });
        pic(g, im[0], 40, 330, 490, 650, o.p(0)); pic(g, im[1], 550, 330, 490, 650, o.p(1)); g.fillStyle = '#17181a'; g.fillRect(40, 1014, 1000, 3); write(g, l.join('\n'), { x: 62, y: 1046, at: 'top', w: 956, h: 260, size: 40 * o.k, weight: 500, lh: 1.55, ...dark }); } },
    joke: { name: '제목 + 한마디', n: 1, dim: .08, sample: '힘들게 구한\n운동 습관들.\n:3일 됐음.',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); floor(g); const l = rows(o.text), sub = l.length > 1 ? l.pop() : '', base = { top: 480, mid: 800, bot: sub ? 1120 : 1210 }[o.pos || 'bot'];
        const r = write(g, l.join('\n'), { x: 90, y: base, at: 'bot', w: 900, h: 480, size: 116 * o.k, face: FAT, weight: 400, align: 'left', lh: 1.14, stroke: .07 });
        if (sub) { const f = fit(g, sub, { w: 860, h: 130, size: 54 * o.k, weight: 500, lh: 1.3 }); const w = Math.max(...f.lines.map(x => g.measureText(bare(x)).width)); g.fillStyle = 'rgba(0,0,0,.78)'; g.beginPath(); g.roundRect(90 + (tx.dx || 0), r.bottom + 14 + (tx.dy || 0), w + 36, f.height + 14, 12); g.fill(); write(g, sub, { x: 108, y: r.bottom + 21, at: 'top', w: 860, h: 130, size: 54 * o.k, weight: 500, align: 'left', lh: 1.3, keep: true }); } sign(g, o, H - 50, 'rgba(255,255,255,.8)'); } },
    dark: { name: '흑백 사진 한 줄', n: 1, dim: .55, gray: true, multi: true, sample: '아무도 안 보는 날에도\n나는 나를 보고 있다',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'mid']; pic(g, im[0], 0, 0, W, H, o.p(0)); const r = write(g, body, { x: W / 2, y, at, w: 880, h: 760, size: 54 * o.k, face: SERIF, lh: 1.6, glow: true }); if (by) write(g, by, { x: W / 2, y: r.bottom + 30, at: 'top', w: 800, h: 60, size: 34, weight: 500, glow: true }); sign(g, o, H - 90, 'rgba(255,255,255,.8)'); } },
    quote: { name: '명화와 명언', n: 1, dim: .58, multi: true, sample: '준비한 사람 앞에서만\n기회는 얼굴을 드러낸다',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'mid']; pic(g, im[0], 0, 0, W, H, o.p(0)); const q = /^["“]/.test(body) ? body : `“${body}”`; const r = write(g, q, { x: W / 2, y, at, w: 880, h: 760, size: 62 * o.k, face: SERIF, lh: 1.6, glow: true }); if (by) write(g, '— ' + by, { x: W / 2, y: r.bottom + 34, at: 'top', w: 800, h: 60, size: 38, face: SERIF, color: '#e8e4dc', glow: true }); sign(g, o, H - 90, 'rgba(255,255,255,.7)', SERIF); } },
    title: { name: '표지 제목', n: 1, dim: .42, gray: true, sample: '“운동보다 먼저”\n체력이 되는 습관 5',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const l = o.text.trim().split('\n'), a = l.length > 1 ? l[0] : '', b = l.length > 1 ? l.slice(1).join('\n') : l[0]; const pos = o.pos || 'bot', base = pos === 'top' ? 420 : pos === 'mid' ? 760 : H - 190;
        const r = write(g, b, { x: 80, y: base, at: 'bot', w: 920, h: 420, size: 92 * o.k, weight: 900, align: 'left', lh: 1.25, glow: true }); write(g, a, { x: 80, y: r.top - 8, at: 'bot', w: 920, h: 160, size: 58 * o.k, align: 'left', lh: 1.3, glow: true });
        if (o.name) { g.font = `500 28px ${SANS}`; g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(o.name, 82, r.bottom + 36); } } },
    noti: { name: '알림창', n: 1, dim: .18, gray: true, sample: '미래의 나: 멈추지 마. 거의 다 왔어.',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const [who, body] = label(o.text.trim()), y0 = { top: 200, mid: 560, bot: 1020 }[o.pos || 'mid'], from = who || '나';
        const f = fit(g, body, { w: 660, h: 260, size: 42 * o.k, weight: 500, lh: 1.35 }), h = Math.max(176, f.height + 112);
        g.save(); g.translate(tx.dx || 0, tx.dy || 0); const mv = tx; tx = {}; g.fillStyle = 'rgba(58,58,60,.92)'; g.beginPath(); g.roundRect(70, y0, 940, h, 66); g.fill();
        g.fillStyle = '#8e8e93'; g.beginPath(); g.arc(166, y0 + h / 2, 56, 0, 7); g.fill(); write(g, [...from][0], { x: 166, y: y0 + h / 2 + 2, w: 110, h: 90, size: 52, weight: 500, keep: true });
        write(g, from, { x: 254, y: y0 + 28, at: 'top', w: 560, h: 60, size: 42, align: 'left', lh: 1.3, keep: true }); g.font = `400 30px ${SANS}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#c7c7cc'; g.fillText('지금', 964, y0 + 56);
        write(g, body, { x: 254, y: y0 + 86, at: 'top', w: 660, h: 260, size: 42 * o.k, weight: 500, align: 'left', lh: 1.35, color: '#f2f2f7', keep: true }); tx = mv; g.restore(); box = [y0, y0 + h]; sign(g, o, H - 80, 'rgba(255,255,255,.8)'); } },
    mark: { name: '형광펜 글', n: 1, dim: .15, deco: 'box', multi: true, sample: '남들 쉴 때 하는 게\n결국 차이가 된다',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'bot']; pic(g, im[0], 0, 0, W, H, o.p(0)); const r = write(g, body, { x: 90, y, at, w: 860, h: 700, size: 70 * o.k, weight: 900, align: 'left', lh: 1.45 }); if (by) write(g, by, { x: 90, y: r.bottom + 24, at: 'top', w: 800, h: 60, size: 34, align: 'left' }); sign(g, o, H - 70, 'rgba(255,255,255,.9)'); } },
    post: { name: '글 카드', n: 1, dim: .35, sample: '요즘 깨달은 것.\n\n바쁜 사람은 시간이 없는 게 아니라 순서가 없는 거였다.',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const f = fit(g, o.text.trim(), { w: 760, h: 820, size: 46 * o.k, weight: 500, lh: 1.5, face: tx.face }), h = f.height + 250, y0 = Math.max(60, { top: 110, mid: (H - h) / 2, bot: H - h - 110 }[o.pos || 'mid']), n = o.name || '나';
        g.save(); g.translate(tx.dx || 0, tx.dy || 0); const mv = tx; tx = {}; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(90, y0, 900, h, 36); g.fill(); g.fillStyle = '#17181a'; g.beginPath(); g.arc(196, y0 + 112, 46, 0, 7); g.fill();
        write(g, [...n.replace(/^@/, '')][0] || '나', { x: 196, y: y0 + 114, w: 80, h: 80, size: 42, keep: true }); write(g, n, { x: 266, y: y0 + 112, w: 640, h: 70, size: 38, align: 'left', color: '#111', keep: true });
        write(g, o.text.trim(), { x: 152, y: y0 + 186, at: 'top', w: 760, h: 820, size: 46 * o.k, weight: 500, face: mv.face, align: 'left', lh: 1.5, color: '#111', keep: true }); tx = mv; g.restore(); box = [y0, y0 + h]; } },
    list: { name: '번호 정리', n: 1, dim: .68, gray: true, sample: '하루가 바뀌는 순서\n일어나면 물 한 잔\n폰보다 창문 먼저\n제일 싫은 일부터\n10분만 걷기',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const l = o.text.trim().split('\n').map(x => x.trim()).filter(Boolean), [t, ...r] = l.length > 1 ? l : ['', ...l], rest = r.slice(0, 9), row = Math.min(190, 900 / rest.length), size = Math.min(54 * o.k, row * .42), y0 = 190;
        write(g, t, { x: 90, y: y0, w: 900, h: 190, size: 78 * o.k, weight: 900, align: 'left', lh: 1.25 }); rest.forEach((x, i) => { const y = 330 + row * (i + .5); write(g, String(i + 1), { x: 90, y, w: 80, h: 90, size: size * 1.25, face: FAT, weight: 400, align: 'left', color: '#ffe45c', keep: true }); write(g, x.replace(/^(\d+[.)]|[-•·])\s*/, ''), { x: 180, y, w: 810, h: row * .92, size, align: 'left', lh: 1.3 }); }); sign(g, o, H - 50, 'rgba(255,255,255,.8)'); } },
    black: { name: '검은 바탕', n: 0, multi: true, sample: '오늘도.\n그냥.\n한다.',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'mid']; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const r = write(g, body, { x: W / 2, y, at, w: 820, h: 860, size: 44 * o.k, weight: 400, lh: 1.65, color: '#f2f2f2' }); if (by) write(g, by, { x: W / 2, y: r.bottom + 30, at: 'top', w: 800, h: 50, size: 30, weight: 400, color: '#a5a5a5' }); sign(g, o, H - 100, '#d0d0d0'); } },
    paper: { name: '종이', n: 0, multi: true, sample: '습관은 조용히 쌓이고\n결과는 한꺼번에 온다',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'mid']; paper(g); const r = write(g, /^["“]/.test(body) ? body : `“${body}”`, { x: 120, y, at, w: 840, h: 860, size: 54 * o.k, face: SERIF, align: 'left', lh: 1.75, color: '#2b251d' }); if (by) write(g, '- ' + by, { x: 160, y: r.bottom + 60, at: 'top', w: 760, h: 50, size: 36, face: SERIF, align: 'left', color: '#4b4337' }); sign(g, o, H - 100, '#5b5245', SERIF); } },
    four: { name: '네 칸', n: 4, dim: .25, gray: true, sample: '운동',
      draw(g, im, o) { for (let i = 0; i < 4; i++) pic(g, im[i], (i % 2) * 541, (i >> 1) * 676, 539, 674, o.p(i)); write(g, o.text, { x: W / 2, y: H / 2, w: 940, h: 420, size: 96 * o.k, weight: 900, lh: 1.25, stroke: .16 }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    face: { name: '말풍선 짤', n: 1, dim: 0, halves: true, sample: '월요일이 온다고?\n\n벌써 왔는데요',
      draw(g, im, o) { const [a, b] = halves(o.text); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        if (b) { pic(g, im[0], 0, 330, W, 690, o.p(0)); bubble(g, a, 190, 1, o.k); bubble(g, b, 1160, -1, o.k); }
        else { pic(g, im[0], 0, 0, W, H, o.p(0)); write(g, a, { x: W / 2, y: H - 90, at: 'bot', w: 980, h: 420, size: 100 * o.k, face: FAT, weight: 400, lh: 1.2, stroke: .2 }); }
        if (o.name) { g.font = `500 24px ${SANS}`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(o.name, W - 60, H - 36); } } },
    talk: { name: '두 사람 대화', n: 1, dim: .12, halves: true, sample: '다들 저보다\n빨리 가요\n\n결승선이\n다를 뿐이다',
      draw(g, im, o) { const [a, b] = halves(o.text); pic(g, im[0], 0, 0, W, H, o.p(0)); const s = g.createLinearGradient(0, 0, 0, 620); s.addColorStop(0, 'rgba(0,0,0,.82)'); s.addColorStop(.6, 'rgba(0,0,0,.6)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, W, 620);
        write(g, a, { x: 280, y: 110, at: 'top', w: 430, h: 350, size: 48 * o.k, glow: true }); write(g, b, { x: 800, y: 190, at: 'top', w: 430, h: 350, size: 48 * o.k, glow: true }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    two: { name: '위아래 두 칸', n: 2, dim: .25, gray: true, halves: true, sample: '보통 사람: 내일부터 한다\n\n되는 사람: 어제부터 했다',
      draw(g, im, o) { halves(o.text).forEach((t, i) => { const y = i * 677, [l, b] = label(t); pic(g, im[i], 0, y, W, 673, o.p(i)); const s = g.createLinearGradient(0, y + 380, 0, y + 673); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = s; g.fillRect(0, y + 380, W, 293);
        if (l) { write(g, l, { x: 60, y: y + 26, at: 'top', w: 900, h: 90, size: 58, face: FAT, weight: 400, align: 'left', lh: 1.2, color: '#ffe45c', stroke: .18, fix: true }); write(g, b, { x: W / 2, y: y + 636, at: 'bot', w: 960, h: 260, size: 58 * o.k, lh: 1.35, stroke: .14 }); }
        else write(g, b, { x: W / 2, y: y + 370, w: 940, h: 300, size: 58 * o.k, face: SERIF, lh: 1.5, glow: true }); }); if (o.name) { g.font = `500 26px ${SANS}`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(o.name, W - 60, 50); } } },
  };
  function draw(canvas, id, images, o, scale) {
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    const g = canvas.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, 0); g.imageSmoothingQuality = 'high';
    const dim = o.dim ?? T[id].dim ?? 0, tone = o.tone ?? (T[id].gray ? 'gray' : 'none'); o = { i: 0, total: 1, ...o };
    tx = { dx: MOVE.includes(id) && !(id === 'cover' && o.i > 0) ? o.dx : 0, dy: MOVE.includes(id) && !(id === 'cover' && o.i > 0) ? o.dy : 0, face: { sans: SANS, serif: SERIF, fat: FAT }[o.face], color: o.color, deco: o.deco || T[id].deco }; box = null; if (tx.deco === 'box' && !tx.color) tx.color = '#ffe45c';
    T[id].draw(g, images, { ...o, k: SIZE[o.size || 'm'], p: i => ({ fx: (o.focus && o.focus[i] || [])[0], fy: (o.focus && o.focus[i] || [])[1], z: (o.focus && o.focus[i] || [])[2], dim: id === 'cover' && o.i > 0 ? 0 : dim, tone }) });
  }
  const MOVE = ['cover', 'joke', 'dark', 'quote', 'title', 'noti', 'black', 'paper', 'four', 'mark', 'post'];
  // 그림 칸의 자리 (끌기·확대 계산용)
  const PAIR = [[40, 330, 490, 650], [550, 330, 490, 650]];
  const cells = (id, text, i) => id === 'page' || (id === 'cover' && i > 0) ? PAIR : id === 'four' ? [0, 1, 2, 3].map(i => [(i % 2) * 541, (i >> 1) * 676, 539, 674]) : id === 'two' ? [[0, 0, W, 673], [0, 677, W, 673]] : id === 'face' && halves(text)[1] ? [[0, 330, W, 690]] : T[id].n ? [[0, 0, W, H]] : [];
  const probe = document.createElement('canvas');
  const boxOf = (id, text, o) => { draw(probe, id, [], { ...o, text, dx: 0, dy: 0 }, .02); return box; };
  window.Cards = { MOVE, cells, boxOf, T, draw, FONTS, byline, halves, W, H };
})();
