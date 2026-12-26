// 카드 틀: 글과 그림으로 1080×1350 게시물을 그린다. 전부 이 기기의 canvas에서 계산한다.
(function () {
  const W = 1080, H = 1350;
  const SANS = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif', SERIF = '"Nanum Myeongjo", AppleMyungjo, "Noto Serif KR", serif', FAT = '"Black Han Sans", "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  const FONTS = { sans: `700 40px ${SANS}`, serif: `700 40px ${SERIF}`, fat: `400 40px ${FAT}` };

  function wrap(g, text, max) {
    const out = [];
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
  // tx: 사용자가 고른 글씨체·글자색과 끌어 옮긴 거리. box: 이번에 그린 글이 차지한 높이(끌기 판정용)
  let tx = {}, box = null;
  function write(g, text, o) {
    if (!text) return { top: o.y, bottom: o.y };
    if (!o.keep) o = { ...o, ...(tx.face ? { face: tx.face, weight: tx.face === FAT ? 400 : o.weight } : {}), ...(tx.color && !o.fix ? { color: tx.color, strokeColor: tx.color === '#111' ? '#fff' : '#000', glow: o.glow && tx.color !== '#111' } : {}) };
    const f = fit(g, text, o), lh = f.size * (o.lh || 1.5);
    const top = o.at === 'top' ? o.y : o.at === 'bot' ? o.y - f.height : o.y - f.height / 2;
    g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.fillStyle = o.color || '#fff';
    box = box ? [Math.min(box[0], top), Math.max(box[1], top + f.height)] : [top, top + f.height]; g.save(); g.translate(tx.dx || 0, tx.dy || 0);
    f.lines.forEach((l, i) => {
      const y = top + lh * (i + .5);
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
      if (o.gray) { g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(x, y, w, h); g.restore(); }
    }
    if (o.dim) { g.fillStyle = `rgba(0,0,0,${o.dim})`; g.fillRect(x, y, w, h); }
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
    const f = fit(g, text, { w: 620, h: 190, size: 62 * k, lh: 1.35 }), tw = Math.max(...f.lines.map(l => g.measureText(l).width));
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
        if (o.name) { g.font = `500 24px ${SANS}`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(o.name, W - 30, H - 28); } } },
    talk: { name: '두 사람 대화', n: 1, dim: .12, halves: true, sample: '다들 저보다\n빨리 가요\n\n결승선이\n다를 뿐이다',
      draw(g, im, o) { const [a, b] = halves(o.text); pic(g, im[0], 0, 0, W, H, o.p(0)); const s = g.createLinearGradient(0, 0, 0, 620); s.addColorStop(0, 'rgba(0,0,0,.82)'); s.addColorStop(.6, 'rgba(0,0,0,.6)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, W, 620);
        write(g, a, { x: 280, y: 110, at: 'top', w: 430, h: 350, size: 48 * o.k, glow: true }); write(g, b, { x: 800, y: 190, at: 'top', w: 430, h: 350, size: 48 * o.k, glow: true }); sign(g, o, H - 60, 'rgba(255,255,255,.85)'); } },
    two: { name: '위아래 두 칸', n: 2, dim: .25, gray: true, halves: true, sample: '보통 사람: 내일부터 한다\n\n되는 사람: 어제부터 했다',
      draw(g, im, o) { halves(o.text).forEach((t, i) => { const y = i * 677, [l, b] = label(t); pic(g, im[i], 0, y, W, 673, o.p(i)); const s = g.createLinearGradient(0, y + 380, 0, y + 673); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = s; g.fillRect(0, y + 380, W, 293);
        if (l) { write(g, l, { x: 36, y: y + 26, at: 'top', w: 900, h: 90, size: 58, face: FAT, weight: 400, align: 'left', lh: 1.2, color: '#ffe45c', stroke: .18, fix: true }); write(g, b, { x: W / 2, y: y + 636, at: 'bot', w: 960, h: 260, size: 58 * o.k, lh: 1.35, stroke: .14 }); }
        else write(g, b, { x: W / 2, y: y + 370, w: 940, h: 300, size: 58 * o.k, face: SERIF, lh: 1.5, glow: true }); }); if (o.name) { g.font = `500 26px ${SANS}`; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(o.name, W - 34, 50); } } },
  };
  function draw(canvas, id, images, o, scale) {
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    const g = canvas.getContext('2d'); g.setTransform(scale, 0, 0, scale, 0, 0); g.imageSmoothingQuality = 'high';
    const dim = o.dim ?? T[id].dim ?? 0, gray = o.gray ?? T[id].gray ?? false;
    tx = { dx: MOVE.includes(id) ? o.dx : 0, dy: MOVE.includes(id) ? o.dy : 0, face: { sans: SANS, serif: SERIF, fat: FAT }[o.face], color: o.color }; box = null;
    T[id].draw(g, images, { ...o, k: SIZE[o.size || 'm'], p: i => ({ fx: (o.focus && o.focus[i] || [])[0], fy: (o.focus && o.focus[i] || [])[1], z: (o.focus && o.focus[i] || [])[2], dim, gray }) });
  }
  const MOVE = ['dark', 'quote', 'title', 'noti', 'black', 'paper', 'four'];
  // 그림 칸의 자리 (끌기·확대 계산용)
  const cells = (id, text) => id === 'four' ? [0, 1, 2, 3].map(i => [(i % 2) * 541, (i >> 1) * 676, 539, 674]) : id === 'two' ? [[0, 0, W, 673], [0, 677, W, 673]] : id === 'face' && halves(text)[1] ? [[0, 330, W, 690]] : T[id].n ? [[0, 0, W, H]] : [];
  const probe = document.createElement('canvas');
  const boxOf = (id, text, o) => { draw(probe, id, [], { ...o, text, dx: 0, dy: 0 }, .02); return box; };
  window.Cards = { MOVE, cells, boxOf, T, draw, FONTS, byline, halves, W, H };
})();
