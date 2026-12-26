// 카드 틀: 글과 그림으로 1080×1350 게시물을 그린다. 전부 이 기기의 canvas에서 계산한다.
(function () {
  const W = 1080, H = 1350;
  const SANS = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif', SERIF = '"Nanum Myeongjo", AppleMyungjo, "Noto Serif KR", serif', FAT = '"Black Han Sans", "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  const BRUSH = '"East Sea Dokdo", "Black Han Sans", "Noto Sans KR", sans-serif';
  // 글씨체: 모두 SIL 오픈 폰트 라이선스(상업적 사용 가능). [이름, 글꼴, 굵기(없으면 틀이 정함)]
  const f_ = n => `"${n}", "Noto Sans KR", sans-serif`, FACES = {
    sans: ['고딕', SANS], batang: ['고운바탕', f_('Gowun Batang'), 700], serif: ['명조', SERIF, 700], song: ['송명', f_('Song Myung'), 400], hahm: ['함렛', f_('Hahmlet'), 600], fat: ['굵은 고딕', FAT, 400], dohyeon: ['도현체', f_('Do Hyeon'), 400], jua: ['주아', f_('Jua'), 400],
    dot: ['도트', f_('Galmuri11'), 700], bagel: ['베이글', f_('Bagel Fat One'), 400], dodum: ['고운돋움', f_('Gowun Dodum'), 400], pen: ['손글씨 펜', f_('Nanum Pen Script'), 400], brush: ['붓', f_('Nanum Brush Script'), 400], dokdo: ['거친 붓', f_('East Sea Dokdo'), 400], gaegu: ['개구', f_('Gaegu'), 700], gugi: ['구기', f_('Gugi'), 400], bw: ['흑백사진', f_('Black And White Picture'), 400] };
  const SMALL = { pen: 1.35, brush: 1.35, dokdo: 1.45, gaegu: 1.12, bw: 1.25 };   // 글자가 작게 나오는 글꼴은 키운다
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
  // 쓴 사람이 나눈 줄을 먼저 지킨다(원래 크기의 68%까지 줄여 봄). 안 되면 줄을 더 나누되 한 글자만 떨어지지 않게 고르게
  function fit(g, text, o) {
    let size = o.size, lines; const own = text.split('\n').length;
    for (let s = o.size; s >= Math.max(20, o.size * .68); s -= 2) { g.font = `${o.weight || 700} ${s}px ${o.face || SANS}`; lines = wrap(g, text, o.w); if (lines.length === own && own * s * (o.lh || 1.5) <= o.h) return { size: s, lines, height: own * s * (o.lh || 1.5) }; }
    for (;;) {
      g.font = `${o.weight || 700} ${size}px ${o.face || SANS}`; lines = wrap(g, text, o.w);
      if (lines.length * size * (o.lh || 1.5) <= o.h || size <= 20) break;
      size -= 2;
    }
    for (let w = o.w * .96; w > o.w * .5; w -= o.w * .04) { const t = wrap(g, text, w); if (t.length > lines.length) break; lines = t; }
    return { size, lines, height: lines.length * size * (o.lh || 1.5) };
  }
  // y: 상자 기준점, at: top | mid | bot
  // 별표로 감싼 말은 강조색으로 이어 쓴다
  function pieces(g, l, o, f, y) {
    let x = o.align === 'left' ? o.x : o.x - g.measureText(bare(l)).width / 2; const hi = o.accent || (/^#(111|2b251d|17181a|555)/.test(o.color || '') ? '#d6342c' : '#ffe45c'); g.textAlign = 'left';
    if (o.box) { const w = g.measureText(bare(l)).width, p = f.size * .24; g.fillStyle = o.box; g.fillRect(x - p, y - f.size * .66, w + p * 2, f.size * 1.32); }
    for (const s of l.split(/(\*[^*]+\*)/).filter(Boolean)) { const t = bare(s); g.fillStyle = s !== t ? (o.box ? '#d6342c' : hi) : o.color || '#fff'; if (o.stroke) { g.lineJoin = 'round'; g.lineWidth = f.size * o.stroke; g.strokeStyle = o.strokeColor || '#000'; g.strokeText(t, x, y); } if (o.glow) { g.shadowColor = light() ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.75)'; g.shadowBlur = f.size * .35 * (g.getTransform().a || 1); } g.fillText(t, x, y); g.shadowBlur = 0; x += g.measureText(t).width; }
    g.textAlign = o.align || 'center'; g.fillStyle = o.color || '#fff';
  }
  // tx: 사용자가 고른 글씨체·글자색과 끌어 옮긴 거리. box: 이번에 그린 글이 차지한 높이(끌기 판정용)
  const BOX = { '#fff': '#fff', '#ffe45c': '#ffe45c', '#ff4b3e': '#ff4b3e', '#111': '#fff' };
  let tx = {}, box = null;
  function write(g, text, o) {
    if (!text) return { top: o.y, bottom: o.y };
    if (!o.keep && !o.fix && tx.deco === 'box') o = { ...o, box: BOX[tx.color] || '#ffe45c', lh: Math.max(1.45, o.lh || 1.5), glow: false, stroke: 0, color: tx.color === '#ff4b3e' ? '#fff' : '#111' };
    else if (!o.keep) o = { ...o, ...(tx.face ? { face: tx.face, weight: tx.weight || o.weight, size: o.size * (tx.up || 1) } : {}), ...(tx.color && !o.fix ? { color: tx.color, strokeColor: tx.color === '#111' ? '#fff' : '#000', glow: o.glow && tx.color !== '#111' } : {}) };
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
  // 사진 뒤 바탕: 색(#...), blur 흐린 사진, color 사진에서 뽑은 어두운 색
  let back = '', shown = [0, 0, W, H];
  const LIGHT = ['#ffffff', '#f1eadc'], light = () => LIGHT.includes(back);
  function wash(g, im, x, y, w, h) {
    const n = back === 'color' ? 1 : 12, a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = n; b.width = b.height = 96;
    const p = a.getContext('2d'), q = b.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, 96, 96); p.drawImage(b, 0, 0, n, n); q.drawImage(a, 0, 0, 96, 96); g.drawImage(b, x - w * .06, y - h * .06, w * 1.12, h * 1.12); g.fillStyle = `rgba(0,0,0,${back === 'color' ? .55 : .42})`; g.fillRect(x, y, w, h);
  }
  const base = g => { g.fillStyle = back ? (back[0] === '#' ? back : '#0d0d0d') : '#fff'; g.fillRect(0, 0, W, H); };
  const shade = (g, y0, y1, a) => { const s = g.createLinearGradient(0, y0, 0, y1), c = light() ? (back === LIGHT[1] ? '241,234,220' : '255,255,255') : '0,0,0'; s.addColorStop(0, `rgba(${c},0)`); s.addColorStop(1, `rgba(${c},${light() ? .94 : a})`); g.fillStyle = s; g.fillRect(0, y0, W, y1 - y0); };
  function pic(g, im, x, y, w, h, o) {
    o = o || {};
    if (!o.clear) { g.fillStyle = back && back[0] === '#' ? back : '#111'; g.fillRect(x, y, w, h); }
    if (im) {
      // 바탕(back)이 있으면 사진을 자르지 않고 다 보여주고 남는 자리를 채운다. 없으면 칸을 꽉 채운다
      const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math[back ? 'min' : 'max'](w / iw, h / ih) * (o.z || 1), dw = iw * k, dh = ih * k;
      const at = (f, cell, d) => { const half = cell / 2 / d, v = back && half > .5 && !o.pin ? .5 : (f ?? 50) / 100; return cell / 2 - Math.min(Math.max(half, 1 - half), Math.max(Math.min(half, 1 - half), v)) * d; };
      const X = x + at(o.fx, w, dw), Y = y + at(o.fy, h, dh); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      if (back === 'blur' || back === 'color') wash(g, im, x, y, w, h);
      g.drawImage(im, X, Y, dw, dh); g.restore(); shown = [Math.max(x, X), Math.max(y, Y), Math.min(x + w, X + dw), Math.min(y + h, Y + dh)];
      // ctx.filter는 사파리에서 안 되므로 색 섞기로 흑백을 만든다
      if (['film', 'flash', 'dream', 'vhs'].includes(o.tone)) tone(g, x, y, w, h, o.tone);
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
    else if (kind === 'dream' || kind === 'vhs') {
      // 몽환: 번진 빛을 겹친다 · 비디오: 빨강과 청록을 어긋나게 겹치고 가로줄을 긋는다
      const m = g.getTransform(), a = m.a, sx = Math.max(0, x * a + m.e), sy = Math.max(0, y * a + m.f), sw = Math.min(g.canvas.width - sx, w * a), sh = Math.min(g.canvas.height - sy, h * a), t = document.createElement('canvas'), p = t.getContext('2d'), n = kind === 'dream' ? 40 / Math.max(sw, sh) : 1;
      if (sw > 1 && sh > 1) {
        const grab = tint => { t.width = Math.max(2, sw * n); t.height = Math.max(2, sh * n); p.imageSmoothingQuality = 'high'; if (n < 1) p.drawImage(clean, 0, 0, t.width, t.height); else p.drawImage(clean, 0, 0); if (tint) { p.globalCompositeOperation = 'multiply'; p.fillStyle = tint; p.fillRect(0, 0, t.width, t.height); p.globalCompositeOperation = 'source-over'; } return t; };
        const clean = document.createElement('canvas'); clean.width = sw; clean.height = sh; clean.getContext('2d').drawImage(g.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
        const put = (dx, al, op) => { g.globalCompositeOperation = op; g.globalAlpha = al; g.drawImage(t, x + dx, y, w, h); };
        if (kind === 'dream') { grab(); put(0, .5, 'screen'); fill('soft-light', .45, '#ffc4d8'); fill('lighten', 1, '#2b2536'); }
        else { grab('#ff2a2a'); put(9, .75, 'lighten'); grab('#22d8ff'); put(-9, .75, 'lighten'); fill('overlay', .22, '#b14dff'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = .16; g.fillStyle = '#000'; for (let q = y; q < y + h; q += 7) g.fillRect(x, q, w, 3); }
      }
    }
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
  const floor = g => shade(g, 620, H, .8);
  const rows = t => t.trim().split('\n').map(x => x.trim()).filter(Boolean);
  // 양옆 선 사이에 이름 (잡지 꼬리줄)
  function foot(g, o, y) { if (!o.name) { return; } g.save(); g.font = `900 34px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; const w = g.measureText(o.name).width / 2 + 28; g.fillText(o.name, W / 2, y); g.fillRect(90, y - 1, W / 2 - w - 90, 3); g.fillRect(W / 2 + w, y - 1, W / 2 - w - 90, 3); g.restore(); }
  function framed(g, im, r, o, b) { g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 30 * (g.getTransform().a || 1); g.fillStyle = '#fff'; g.fillRect(r[0] - b, r[1] - b, r[2] + b * 2, r[3] + b * 2); g.restore(); pic(g, im, ...r, o); }
  // 포스터 글자: 거칠게 긁힌 글자를 하늘에 스며들게. 별표로 감싼 글자(없으면 숫자·가운데 글자)만 큰 빨간 붓글씨
  let scratch;
  function rough(text, size, font, color, scale) {
    if (!scratch) { scratch = document.createElement('canvas'); scratch.width = scratch.height = 600; const p = scratch.getContext('2d'); let s = 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 2600; i++) { p.globalAlpha = .25 + r() * .75; p.beginPath(); p.arc(r() * 600, r() * 600, r() ** 5 * 7 + .5, 0, 7); p.fill(); } for (let i = 0; i < 190; i++) { p.globalAlpha = .2 + r() * .5; p.fillRect(r() * 600, r() * 600, 30 + r() * 170, .6 + r() * 1.7); } }
    const m = document.createElement('canvas').getContext('2d'); m.font = `400 ${size}px ${font}`; const w = m.measureText(text).width, c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil((w + size * .5) * scale)); c.height = Math.ceil(size * 1.5 * scale);
    const p = c.getContext('2d'); p.scale(scale, scale); p.font = m.font; p.textBaseline = 'middle'; p.fillStyle = color; p.fillText(text, size * .25, size * .75); p.globalCompositeOperation = 'destination-out'; for (let x = 0; x < w + size; x += 600) for (let y = 0; y < size * 1.5; y += 600) p.drawImage(scratch, x, y);
    return { c, w, W: w + size * .5, H: size * 1.5 };
  }
  function poster(g, text, o) {
    const sc = g.getTransform().a || 1, one = text.replace(/\s*\n\s*/g, ' ').trim(); let parts = one.split(/(\*[^*]+\*)/).filter(Boolean).map(t => [bare(t), /^\*/.test(t)]);
    if (!parts.some(p => p[1])) { const chars = [...one], d = chars.findIndex(x => /\d/.test(x)), k = d >= 0 ? d : Math.floor(chars.length / 2); parts = [[chars.slice(0, k).join(''), false], [chars[k] || '', true], [chars.slice(k + 1).join(''), false]].filter(p => p[0]); }
    let dark = false; try { const d = g.getImageData(0, Math.round(120 * sc), g.canvas.width, Math.max(1, Math.round(300 * sc))).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; dark = s / (d.length / 4) / 3 < 95; } catch (e) {}
    const face = tx.face && tx.face !== FAT ? tx.face : FAT, col = tx.color || (dark ? '#e9e2d2' : '#2f6f9f'), m = g.measureText.bind(g); g.font = `400 100px ${face}`; let wide = 0; parts.forEach(([t, h]) => { g.font = `400 ${h ? 178 : 100}px ${h ? BRUSH : face}`; wide += m(t).width * (h ? .82 : 1); });
    const size = Math.min(360, 980 / wide * 100) * Math.min(1, o.k), all = wide * size / 100, cy = { top: 235, mid: 640, bot: 1040 }[o.pos || 'top'] + (tx.dy || 0); let x = (W - all) / 2 + (tx.dx || 0);
    const put = ([t, h]) => { const z = size * (h ? 1.78 : 1), r = rough(t, z, h ? BRUSH : face, h ? '#c3201b' : col, sc), w = r.w * (h ? .82 : 1); return { r, z, w, h }; }, list = parts.map(put);
    list.forEach(p => { p.x = x; x += p.w; }); for (const p of [...list.filter(p => !p.h), ...list.filter(p => p.h)]) { g.save(); g.globalCompositeOperation = p.h || dark || tx.color ? 'source-over' : 'multiply'; g.globalAlpha = p.h ? .96 : dark ? .82 : .88; if (p.h) { g.translate(p.x + p.w / 2, cy); g.rotate(-.05); g.drawImage(p.r.c, -p.r.W / 2, -p.r.H / 2, p.r.W, p.r.H); } else g.drawImage(p.r.c, p.x - p.z * .25, cy - p.r.H / 2, p.r.W, p.r.H); g.restore(); }
    box = [cy - (tx.dy || 0) - size * .8, cy - (tx.dy || 0) + size * .8];
  }
  // 달력: 첫 줄에 '2027년 1월', 아래에 '1~3, 10: 설명'
  const DAYC = ['#5db585', '#f5cb62', '#d65452', '#6d9be0'];
  function calendar(text) {
    const l = rows(text), ym = /(\d{4})\D+(\d{1,2})\s*월?/.exec(l[0] || ''), now = new Date(), y = ym ? +ym[1] : now.getFullYear(), mo = ym ? Math.min(12, Math.max(1, +ym[2])) : now.getMonth() + 1, sets = [], other = [];
    for (const x of l.slice(ym ? 1 : 0)) { const m = /^([\d~\-,일\s]+):\s*(.+)$/.exec(x); if (m && sets.length < 4) { const days = new Set(); for (const part of m[1].replace(/일/g, '').split(',')) { const [a, b] = part.split(/[~-]/).map(Number); for (let d = a; d <= Math.min(31, b || a); d++) days.add(d); } sets.push([m[1].trim(), m[2], days]); } else other.push(x); }
    return { head: ym ? l[0] : `${y}년 ${mo}월`, title: other.join(' '), sets, first: new Date(y, mo - 1, 1).getDay(), last: new Date(y, mo, 0).getDate() };
  }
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

  // 사진 칸 자리 [x, y, 너비, 높이]. 화면 밖으로 이어지는 쪽은 여백 없이 붙인다
  const STRIPS = [0, 1, 2, 3].map(i => [i * 271.75, 0, 264.75, H]), STAG = [[138, 24, 942, 648], [0, 700, 1028, 602]], SCRAP = [[80, 100, 500, 580], [560, 300, 430, 500], [110, 770, 400, 440]], SIDE = [[0, 0, 536, H], [544, 0, 536, H]], FRAME = [0, 150, W, 790], TOPIN = [64, 850, 316, 396], TRIO = [[0, 0, W, 792], [0, 800, 536, 550], [544, 800, 536, 550]], BANDS = [0, 1, 2].map(i => [0, i * 452, W, 446]);
  // 비스듬히 나눈 세 칸. 제목은 글자 폭을 살짝 좁혀 단단하게 붙인다
  const SLASH = [[0, 0, 445, H], [275, 0, 530, H], [635, 0, 445, H]];
  function slanted(g, im, o) {
    SLASH.forEach((r, i) => { const a = i ? i * 360 : -200, b = i < 2 ? (i + 1) * 360 : W + 200; g.save(); g.beginPath(); g.moveTo(a + 85, 0); g.lineTo(b + 86, 0); g.lineTo(b - 84, H); g.lineTo(a - 85, H); g.closePath(); g.clip(); pic(g, im[i], ...r, o.p(i)); g.restore(); });
    shade(g, 560, H, .92); g.save(); g.translate(80, 0); g.scale(.92, 1); write(g, o.text.trim(), { x: 0, y: { top: 330, mid: 760, bot: 1180 }[o.pos || 'bot'], at: 'bot', w: 1000, h: 400, size: 88 * o.k, weight: 900, align: 'left', lh: 1.2, glow: true }); g.restore(); if (o.name) { g.font = `900 34px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(o.name, W / 2, H - 62); }
  }
  // ---- 조사해서 넣은 형식들 (근거: 게시물 트렌드 자료실). 첫 줄은 제목, 다음 줄부터 항목 ----
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const unnum = s => s.replace(/^(?:\d+\s*[.)단]\s*계?:?|[-•·✓☑□]|\[[ xv]?\])\s*/i, ''), cut2 = s => { const m = /^(.+?)\s*(?:\/|\||\bvs\.?\b|↔)\s*(.+)$/i.exec(s); return m && [m[1], m[2]]; }, pair = s => { const m = /^([^:：]{1,24})[:：]\s*(.+)$/.exec(s); return m && [m[1].trim(), m[2].trim()]; };
  const INK = { color: '#111', fix: true }, plate = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
  const percents = t => rows(t).slice(1).map(x => { const m = /^(.+?)[:：\s]\s*(\d{1,3})\s*(?:%|퍼센트|퍼)$/.exec(x); return m && [m[1].trim(), Math.min(100, +m[2])]; }).filter(Boolean).slice(0, 6);
  const isBingo = t => rows(t).length >= 10;
  const T = {
    check: { name: '체크리스트', n: 1, dim: 0, cat: 'list', form: true, sample: '자기 전 10분 체크\n내일 입을 옷 꺼내 두기\n물 한 잔 마시기\n휴대폰은 거실에 두기\n고마운 일 하나 떠올리기',
      draw(g, im, o) { plate(g, '#fbfaf6'); const l = rows(o.text), t = l.shift() || '', it = l.map(unnum).slice(0, 8), n = Math.max(1, it.length); pic(g, im[0], 0, 0, W, 400, o.p(0)); shade(g, 120, 400, .78);
        write(g, t, { x: 80, y: 362, at: 'bot', w: 920, h: 250, size: 84 * o.k, weight: 900, align: 'left', lh: 1.2, glow: true, fix: true }); const h = Math.min(170, 830 / n), y0 = 440 + (830 - h * n) / 2;
        it.forEach((x, i) => { const y = y0 + h * (i + .5); g.strokeStyle = '#111'; g.lineWidth = 6; rr(g, 82, y - 27, 54, 54, 10); g.stroke(); g.strokeStyle = '#e2442f'; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(94, y - 2); g.lineTo(108, y + 14); g.lineTo(146, y - 34); g.stroke(); write(g, x, { x: 184, y, w: 810, h: h - 14, size: 50 * o.k, weight: 700, align: 'left', lh: 1.25, ...INK }); if (i < n - 1) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(82, y + h / 2 - 1, 916, 2); } }); sign(g, o, H - 34, '#777'); } },
    steps: { name: '단계 안내', n: 1, dim: .1, cat: 'list', form: true, sample: '작심삼일 넘기는 법\n하루 목표를 5분으로 줄인다\n같은 시간에 시작한다\n못 한 날은 1분만 한다\n일주일마다 달력에 표시한다',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, { ...o.p(0), dim: Math.max(.72, o.p(0).dim || 0) }); const l = rows(o.text), t = l.shift() || '', it = l.map(unnum).slice(0, 7), n = Math.max(1, it.length); write(g, t, { x: 80, y: 90, at: 'top', w: 920, h: 230, size: 84 * o.k, weight: 900, align: 'left', lh: 1.2, fix: true });
        const h = Math.min(220, 900 / n), y0 = 350 + (900 - h * n) / 2; g.strokeStyle = '#ffe45c'; g.lineWidth = 5; g.beginPath(); g.moveTo(124, y0 + h / 2); g.lineTo(124, y0 + h * (n - .5)); g.stroke();
        it.forEach((x, i) => { const y = y0 + h * (i + .5); g.fillStyle = '#ffe45c'; g.beginPath(); g.arc(124, y, 42, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `900 44px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, 124, y + 3); write(g, x, { x: 200, y, w: 800, h: h - 16, size: 52 * o.k, weight: 700, align: 'left', lh: 1.28, fix: true }); }); sign(g, o, H - 44, 'rgba(255,255,255,.7)'); } },
    table: { name: '둘을 비교하는 표', n: 2, dim: .12, cat: 'list', form: true, sample: '아침형 / 저녁형\n6시에 저절로 깬다 / 알람 다섯 개\n오전에 일 끝낸다 / 밤 11시에 집중된다\n점심 메뉴 고민 / 야식 메뉴 고민',
      draw(g, im, o) { plate(g, '#111'); const all = rows(o.text), l = all.map(cut2), t = l[0] ? '' : all[0], it = l.filter(Boolean), hd = it.shift() || ['', ''], b = it.slice(0, 6), n = Math.max(1, b.length), top = t ? 190 : 0; if (t) write(g, t, { x: W / 2, y: 100, w: 940, h: 150, size: 64 * o.k, weight: 900, lh: 1.2, fix: true });
        [0, 1].forEach(s => pic(g, im[s], s * 541, top, 539, 400, o.p(s))); shade(g, top + 200, top + 400, .85); [0, 1].forEach(s => { const x = s * 541, h = 400; write(g, hd[s], { x: x + 270, y: top + h - 28, at: 'bot', w: 480, h: 150, size: 64 * o.k, weight: 900, lh: 1.15, color: s ? '#8fd0ff' : '#ffe45c', fix: true }); });
        const y0 = top + 410, h = (H - 60 - y0) / n; b.forEach((r, i) => { g.fillStyle = i % 2 ? '#1b1c1e' : '#26282b'; g.fillRect(0, y0 + h * i, W, h - 4); r.forEach((x, s) => write(g, x, { x: s * 541 + 270, y: y0 + h * (i + .5) - 2, w: 470, h: h - 20, size: 46 * o.k, weight: 700, lh: 1.25, fix: true })); }); g.fillStyle = '#111'; g.fillRect(538, y0, 4, H - 60 - y0); sign(g, o, H - 28, '#999'); } },
    stat: { name: '큰 숫자', n: 1, dim: .3, cat: 'cover', multi: true, sample: '새해 결심이\n일주일을 못 넘긴 횟수\n7번',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const t = o.text.trim(), m = /(약\s*)?\d[\d,.]*\s*(?:%|퍼센트|[가-힣]{1,2}(?=[\s.,!?\n]|$)|배|만|억)?/.exec(bare(t)), n = m ? m[0].trim() : '', rest = rows(bare(t).replace(m ? m[0] : '', ' ')).join('\n'), y = { top: 350, mid: 640, bot: 930 }[o.pos || 'mid'];
        write(g, n || t, { x: W / 2, y, w: 980, h: 440, size: (n ? 420 : 110) * Math.min(1.1, o.k), weight: 900, lh: 1, color: '#ffe45c', glow: true }); if (n) write(g, rest, { x: W / 2, y: y + 225, at: 'top', w: 900, h: 240, size: 62 * o.k, weight: 700, lh: 1.35, glow: true }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    receipt: { name: '영수증', n: 0, cat: 'fun', form: true, sample: '12월의 영수증\n야식: 14번\n운동: 2번\n“내일부터”: 27번\n택시: 9번\n합계: 그래도 잘 버팀',
      draw(g, im, o) { plate(g, '#b9b4aa'); const l = rows(o.text), t = l.shift() || '', it = l.slice(0, 11).map(x => pair(x) || [x, '']), sum = it.length > 1 && /합계|총|결론|결제/.test(it[it.length - 1][0]) ? it.pop() : null, x0 = 150, w = 780, y0 = 70, y1 = H - 70, M = '"Galmuri11", monospace';
        g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 40 * (g.getTransform().a || 1); g.fillStyle = '#fcfbf7'; g.beginPath(); g.moveTo(x0, y0); for (let i = 0; i < 26; i++) g.lineTo(x0 + w / 26 * (i + .5), y0 + (i % 2 ? 0 : 16)); g.lineTo(x0 + w, y0); g.lineTo(x0 + w, y1); for (let i = 26; i > 0; i--) g.lineTo(x0 + w / 26 * (i - .5), y1 - (i % 2 ? 0 : 16)); g.lineTo(x0, y1); g.closePath(); g.fill(); g.restore();
        const dash = y => { g.strokeStyle = '#111'; g.lineWidth = 3; g.setLineDash([12, 9]); g.beginPath(); g.moveTo(x0 + 50, y); g.lineTo(x0 + w - 50, y); g.stroke(); g.setLineDash([]); }, d = new Date(), P = { face: M, weight: 700, ...INK };
        write(g, t, { x: W / 2, y: 190, w: 660, h: 130, size: 70 * o.k, lh: 1.2, ...P }); write(g, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}${o.name ? '   ' + o.name : ''}`, { x: W / 2, y: 282, w: 660, h: 40, size: 28, ...P, keep: true }); dash(325);
        const h = Math.min(96, 560 / Math.max(1, it.length)); it.forEach(([a, b], i) => { const y = 355 + h * (i + .5); write(g, a, { x: x0 + 55, y, w: b ? 420 : 670, h: h - 8, size: 42 * o.k, align: 'left', lh: 1.15, ...P }); if (b) { g.save(); g.textAlign = 'right'; write(g, b, { x: x0 + w - 55, y, w: 260, h: h - 8, size: 42 * o.k, lh: 1.15, align: 'right', ...P }); g.restore(); } });
        dash(945); if (sum) { write(g, sum[0], { x: x0 + 55, y: 1005, w: 200, h: 80, size: 50 * o.k, align: 'left', ...P }); write(g, sum[1], { x: x0 + w - 55, y: 1005, w: 460, h: 90, size: 50 * o.k, lh: 1.15, align: 'right', ...P }); } else write(g, '이용해 주셔서 고맙습니다', { x: W / 2, y: 1005, w: 660, h: 60, size: 36, ...P });
        let s = 11; g.fillStyle = '#111'; for (let x = x0 + 110; x < x0 + w - 110;) { s = (s * 16807) % 2147483647; const b = 3 + s % 9; g.fillRect(x, 1080, b, 130); x += b + 4 + (s >> 4) % 8; } } },
    search: { name: '검색창', n: 1, dim: .3, cat: 'fun', form: true, sample: '퇴근하고\n퇴근하고 아무것도 하기 싫을 때\n퇴근하고 눕는 시간 평균\n퇴근하고 운동하는 사람 진짜 있나',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const l = rows(o.text), q = l.shift() || '', n = Math.min(6, l.length), y = n ? 500 - n * 45 : 610, hh = n * 112 + (n ? 26 : 0); g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 40 * (g.getTransform().a || 1); g.fillStyle = '#fff'; rr(g, 70, y, 940, 130 + hh, 65); g.fill(); g.restore();
        const lens = (cy, c, r) => { g.strokeStyle = c; g.lineWidth = r / 3.2; g.lineCap = 'round'; g.beginPath(); g.arc(138, cy - 4, r, 0, 7); g.moveTo(138 + r * .75, cy - 4 + r * .75); g.lineTo(138 + r * 1.6, cy - 4 + r * 1.6); g.stroke(); }; lens(y + 65, '#111', 20); write(g, q, { x: 200, y: y + 65, w: 740, h: 100, size: 54 * o.k, weight: 700, align: 'left', lh: 1.15, ...INK });
        if (!n) { const f = Math.min(940, 210 + g.measureText(bare(q)).width); g.fillStyle = '#e2442f'; g.fillRect(f, y + 36, 5, 58); } else { g.fillStyle = '#e4e4e4'; g.fillRect(130, y + 130, 820, 2); }
        l.slice(0, 6).forEach((x, i) => { const cy = y + 144 + 112 * (i + .5); lens(cy, '#9a9a9a', 14); write(g, x, { x: 200, y: cy, w: 740, h: 100, size: 44 * o.k, weight: 500, align: 'left', lh: 1.15, color: '#333', fix: true }); }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    dict: { name: '사전 풀이', n: 1, dim: 0, cat: 'line', form: true, sample: '월요병\n일요일 저녁 여섯 시부터 시작되는 증상.\n치료법은 아직 금요일뿐이다.',
      draw(g, im, o) { plate(g, '#f6f3ec'); const l = rows(o.text), w0 = l.shift() || '', it = l.slice(0, 5).map(unnum); pic(g, im[0], 0, 830, W, H - 830, o.p(0)); const r = write(g, w0, { x: 90, y: 100, at: 'top', w: 900, h: 210, size: 150 * o.k, face: SERIF, weight: 700, align: 'left', lh: 1.15, ...INK }); write(g, '[명사]', { x: 94, y: r.bottom + 14, at: 'top', w: 300, h: 50, size: 34, face: SERIF, align: 'left', color: '#8b8578', keep: true });
        const y0 = r.bottom + 96, h = (790 - y0) / Math.max(1, it.length); it.forEach((x, i) => { if (it.length > 1) write(g, `${i + 1}.`, { x: 94, y: y0 + h * i, at: 'top', w: 60, h: 60, size: 44, face: SERIF, align: 'left', color: '#c5402e', keep: true }); write(g, x, { x: it.length > 1 ? 156 : 94, y: y0 + h * i, at: 'top', w: 840, h: h - 10, size: 46 * o.k, face: SERIF, weight: 700, align: 'left', lh: 1.42, ...INK }); }); if (o.name) { g.font = `500 28px ${SANS}`; g.textAlign = 'right'; g.fillStyle = '#8b8578'; g.fillText(o.name, 990, 70); } } },
    mag: { name: '잡지 표지', n: 1, dim: .04, cat: 'cover', sample: 'MONDAY\n월요일을 이기는 사람들\n알람 세 개로 버티는 법\n커피 없이 회의하는 용기',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const l = rows(o.text), en = /^[A-Za-z0-9 .&!?'-]{2,14}$/.test(l[0] || '') ? l.shift() : o.name && o.name.length < 13 ? o.name.toUpperCase() : 'TODAY', main = l.shift() || ''; const s = g.createLinearGradient(0, 0, 0, 330); s.addColorStop(0, 'rgba(0,0,0,.5)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, W, 330); floor(g);
        g.font = `900 200px ${SANS}`; const mw = g.measureText(en).width, z = Math.min(1.5, 960 / mw); g.save(); g.translate(W / 2, 170); g.scale(z, Math.min(1.35, z * 1.1)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = tx.color || '#ffe45c'; g.fillText(en, 0, 0); g.restore();
        const d = new Date(); g.font = `500 26px ${SANS}`; g.textAlign = 'right'; g.fillStyle = '#fff'; g.fillText(`${d.getFullYear()}. ${d.getMonth() + 1}`, 1000, 322); const m = write(g, l.slice(0, 4).join('\n'), { x: 80, y: 1250, at: 'bot', w: 900, h: 230, size: 40 * o.k, weight: 500, align: 'left', lh: 1.5, glow: true }); write(g, main, { x: 80, y: l.length ? m.top - 14 : 1250, at: 'bot', w: 920, h: 330, size: 100 * o.k, weight: 900, align: 'left', lh: 1.14, glow: true }); } },
    versus: { name: '둘 중 하나', n: 2, dim: .15, cat: 'fun', form: true, sample: '평생 하나만 고른다면\n여름만 있는 나라 / 겨울만 있는 나라',
      draw(g, im, o) { const l = rows(o.text), k = l.findIndex(x => cut2(x)), h = halves(o.text), [a, b] = k >= 0 ? cut2(l[k]) : l.length > 2 ? l.slice(-2) : h, t = k >= 0 ? l.filter((_, i) => i !== k).join('\n') : l.length > 2 ? l.slice(0, -2).join('\n') : ''; [a, b].forEach((x, i) => { const y = i * 677; pic(g, im[i], 0, y, W, 673, o.p(i)); g.fillStyle = i ? 'rgba(20,70,150,.42)' : 'rgba(190,40,30,.38)'; g.fillRect(0, y, W, 673); write(g, x, { x: W / 2, y: i ? 1040 : t ? 420 : 340, w: 900, h: 300, size: 100 * o.k, weight: 900, lh: 1.18, glow: true, fix: true }); });
        g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, 675, 88, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `900 72px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VS', W / 2, 679); if (t) { g.fillStyle = 'rgba(0,0,0,.62)'; g.fillRect(0, 0, W, 170); write(g, t, { x: W / 2, y: 85, w: 960, h: 140, size: 58 * o.k, weight: 700, lh: 1.2, color: '#ffe45c', fix: true }); } sign(g, o, H - 44, 'rgba(255,255,255,.85)'); } },
    type: { name: '글자만 꽉 차게', n: 0, cat: 'line', multi: true, sample: '못 해도\n일단\n했다',
      draw(g, im, o) { const P = [['#ffe45c', '#111'], ['#e2442f', '#fff'], ['#1f3fd6', '#fff'], ['#111', '#ffe45c'], ['#dfe9d8', '#17402a']][([...bare(o.text)].reduce((a, c) => a + c.charCodeAt(0), 0) + o.i) % 5]; plate(g, P[0]); let l = rows(bare(o.text)); if (l.length === 1) { const w = l[0].split(' '); if (w.length > 1) { const n = Math.min(5, Math.max(2, Math.round(Math.sqrt(l[0].length * 1.1)))), max = l[0].length / n; l = ['']; w.forEach(x => { if (l[l.length - 1] && (l[l.length - 1] + x).length > max + 1) l.push(x); else l[l.length - 1] = (l[l.length - 1] + ' ' + x).trim(); }); } }
        const f = tx.face || SANS, wt = tx.weight || 900; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = tx.color || P[1]; const S = l.map(x => { g.font = `${wt} 100px ${f}`; return Math.min(430, 960 / g.measureText(x).width * 100); }), all = S.reduce((a, s) => a + s * .98, 0), k = Math.min(1, 1180 / all) * Math.min(1, o.k); let y = (H - all * k) / 2 + (tx.dy || 0); box = [y - (tx.dy || 0), y - (tx.dy || 0) + all * k];
        l.forEach((x, i) => { const z = S[i] * k; g.font = `${wt} ${z}px ${f}`; y += z * .98; g.fillText(x, 60 + (tx.dx || 0), y - z * .14); }); if (o.name) { g.font = `700 28px ${SANS}`; g.textAlign = 'right'; g.fillText(o.name, 1010, H - 40); } } },
    bingo: { name: '공감 빙고', n: 0, cat: 'fun', form: true, sample: '직장인 공감 빙고\n회의가 회의를 낳음\n월요일 두통\n점심 메뉴 고민 30분\n퇴근 5분 전 메일\n커피 세 잔째\n엘리베이터 놓침\n“잠깐만요”\n모니터 앞 간식\n금요일만 행복',
      draw(g, im, o) { plate(g, '#ff7a59'); const l = rows(o.text), t = l.shift() || '', n = l.length >= 16 ? 4 : 3, w = 940 / n, y0 = 330; write(g, t, { x: W / 2, y: 175, w: 940, h: 200, size: 92 * o.k, weight: 900, lh: 1.15, fix: true }); g.fillStyle = '#fff'; g.fillRect(62, y0 - 8, 956, 956); for (let i = 0; i < n * n; i++) { const x = 70 + (i % n) * w, y = y0 + (i / n | 0) * w; g.fillStyle = (i + (i / n | 0) * (n % 2 ? 0 : 1)) % 2 ? '#fff3ec' : '#fff'; g.fillRect(x, y, w, w); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(x, y, w, w); write(g, l[i] || '', { x: x + w / 2, y: y + w / 2, w: w - 36, h: w - 40, size: (n === 3 ? 48 : 36) * o.k, weight: 700, lh: 1.28, ...INK }); } sign(g, o, H - 32, '#fff'); } },
    chart: { name: '공감 그래프', n: 0, cat: 'fun', form: true, sample: '주말에 내가 한 일\n누워 있기: 62%\n뭐 먹을지 고민: 23%\n청소하려다 추억 구경: 11%\n운동: 4%',
      draw(g, im, o) { plate(g, '#fdf6e3'); const l = rows(o.text), it = percents(o.text), max = Math.max(1, ...it.map(x => x[1])), C = ['#e2442f', '#1f3fd6', '#f2a413', '#2c8a57', '#8a4fc9', '#444'], n = Math.max(1, it.length), h = Math.min(230, 960 / n); write(g, l[0] || '', { x: 80, y: 80, at: 'top', w: 920, h: 210, size: 88 * o.k, weight: 900, align: 'left', lh: 1.18, ...INK });
        it.forEach(([a, v], i) => { const y = 330 + h * i; write(g, a, { x: 80, y, at: 'top', w: 740, h: 66, size: 46 * o.k, weight: 700, align: 'left', lh: 1.2, ...INK }); const w = Math.max(14, 740 * v / max), b = Math.min(96, h - 104); g.fillStyle = C[i % 6]; g.fillRect(80, y + 70, w, b); g.fillStyle = '#111'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `900 58px ${SANS}`; g.fillText(v + '%', 100 + w, y + 72 + b / 2); }); sign(g, o, H - 36, '#8b8578'); } },
    cover: { cat: 'cover', name: '표지 + 소개 장', n: 2, dim: .06, multi: true, sample: '이번 주 리뷰\n막 입기 좋은\n자켓 어때?\n\n클래식 자켓\n베이지 · 면 100% *핏이 예쁨*\n어디에나 걸치기 좋은 자켓.\n봄가을 내내 손이 가요.',
      draw(g, im, o) { if (o.i > 0) return T.page.draw(g, im, o); pic(g, im[0], 0, 0, W, H, o.p(0)); floor(g); const top = g.createLinearGradient(0, 0, 0, 200); top.addColorStop(0, 'rgba(0,0,0,.45)'); top.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = top; g.fillRect(0, 0, W, 200); head(g, o, '#fff');
        const l = rows(o.text), tag = l.length > 2 ? l.shift() : ''; if (l.length > 1 && !/\*/.test(o.text)) l[l.length - 1] = `*${l[l.length - 1]}*`; const base = { top: 560, mid: 860, bot: 1220 }[o.pos || 'bot'];
        const r = write(g, l.join('\n'), { x: 80, y: base, at: 'bot', w: 920, h: 470, size: 98 * o.k, weight: 900, align: 'left', lh: 1.2, glow: true }); if (tag) write(g, `|  ${tag}  |`, { x: 82, y: r.top - 14, at: 'bot', w: 900, h: 60, size: 38, weight: 400, align: 'left', lh: 1.3, glow: true }); } },
    page: { name: '소개 장', cat: 'list', n: 2, dim: 0, light: true, sample: '클래식 자켓\n베이지 · 면 100% *핏이 예쁨*\n어디에나 걸치기 좋은 자켓.\n봄가을 내내 손이 가요.',
      draw(g, im, o) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); head(g, o, '#17181a'); const l = rows(o.text), t = l.shift() || '', sub = l.length > 1 ? l.shift() : '', dark = { color: '#111', fix: true, align: 'left' };
        const num = String(o.total > 1 ? o.i : 1).padStart(2, '0') + '.'; write(g, num, { x: 60, y: 210, w: 200, h: 120, size: 96, weight: 900, ...dark }); write(g, t, { x: 270, y: sub ? 178 : 210, w: 740, h: 110, size: 56 * o.k, weight: 900, lh: 1.2, ...dark }); write(g, sub, { x: 270, y: 254, w: 740, h: 80, size: 34 * o.k, weight: 500, lh: 1.25, ...dark, color: '#555' });
        pic(g, im[0], 40, 330, 490, 650, o.p(0)); pic(g, im[1], 550, 330, 490, 650, o.p(1)); g.fillStyle = '#17181a'; g.fillRect(40, 1014, 1000, 3); write(g, l.join('\n'), { x: 62, y: 1046, at: 'top', w: 956, h: 260, size: 40 * o.k, weight: 500, lh: 1.55, ...dark }); } },
    poster: { name: '영화 포스터', n: 1, dim: 0, tone: 'film', cat: 'cover', sample: '극한*3*일\n\n1월 1일, 작심 시작',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const l = o.text.trim().split(/\n\s*\n|\n/), title = l.shift() || ''; const s = g.createLinearGradient(0, 900, 0, H); s.addColorStop(0, 'rgba(40,10,0,0)'); s.addColorStop(1, 'rgba(30,8,0,.6)'); g.fillStyle = s; g.fillRect(0, 900, W, 450); poster(g, title, o); const b = box, mv = tx; tx = { face: mv.face, weight: mv.weight }; write(g, l.join(' ').trim(), { x: W / 2, y: H - 100, at: 'bot', w: 900, h: 130, size: 46, weight: 900, lh: 1.3, color: 'rgba(255,246,232,.92)', keep: true }); tx = mv; box = b; sign(g, o, H - 60, 'rgba(255,246,232,.75)'); } },
    soft: { name: '감성 한 줄', n: 1, dim: .12, cat: 'line', multi: true, sample: '조용해서 뭐 하나 보면\n내 신발 끈을 묶어주던 너',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'bot']; pic(g, im[0], 0, 0, W, H, o.p(0)); floor(g); const F = FACES.batang; const r = write(g, body, { x: 110, y, at, w: 860, h: 640, size: 62 * o.k, face: F[1], weight: F[2], align: 'left', lh: 1.55, glow: true }); if (by) write(g, by, { x: 110, y: r.bottom + 20, at: 'top', w: 800, h: 60, size: 34, face: F[1], weight: F[2], align: 'left', glow: true }); sign(g, o, H - 80, 'rgba(255,255,255,.75)', F[1]); } },
    frame: { name: '바탕 + 사진 + 글', n: 1, dim: 0, cat: 'line', multi: true, bg: '#0d0d0d', sample: '아무도 안 보는 날에도\n혼자 연습하던 *그 시절*',
      draw(g, im, o) { base(g); if (back[0] !== '#' && im[0]) wash(g, im[0], 0, 0, W, H); const keep = back; back = back[0] === '#' ? back : 'none'; pic(g, im[0], ...FRAME, { ...o.p(0), clear: true }); back = keep;
        const y = Math.max(shown[3], 700) + 46, ink = light() ? '#111' : '#fff', r = write(g, o.text.trim(), { x: W / 2, y, at: 'top', w: 920, h: H - 100 - y, size: 60 * o.k, weight: 700, lh: 1.34, color: ink }); if (o.name) { g.font = `500 30px ${SANS}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.globalAlpha = .6; g.fillStyle = ink; g.fillText('@' + o.name.replace(/^@/, ''), 64, H - 62); g.globalAlpha = 1; } } },
    say: { name: '가운데 한마디', n: 1, dim: .05, cat: 'cover', multi: true, sample: '새해 계획표\n뭐하러 세움??',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); floor(g); const y = { top: 330, mid: 760, bot: 1130 }[o.pos || 'bot'], r = write(g, o.text.trim(), { x: W / 2, y, at: 'bot', w: 920, h: 460, size: 88 * o.k, lh: 1.25, glow: true }); write(g, o.name || '', { x: W / 2, y: r.bottom + 14, at: 'top', w: 700, h: 60, size: 42, weight: 900, lh: 1.3, glow: true }); } },
    // 사진 한 장이 두 장에 걸쳐 이어져서 옆으로 넘기게 되는 틀 (i가 짝수면 왼쪽 반, 홀수면 오른쪽 반)
    wide: { name: '두 장에 이어지는 사진', n: 1, dim: .1, cat: 'cover', multi: true, sample: '올해의 나는\n여기까지 왔고\n\n내년의 나는\n저기까지 간다',
      draw(g, im, o) { pic(g, im[0], -(o.i % 2) * W, 0, W * 2, H, o.p(0)); floor(g); write(g, o.text.trim(), { x: 100, y: { top: 480, mid: 800, bot: 1200 }[o.pos || 'bot'], at: 'bot', w: 880, h: 520, size: 84 * o.k, weight: 800, align: 'left', lh: 1.28, glow: true }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    // 마지막 장: 저장·댓글·공유를 부탁하는 한마디. 목록에는 안 나오고 여러 장 뒤에 붙는다
    end: { name: '끝 장', n: 1, dim: .62, cat: 'end', sample: '',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, { ...o.p(0), dim: Math.max(.55, o.p(0).dim || 0) }); const y = 470 + (o.dy || 0), x = W / 2 + (o.dx || 0); g.save(); g.translate(x, y); g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineJoin = g.lineCap = 'round'; g.beginPath();
        if (o.end === 'save') { g.moveTo(-42, -56); g.lineTo(42, -56); g.lineTo(42, 56); g.lineTo(0, 18); g.lineTo(-42, 56); g.closePath(); } else if (o.end === 'talk') { g.arc(0, 0, 54, Math.PI * .42, Math.PI * 2.25); g.lineTo(52, 54); g.closePath(); } else { g.moveTo(-58, -44); g.lineTo(60, -44); g.lineTo(2, 58); g.lineTo(-14, 0); g.closePath(); g.moveTo(-14, 0); g.lineTo(60, -44); }
        g.stroke(); g.restore(); write(g, o.text.trim(), { x: W / 2, y: 610, at: 'top', w: 860, h: 460, size: 68 * o.k, weight: 700, lh: 1.42, glow: true }); sign(g, o, H - 90, 'rgba(255,255,255,.85)'); } },
    bar: { name: '세로줄 제목', n: 1, dim: .05, cat: 'cover', sample: "'올해도 못 지켰어!'\n새해 계획 지키는\n방법 총정리",
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); floor(g); const r = write(g, o.text.trim(), { x: 104, y: { top: 480, mid: 800, bot: 1240 }[o.pos || 'bot'], at: 'bot', w: 920, h: 480, size: 104 * o.k, weight: 900, align: 'left', lh: 1.13, glow: true }); g.fillStyle = tx.color || '#fff'; g.fillRect(64 + (tx.dx || 0), r.top + 14 + (tx.dy || 0), 9, r.bottom - r.top - 28); sign(g, o, H - 54, 'rgba(255,255,255,.9)'); } },
    duo: { name: '굵게 + 얇게', n: 1, dim: .12, cat: 'cover', sample: '"이게 된다고..?"\n10분 습관 모음.zip',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); floor(g); const l = rows(o.text), a = l.shift() || '', y = { top: 300, mid: 640, bot: 940 }[o.pos || 'bot']; write(g, o.name || '', { x: 100, y: y - 16, at: 'bot', w: 700, h: 60, size: 36, weight: 900, align: 'left', lh: 1.3, glow: true }); const r = write(g, a, { x: 100, y, at: 'top', w: 900, h: 230, size: 88 * o.k, weight: 900, align: 'left', lh: 1.25, glow: true }); write(g, l.join('\n'), { x: 100, y: r.bottom + 10, at: 'top', w: 900, h: 220, size: 80 * o.k, weight: 400, align: 'left', lh: 1.25, glow: true }); } },
    inset: { name: '작은 사진 얹기', n: 2, dim: .02, cat: 'cover', sample: '“이번엔 진짜 할 거야”\n작년에도 한 말에\n친구 “표정 관리 안 됨”',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const s = g.createLinearGradient(0, 700, 0, 1130); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, '#000'); g.fillStyle = s; g.fillRect(0, 700, W, 430); g.fillStyle = '#000'; g.fillRect(0, 1129, W, 221); framed(g, im[1], [70, 400, 350, 440], o.p(1), 10);
        const l = rows(o.text); if (l.length > 1 && !/\*/.test(o.text)) l[l.length - 1] = `*${l[l.length - 1]}*`; write(g, l.join('\n'), { x: 94, y: 880, at: 'top', w: 900, h: 320, size: 72 * o.k, align: 'left', lh: 1.28, glow: true }); if (o.name) sign(g, o, H - 70, 'rgba(255,255,255,.6)', SERIF); } },
    strips: { name: '세로 네 칸', n: 4, dim: .04, cat: 'cover', sample: '월요일 아침 내 표정\n1명만 선택',
      draw(g, im, o) { base(g); STRIPS.forEach((r, i) => pic(g, im[i], ...r, o.p(i))); floor(g); write(g, o.text.trim(), { x: 64, y: { top: 330, mid: 760, bot: 1220 }[o.pos || 'bot'], at: 'bot', w: 960, h: 420, size: 104 * o.k, weight: 900, align: 'left', lh: 1.17, glow: true }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    stagger: { name: '어긋난 두 장', n: 2, dim: 0, light: true, cat: 'list', multi: true, sample: '꿈이 시작되는 곳',
      draw(g, im, o) { base(g); pic(g, im[0], ...STAG[0], o.p(0)); pic(g, im[1], ...STAG[1], o.p(1)); g.save(); g.translate(76, 34); g.rotate(Math.PI / 2); write(g, o.text.trim().replace(/\n+/g, ' '), { x: 0, y: 0, w: 640, h: 90, size: 46 * o.k, weight: 500, align: 'left', lh: 1.1, color: tx.color || (back && !light() ? '#fff' : '#111'), fix: true }); g.restore(); if (o.name) { g.font = `500 26px ${SANS}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#555'; g.fillText(o.name, 60, H - 24); } } },
    topset: { name: '위 제목 + 작은 사진', n: 2, dim: .12, cat: 'cover', sample: '돈 안 들이고 만나는\n옛날 사람들의 표정',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const s = g.createLinearGradient(0, 0, 0, 560); s.addColorStop(0, 'rgba(0,0,0,.6)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, W, 560); write(g, o.name || '', { x: 66, y: 112, w: 700, h: 60, size: 38, weight: 900, align: 'left', glow: true }); write(g, o.text.trim(), { x: 64, y: 160, at: 'top', w: 960, h: 420, size: 96 * o.k, weight: 900, align: 'left', lh: 1.35, glow: true }); framed(g, im[1], TOPIN, o.p(1), 5); } },
    scrap: { name: '스크랩북', n: 3, dim: 0, light: true, cat: 'list', sample: '오늘 하루도\n잘 붙여 뒀다',
      draw(g, im, o) { paper(g); const tilt = [-.035, .045, -.02], seat = [[330, 96, 170, 44, -.05], [800, 296, 150, 42, .12], [300, 760, 150, 42, -.09]];
        [0, 2, 1].forEach(i => { const [x, y, w, h] = SCRAP[i]; g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(tilt[i]); g.translate(-x - w / 2, -y - h / 2); framed(g, im[i], SCRAP[i], o.p(i), 16); g.restore(); });
        for (const [x, y, w, h, a] of seat) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(233,214,160,.82)'; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-w / 2, -h / 2, w, 6); g.restore(); }
        const F = FACES.gaegu; write(g, o.text.trim(), { x: 790, y: 1060, w: 420, h: 300, size: 72 * o.k, face: F[1], weight: F[2], lh: 1.22, color: tx.color || '#2a2622' }); if (o.name) sign(g, o, H - 50, 'rgba(60,50,40,.65)'); } },
    memo: { name: '휴대폰 메모', n: 0, cat: 'line', sample: '올해 배운 것\n- 미루면 두 배로 돌아온다\n- 잠은 진짜 보약이다\n- 먼저 연락하면 손해 안 본다\n- 계획은 작을수록 지켜진다',
      draw(g, im, o) { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, W, H); const d = new Date(), l = o.text.trim().split('\n'), a = l.shift() || ''; g.fillStyle = '#e0a100'; g.font = `500 40px ${SANS}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('‹ 메모', 60, 96); g.textAlign = 'right'; g.fillText('완료', 1020, 96); g.textAlign = 'center'; g.fillStyle = '#a3a19a'; g.font = `400 28px ${SANS}`; g.fillText(`${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`, W / 2, 190);
        const r = write(g, a, { x: 70, y: 250, at: 'top', w: 940, h: 260, size: 74 * o.k, weight: 900, align: 'left', lh: 1.25, color: tx.color || '#1b1a18' }), k = tx.color; write(g, l.join('\n'), { x: 70, y: r.bottom + 34, at: 'top', w: 940, h: H - 110 - r.bottom - 34, size: 48 * o.k, weight: 400, align: 'left', lh: 1.55, color: k || '#2c2a27' }); if (o.name) sign(g, o, H - 50, '#a3a19a'); } },
    side: { name: '좌우 두 장', n: 2, dim: .02, cat: 'cover', sample: '계획 세우는 나와\n지키는 날의 나',
      draw(g, im, o) { base(g); SIDE.forEach((r, i) => pic(g, im[i], ...r, o.p(i))); shade(g, 560, H, .86); const r = write(g, o.text.trim(), { x: 96, y: { top: 330, mid: 760, bot: 1160 }[o.pos || 'bot'], at: 'bot', w: 900, h: 400, size: 82 * o.k, weight: 700, align: 'left', lh: 1.16, glow: true });
        if (o.name) { const y = r.top - 34, up = tx.dy || 0, l = tx.dx || 0; g.fillStyle = '#58d5dc'; g.beginPath(); g.arc(109 + l, y + up, 11, 0, 7); g.fill(); g.font = `700 32px ${SANS}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = light() ? '#111' : '#fff'; g.fillText(o.name, 130 + l, y + up); } } },
    slash: { name: '비스듬한 세 칸', n: 3, dim: .03, cat: 'cover', sample: '올해 절대 놓치면\n안 되는 순간 알려드립니다.',
      draw(g, im, o) { slanted(g, im, o); } },
    item: { name: '표지 + 번호 소개', n: 1, dim: .1, cat: 'list', multi: true, sample: '겨울에 꼭 만나야 하는\n사람 유형 알려드립니다.\n\n붕어빵 아저씨\n세 개 사면 하나 더 주시는 분!\n눈 마주치면 이미 단골이에요.\n\n장갑 한 짝 친구\n한 짝씩 나눠 끼자는 사람.\n놓치면 손이 시려요.',
      draw(g, im, o) { if (!o.i) return slanted(g, im, o); pic(g, im[0], 0, 0, W, H, o.p(0)); shade(g, 700, H, .72); const l = rows(o.text), a = l.shift() || '', body = l.join('\n'), hue = tx.color || '#ffe45c', f = body && fit(g, body, { w: 800, h: 210, size: 34 * o.k, weight: 700, lh: 1.42 });
        if (f) { const bh = f.height + 52, bw = Math.max(...f.lines.map(x => g.measureText(bare(x)).width)) + 60, y = H - 76 - bh; g.fillStyle = 'rgba(0,0,0,.92)'; g.fillRect((W - bw) / 2 + (tx.dx || 0), y + (tx.dy || 0), bw, bh); const mv = tx; tx = { ...mv, face: '', color: '' }; write(g, body, { x: W / 2, y: y + 26, at: 'top', w: 800, h: 210, size: 34 * o.k, weight: 700, lh: 1.42 }); tx = mv; }
        const y = H - 98 - (f ? f.height + 52 : 0), D = FACES.dot, r = write(g, a, { x: W / 2, y, at: 'bot', w: 900, h: 150, size: 68 * o.k, face: D[1], weight: D[2], lh: 1.2, color: hue, glow: true }), cy = r.top - 38 + (tx.dy || 0), cx = W / 2 + (tx.dx || 0); g.strokeStyle = g.fillStyle = hue; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 21, 0, 7); g.stroke(); g.font = `500 26px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.i, cx, cy + 1); box[0] -= 60; } },
    trio: { name: '크게 하나, 작게 둘', n: 3, dim: .02, cat: 'cover', sample: '사진 세 장이면\n하루가 다 보여요',
      draw(g, im, o) { base(g); TRIO.forEach((r, i) => pic(g, im[i], ...r, o.p(i))); shade(g, 400, 792, .72); write(g, o.text.trim(), { x: 64, y: 752, at: 'bot', w: 960, h: 330, size: 88 * o.k, weight: 900, align: 'left', lh: 1.2, glow: true }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    bands: { name: '가로 세 칸', n: 3, dim: .04, cat: 'cover', sample: '아침, 점심, 저녁\n표정이 다 다른 날',
      draw(g, im, o) { base(g); BANDS.forEach((r, i) => pic(g, im[i], ...r, o.p(i))); floor(g); write(g, o.text.trim(), { x: 64, y: { top: 330, mid: 760, bot: 1240 }[o.pos || 'bot'], at: 'bot', w: 960, h: 340, size: 92 * o.k, weight: 900, align: 'left', lh: 1.18, glow: true }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    news: { name: '빨간 말머리', n: 1, dim: .1, cat: 'cover', sample: '긴급 속보\n3일째 운동한 사람\n“사실 전부 산책이었다?”',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); floor(g); const l = rows(o.text), tag = l.length > 1 ? l.shift() : ''; const r = write(g, l.join('\n'), { x: 64, y: { top: 480, mid: 800, bot: 1190 }[o.pos || 'bot'], at: 'bot', w: 960, h: 470, size: 92 * o.k, weight: 700, align: 'left', lh: 1.2, glow: true });
        if (tag) { const f = fit(g, tag, { w: 700, h: 80, size: 64 * o.k, weight: 700, lh: 1.2 }), w = g.measureText(bare(tag)).width; g.save(); g.translate(64 + (tx.dx || 0), r.top - 112 + (tx.dy || 0)); g.fillStyle = '#b5211a'; g.fillRect(0, 0, w + 56, 98); g.transform(1, 0, -.18, 1, 0, 0); const mv = tx; tx = { face: mv.face, weight: mv.weight }; write(g, tag, { x: 40, y: 50, w: 700, h: 80, size: 64 * o.k, lh: 1.2, align: 'left', color: '#fff', keep: true }); tx = mv; g.restore(); box = [r.top - 112, r.bottom]; } sign(g, o, H - 70, 'rgba(255,255,255,.8)'); } },
    pair: { name: '겹친 사진 두 장', n: 2, dim: 0, cat: 'list', multi: true, sample: '*오늘의 기록*',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, { ...o.p(0), z: 1.7, dim: .78 }); framed(g, im[0], [130, 120, 570, 600], o.p(0), 3); framed(g, im[1], [470, 530, 480, 560], o.p(1), 3); write(g, o.text.trim(), { x: 116, y: 1130, at: 'top', w: 850, h: 110, size: 52 * o.k, align: 'left', lh: 1.2, glow: true }); foot(g, o, H - 72); } },
    cal: { name: '색깔 달력', n: 0, cat: 'list', sample: '2027년 1월 운동 달력\n3일씩만 버텨요\n1~3, 11~13: 작심삼일 구간\n4~10: 슬슬 핑계가 나오는 때\n14~31: 이제 몸이 먼저 나가요',
      draw(g, im, o) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const d = calendar(o.text), f = { align: 'left' }; g.fillStyle = '#e8e8e8'; g.fillRect(60, 74, 9, 158); write(g, d.head, { x: 96, y: 104, w: 900, h: 60, size: 36, weight: 400, ...f }); write(g, d.title, { x: 96, y: 186, w: 924, h: 110, size: 80 * o.k, weight: 900, lh: 1.15, ...f });
        const cw = 137.2, n = Math.ceil((d.first + d.last) / 7), ch = Math.min(138, 760 / n); [...'일월화수목금토'].forEach((t, i) => write(g, t, { x: 60 + cw * (i + .5) - 4, y: 292, w: 90, h: 50, size: 28, weight: 400, color: i ? i === 6 ? '#8fb4e8' : '#ddd' : '#e59a8f', keep: true }));
        for (let i = 1; i <= d.last; i++) { const k = d.first + i - 1, x = 60 + (k % 7) * cw, y = 325 + Math.floor(k / 7) * ch, s = d.sets.findIndex(v => v[2].has(i)); g.fillStyle = s < 0 ? '#2b2d30' : DAYC[s]; g.beginPath(); g.roundRect(x, y, cw - 8, ch - 8, 14); g.fill(); write(g, String(i), { x: x + (cw - 8) / 2, y: y + (ch - 8) / 2 + 2, w: 110, h: 90, size: 50, color: s < 0 ? '#c9c9c9' : s === 2 ? '#fff' : '#17181a', keep: true }); }
        d.sets.forEach(([a, b], i) => { const y = 325 + n * ch + 36 + i * 50; g.fillStyle = DAYC[i]; g.beginPath(); g.roundRect(60, y - 14, 30, 30, 6); g.fill(); write(g, a + (/일/.test(a) ? '' : '일'), { x: 106, y: y + 2, w: 290, h: 46, size: 33, ...f, keep: true }); write(g, b, { x: 410, y: y + 2, w: 610, h: 46, size: 33, weight: 400, ...f, keep: true }); }); sign(g, o, H - 44, '#fff'); } },
    joke: { cat: 'cover', name: '제목 + 한마디', n: 1, dim: .08, sample: '힘들게 구한\n운동 습관들.\n:3일 됐음.',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); floor(g); const l = rows(o.text), sub = l.length > 1 ? l.pop() : '', base = { top: 480, mid: 800, bot: sub ? 1120 : 1210 }[o.pos || 'bot'];
        const r = write(g, l.join('\n'), { x: 90, y: base, at: 'bot', w: 900, h: 480, size: 116 * o.k, face: FAT, weight: 400, align: 'left', lh: 1.14, stroke: .07 });
        if (sub) { const f = fit(g, sub, { w: 860, h: 130, size: 54 * o.k, weight: 500, lh: 1.3 }); const w = Math.max(...f.lines.map(x => g.measureText(bare(x)).width)); g.fillStyle = 'rgba(0,0,0,.78)'; g.beginPath(); g.roundRect(90 + (tx.dx || 0), r.bottom + 14 + (tx.dy || 0), w + 36, f.height + 14, 12); g.fill(); write(g, sub, { x: 108, y: r.bottom + 21, at: 'top', w: 860, h: 130, size: 54 * o.k, weight: 500, align: 'left', lh: 1.3, keep: true }); } sign(g, o, H - 50, 'rgba(255,255,255,.8)'); } },
    dark: { cat: 'line', name: '흑백 사진 한 줄', n: 1, dim: .55, gray: true, multi: true, sample: '아무도 안 보는 날에도\n나는 나를 보고 있다',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'mid']; pic(g, im[0], 0, 0, W, H, o.p(0)); const r = write(g, body, { x: W / 2, y, at, w: 880, h: 760, size: 54 * o.k, face: SERIF, lh: 1.6, glow: true }); if (by) write(g, by, { x: W / 2, y: r.bottom + 30, at: 'top', w: 800, h: 60, size: 34, weight: 500, glow: true }); sign(g, o, H - 90, 'rgba(255,255,255,.8)'); } },
    quote: { cat: 'line', name: '명화와 명언', n: 1, dim: .58, multi: true, sample: '준비한 사람 앞에서만\n기회는 얼굴을 드러낸다',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'mid']; pic(g, im[0], 0, 0, W, H, o.p(0)); const q = /^["“]/.test(body) ? body : `“${body}”`; const r = write(g, q, { x: W / 2, y, at, w: 880, h: 760, size: 62 * o.k, face: SERIF, lh: 1.6, glow: true }); if (by) write(g, '— ' + by, { x: W / 2, y: r.bottom + 34, at: 'top', w: 800, h: 60, size: 38, face: SERIF, color: '#e8e4dc', glow: true }); sign(g, o, H - 90, 'rgba(255,255,255,.7)', SERIF); } },
    title: { cat: 'cover', name: '표지 제목', n: 1, dim: .42, gray: true, sample: '“운동보다 먼저”\n체력이 되는 습관 5',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const l = o.text.trim().split('\n'), a = l.length > 1 ? l[0] : '', b = l.length > 1 ? l.slice(1).join('\n') : l[0]; const pos = o.pos || 'bot', base = pos === 'top' ? 420 : pos === 'mid' ? 760 : H - 190;
        const r = write(g, b, { x: 80, y: base, at: 'bot', w: 920, h: 420, size: 92 * o.k, weight: 900, align: 'left', lh: 1.25, glow: true }); write(g, a, { x: 80, y: r.top - 8, at: 'bot', w: 920, h: 160, size: 58 * o.k, align: 'left', lh: 1.3, glow: true });
        if (o.name) { g.font = `500 28px ${SANS}`; g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(o.name, 82, r.bottom + 36); } } },
    noti: { cat: 'fun', name: '알림창', n: 1, dim: .18, gray: true, sample: '미래의 나: 멈추지 마. 거의 다 왔어.',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); let y0 = { top: 200, mid: 560, bot: 1020 }[o.pos || 'mid']; const [who, body] = label(o.text.trim()), from = who || '나';
        const f = fit(g, body, { w: 660, h: 260, size: 42 * o.k, weight: 500, lh: 1.35 }), h = Math.max(176, f.height + 112); y0 = Math.min(y0, H - h - 130);
        g.save(); g.translate(tx.dx || 0, tx.dy || 0); const mv = tx; tx = {}; g.fillStyle = 'rgba(58,58,60,.92)'; g.beginPath(); g.roundRect(70, y0, 940, h, 66); g.fill();
        g.fillStyle = '#8e8e93'; g.beginPath(); g.arc(166, y0 + h / 2, 56, 0, 7); g.fill(); write(g, [...from][0], { x: 166, y: y0 + h / 2 + 2, w: 110, h: 90, size: 52, weight: 500, keep: true });
        write(g, from, { x: 254, y: y0 + 28, at: 'top', w: 560, h: 60, size: 42, align: 'left', lh: 1.3, keep: true }); g.font = `400 30px ${SANS}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#c7c7cc'; g.fillText('지금', 964, y0 + 56);
        write(g, body, { x: 254, y: y0 + 86, at: 'top', w: 660, h: 260, size: 42 * o.k, weight: 500, align: 'left', lh: 1.35, color: '#f2f2f7', keep: true }); tx = mv; g.restore(); box = [y0, y0 + h]; sign(g, o, H - 80, 'rgba(255,255,255,.8)'); } },
    mark: { cat: 'cover', name: '형광펜 글', n: 1, dim: .15, deco: 'box', multi: true, sample: '남들 쉴 때 하는 게\n결국 차이가 된다',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'bot']; pic(g, im[0], 0, 0, W, H, o.p(0)); const r = write(g, body, { x: 90, y, at, w: 860, h: 700, size: 70 * o.k, weight: 900, align: 'left', lh: 1.45 }); if (by) write(g, by, { x: 90, y: r.bottom + 24, at: 'top', w: 800, h: 60, size: 34, align: 'left' }); sign(g, o, H - 70, 'rgba(255,255,255,.9)'); } },
    post: { cat: 'line', name: '글 카드', n: 1, dim: .35, sample: '요즘 깨달은 것.\n\n바쁜 사람은 시간이 없는 게 아니라 순서가 없는 거였다.',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const f = fit(g, o.text.trim(), { w: 760, h: 820, size: 46 * o.k, weight: 500, lh: 1.5, face: tx.face }), h = f.height + 250, y0 = Math.max(60, { top: 110, mid: (H - h) / 2, bot: H - h - 110 }[o.pos || 'mid']), n = o.name || '나';
        g.save(); g.translate(tx.dx || 0, tx.dy || 0); const mv = tx; tx = {}; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(90, y0, 900, h, 36); g.fill(); g.fillStyle = '#17181a'; g.beginPath(); g.arc(196, y0 + 112, 46, 0, 7); g.fill();
        write(g, [...n.replace(/^@/, '')][0] || '나', { x: 196, y: y0 + 114, w: 80, h: 80, size: 42, keep: true }); write(g, n, { x: 266, y: y0 + 112, w: 640, h: 70, size: 38, align: 'left', color: '#111', keep: true });
        write(g, o.text.trim(), { x: 152, y: y0 + 186, at: 'top', w: 760, h: 820, size: 46 * o.k, weight: 500, face: mv.face, align: 'left', lh: 1.5, color: '#111', keep: true }); tx = mv; g.restore(); box = [y0, y0 + h]; } },
    list: { cat: 'list', name: '번호 정리', n: 1, dim: .68, gray: true, sample: '하루가 바뀌는 순서\n일어나면 물 한 잔\n폰보다 창문 먼저\n제일 싫은 일부터\n10분만 걷기',
      draw(g, im, o) { pic(g, im[0], 0, 0, W, H, o.p(0)); const l = o.text.trim().split('\n').map(x => x.trim()).filter(Boolean), [t, ...r] = l.length > 1 ? l : ['', ...l], rest = r.slice(0, 9), row = Math.min(190, 900 / rest.length), size = Math.min(54 * o.k, row * .42), y0 = 190;
        write(g, t, { x: 90, y: y0, w: 900, h: 190, size: 78 * o.k, weight: 900, align: 'left', lh: 1.25 }); rest.forEach((x, i) => { const y = 330 + row * (i + .5); write(g, String(i + 1), { x: 90, y, w: 80, h: 90, size: size * 1.25, face: FAT, weight: 400, align: 'left', color: '#ffe45c', keep: true }); write(g, x.replace(/^(\d+[.)]|[-•·])\s*/, ''), { x: 180, y, w: 810, h: row * .92, size, align: 'left', lh: 1.3 }); }); sign(g, o, H - 50, 'rgba(255,255,255,.8)'); } },
    black: { cat: 'line', name: '검은 바탕', n: 0, multi: true, sample: '오늘도.\n그냥.\n한다.',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'mid']; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const r = write(g, body, { x: W / 2, y, at, w: 820, h: 860, size: 44 * o.k, weight: 400, lh: 1.65, color: '#f2f2f2' }); if (by) write(g, by, { x: W / 2, y: r.bottom + 30, at: 'top', w: 800, h: 50, size: 30, weight: 400, color: '#a5a5a5' }); sign(g, o, H - 100, '#d0d0d0'); } },
    paper: { cat: 'line', name: '종이', n: 0, multi: true, sample: '습관은 조용히 쌓이고\n결과는 한꺼번에 온다',
      draw(g, im, o) { const { body, by } = byline(o.text), [y, at] = AT[o.pos || 'mid']; paper(g); const r = write(g, /^["“]/.test(body) ? body : `“${body}”`, { x: 120, y, at, w: 840, h: 860, size: 54 * o.k, face: SERIF, align: 'left', lh: 1.75, color: '#2b251d' }); if (by) write(g, '- ' + by, { x: 160, y: r.bottom + 60, at: 'top', w: 760, h: 50, size: 36, face: SERIF, align: 'left', color: '#4b4337' }); sign(g, o, H - 100, '#5b5245', SERIF); } },
    four: { cat: 'line', name: '네 칸', n: 4, dim: .25, gray: true, sample: '운동',
      draw(g, im, o) { for (let i = 0; i < 4; i++) pic(g, im[i], (i % 2) * 541, (i >> 1) * 676, 539, 674, o.p(i)); write(g, o.text, { x: W / 2, y: H / 2, w: 940, h: 420, size: 96 * o.k, weight: 900, lh: 1.25, stroke: .16 }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    face: { cat: 'fun', name: '말풍선 짤', n: 1, dim: 0, halves: true, sample: '월요일이 온다고?\n\n벌써 왔는데요',
      draw(g, im, o) { const [a, b] = halves(o.text); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        if (b) { pic(g, im[0], 0, 330, W, 690, o.p(0)); bubble(g, a, 190, 1, o.k); bubble(g, b, 1160, -1, o.k); }
        else { pic(g, im[0], 0, 0, W, H, o.p(0)); write(g, a, { x: W / 2, y: H - 90, at: 'bot', w: 980, h: 420, size: 100 * o.k, face: FAT, weight: 400, lh: 1.2, stroke: .2 }); }
        if (o.name) { g.font = `500 24px ${SANS}`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(o.name, W - 60, H - 36); } } },
    talk: { cat: 'fun', name: '두 사람 대화', n: 1, dim: .12, halves: true, sample: '다들 저보다\n빨리 가요\n\n결승선이\n다를 뿐이다',
      draw(g, im, o) { const [a, b] = halves(o.text); pic(g, im[0], 0, 0, W, H, o.p(0)); const s = g.createLinearGradient(0, 0, 0, 620); s.addColorStop(0, 'rgba(0,0,0,.82)'); s.addColorStop(.6, 'rgba(0,0,0,.6)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, W, 620);
        write(g, a, { x: 280, y: 110, at: 'top', w: 430, h: 350, size: 48 * o.k, glow: true }); write(g, b, { x: 800, y: 190, at: 'top', w: 430, h: 350, size: 48 * o.k, glow: true }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    two: { cat: 'fun', name: '위아래 두 칸', n: 2, dim: .25, gray: true, halves: true, sample: '보통 사람: 내일부터 한다\n\n되는 사람: 어제부터 했다',
      draw(g, im, o) { halves(o.text).forEach((t, i) => { const y = i * 677, [l, b] = label(t); pic(g, im[i], 0, y, W, 673, o.p(i)); const s = g.createLinearGradient(0, y + 380, 0, y + 673); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = s; g.fillRect(0, y + 380, W, 293);
        if (l) { write(g, l, { x: 60, y: y + 26, at: 'top', w: 900, h: 90, size: 58, face: FAT, weight: 400, align: 'left', lh: 1.2, color: '#ffe45c', stroke: .18, fix: true }); write(g, b, { x: W / 2, y: y + 636, at: 'bot', w: 960, h: 260, size: 58 * o.k, lh: 1.35, stroke: .14 }); }
        else write(g, b, { x: W / 2, y: y + 370, w: 940, h: 300, size: 58 * o.k, face: SERIF, lh: 1.5, glow: true }); }); if (o.name) { g.font = `500 26px ${SANS}`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(o.name, W - 60, 50); } } },
  };
  function draw(canvas, id, images, o, scale) {
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    const g = canvas.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, 0); g.imageSmoothingQuality = 'high';
    const dim = o.dim ?? T[id].dim ?? 0, tone = o.tone ?? T[id].tone ?? (T[id].gray ? 'gray' : 'none'); o = { i: 0, total: 1, ...o };
    tx = { dx: MOVE.includes(id) && !(id === 'cover' && o.i > 0) ? o.dx : 0, dy: MOVE.includes(id) && !(id === 'cover' && o.i > 0) ? o.dy : 0, face: (FACES[o.face] || [])[1], weight: (FACES[o.face] || [])[2], up: SMALL[o.face], color: o.color, deco: o.deco || T[id].deco }; box = null; back = BACK.includes(id) ? o.bg || T[id].bg || '' : ''; if (light() && !tx.color) tx.color = '#111'; if (tx.deco === 'box' && !tx.color) tx.color = '#ffe45c';
    T[id].draw(g, images, { ...o, k: SIZE[o.size || 'm'], p: i => ({ fx: (o.focus && o.focus[i] || [])[0], fy: (o.focus && o.focus[i] || [])[1], z: back && !(o.focus && o.focus[i] || [])[3] ? 1 : (o.focus && o.focus[i] || [])[2], pin: (o.focus && o.focus[i] || [])[3], dim: back ? 0 : id === 'cover' && o.i > 0 ? 0 : dim, tone }) });
  }
  const BACK = ['frame', 'side', 'strips', 'trio', 'bands', 'stagger'];
  const MOVE = ['stat', 'type', 'wide', 'end', 'memo', 'scrap', 'slash', 'item', 'frame', 'side', 'strips', 'trio', 'bands', 'news', 'topset', 'soft', 'cover', 'joke', 'poster', 'say', 'bar', 'duo', 'inset', 'dark', 'quote', 'title', 'noti', 'black', 'paper', 'four', 'mark', 'post'];
  // 그림 칸의 자리 (끌기·확대 계산용)
  const PAIR = [[40, 330, 490, 650], [550, 330, 490, 650]];
  const cells = (id, text, i) => id === 'check' ? [[0, 0, W, 400]] : id === 'dict' ? [[0, 830, W, H - 830]] : id === 'versus' ? [[0, 0, W, 673], [0, 677, W, 673]] : id === 'table' ? [0, 1].map(s => [s * 541, cut2(rows(text)[0] || '') ? 0 : 190, 539, 400]) : id === 'wide' ? [[-((i || 0) % 2) * W, 0, W * 2, H]] : id === 'scrap' ? SCRAP : id === 'slash' || (id === 'item' && !i) ? SLASH : id === 'item' ? [[0, 0, W, H]] : id === 'frame' ? [FRAME] : id === 'side' ? SIDE : id === 'strips' ? STRIPS : id === 'trio' ? TRIO : id === 'bands' ? BANDS : id === 'stagger' ? STAG : id === 'topset' ? [[0, 0, W, H], TOPIN] : id === 'inset' ? [[0, 0, W, H], [70, 400, 350, 440]] : id === 'pair' ? [[130, 120, 570, 600], [470, 530, 480, 560]] : id === 'page' || (id === 'cover' && i > 0) ? PAIR : id === 'four' ? [0, 1, 2, 3].map(i => [(i % 2) * 541, (i >> 1) * 676, 539, 674]) : id === 'two' ? [[0, 0, W, 673], [0, 677, W, 673]] : id === 'face' && halves(text)[1] ? [[0, 330, W, 690]] : T[id].n ? [[0, 0, W, H]] : [];
  const probe = document.createElement('canvas');
  const boxOf = (id, text, o) => { draw(probe, id, [], { ...o, text, dx: 0, dy: 0 }, .02); return box; };
  window.Cards = { cut2, percents, BACK, FACES, MOVE, cells, boxOf, T, draw, FONTS, byline, halves, W, H };
})();
