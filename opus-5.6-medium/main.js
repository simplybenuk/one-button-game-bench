(function () {
  'use strict';
  const { Sim, R, C, wrap } = LeapYear, A = LYAudio;
  const cv = document.getElementById('c'), g = cv.getContext('2d');
  const calmMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2, TILT = -0.2, INK = '#1d1836';
  const MONTHS = ['MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER', 'JANUARY', 'FEBRUARY'];
  const PAL = [ // sky, soil, deep soil, turf, petal, text on soil
    { sky: '#a9dcd0', soil: '#1f4b4a', deep: '#173a3c', turf: '#4fa670', petal: '#ff6b5e', text: '#f4fbe9' },
    { sky: '#62bdea', soil: '#26407f', deep: '#1c3067', turf: '#6bbf59', petal: '#ff4f8b', text: '#f3f8ff' },
    { sky: '#f4a47c', soil: '#54264a', deep: '#421b3b', turf: '#bd4b36', petal: '#14808c', text: '#fff0e2' },
    { sky: '#b4c6ea', soil: '#4b5690', deep: '#3b4579', turf: '#f7f9ff', petal: '#d4215f', text: '#f5f7ff' }
  ];
  const hex = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16));
  const css = c => 'rgb(' + c.map(Math.round).join(',') + ')';
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const PALN = PAL.map(p => { const o = {}; for (const k in p) o[k] = hex(p[k]); return o; });
  const pal = {}; for (const k in PALN[0]) pal[k] = PALN[0][k].slice();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const store = { get(k) { try { return localStorage.getItem('leapyear.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('leapyear.' + k, v); } catch (e) { } } };

  /* ---------- lettering: a small stroke font, so it looks the same everywhere ---------- */
  const F = {
    A: '0602204246|0444', B: '06003041423303|3344453606', C: '4130100105163645', D: '06003041453606', E: '40000646|0333', F: '400006|0333',
    G: '41301001051636454323', H: '0006|4046|0343', I: '0006', J: '404536160504', K: '0006|400346', L: '000646', M: '0600234046', N: '06004640',
    O: '100105163645413010', P: '06003041423303', Q: '100105163645413010|2446', R: '06003041423303|2346', S: '41301001021333444536 1605', T: '0040|2026',
    U: '000516364540', V: '002640', W: '0016233640', X: '0046|4006', Y: '002340|2326', Z: '00400646',
    0: '100105163645413010', 1: '011016', 2: '01103041420646', 3: '01103041423313|33444536 1605', 4: '36300444', 5: '40000333444536 1605', 6: '41301001051636454433 1304', 7: '004016',
    8: '13020110304142334445361605 0413|1333', 9: '0516364541301001021343', '+': '1214|0323', '!': '0004|0606', '-': '0323', '.': '0606', ',': '0607', '/': '0630', "'": '0001'
  };
  const GL = {}; for (const k in F) {
    let w = 0; const s = F[k].replace(/ /g, '').split('|').map(p => { const a = []; for (let i = 0; i < p.length; i += 2) { a.push([+p[i], +p[i + 1]]); w = Math.max(w, +p[i]); } return a; });
    GL[k] = { s, w };
  }
  function textW(t) { let w = 0; for (const ch of t) w += (GL[ch] ? GL[ch].w : 1.4) + 1.9; return w - 1.9; }
  function text(t, x, y, h, col, weight, maxW) { // centred, y = middle
    t = String(t); let u = h / 6; const w = textW(t); if (maxW && w * u > maxW) u = maxW / w;
    g.save(); g.translate(x - w * u / 2, y - 3 * u); g.scale(u, u);
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = weight || 1.15; g.strokeStyle = col; g.beginPath();
    let cx = 0;
    for (const ch of t) {
      const q = GL[ch];
      if (q) for (const s of q.s) s.forEach((p, i) => i ? g.lineTo(cx + p[0], p[1] + (p[0] === s[i - 1][0] && p[1] === s[i - 1][1] ? 0.01 : 0)) : g.moveTo(cx + p[0], p[1]));
      cx += (q ? q.w : 1.4) + 1.9;
    }
    g.stroke(); g.restore();
  }

  /* ---------- state ---------- */
  let W, H, S, cx, cy, dpr;
  const sim = new Sim();
  let phase = 'title', paused = false, overT = 0, clock = 0;
  let best = +store.get('best') || 0, newBest = false, lesson = store.get('learnt') ? 9 : 0, lessonHits = 0, prompt = null, promptA = 0, caption = null;
  let tips = 0, shift = 0, cam = 0, shake = 0, stop = 0, punch = 0, squash = 0, squashV = 0, shownE = 100, shownScore = 0, lowBeep = 0, stepD = 0, chainPop = 0, chainShown = 0, chainFade = 0, dusk = 0, seasonNow = 0, trail = [], bits = [], floats = [], banner = null, flash = 0;
  sim.calm = true;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const r = Math.min(W * 0.435, H * 0.42); S = r / R; cx = W / 2;
    cy = Math.max(H * 0.55, Math.min(H * 0.74, r * 1.78));
  }
  addEventListener('resize', resize); resize();

  function begin() {
    const x0 = sim.x; sim.reset(); shift = wrap(x0); phase = 'play'; newBest = false; shownScore = 0; shownE = 100; bits = []; floats = []; trail = []; banner = null; chainFade = 0; lowBeep = 0;
    sim.calm = lesson < 9; lessonHits = 0; caption = null; prompt = null; A.season(0);
  }
  function press() {
    A.unlock();
    if (paused) { paused = false; A.sleep(false); last = 0; return; }
    if (phase === 'title') { begin(); return; }
    if (phase === 'over') { if (overT > 0.75) begin(); return; }
    prompt = null; sim.press(); drain();
  }
  addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); press(); }, { passive: false });
  addEventListener('keydown', e => { if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); if (!e.repeat) press(); } });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  const sleep = () => { if (phase === 'play') { paused = true; A.sleep(true); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); });
  addEventListener('blur', sleep);

  /* ---------- feedback ---------- */
  function burst(x, h, n, cols, sp, kind) {
    for (let i = 0; i < n; i++) bits.push({ x, h, vx: (Math.random() - 0.5) * sp, vh: Math.random() * sp * 0.8 + sp * 0.12, r: 1 + Math.random() * 1.7, c: cols[i % cols.length], a: 1, life: 0.5 + Math.random() * 0.5, spin: Math.random() * 6, kind });
    if (bits.length > 260) bits.splice(0, bits.length - 260);
  }
  const float = (t, x, h, c, s) => floats.push({ t, x, h, c, s, a: 1.1 });
  function drain() {
    for (const e of sim.events.splice(0)) {
      switch (e.type) {
        case 'leap':
          A.leap(e.planted); squashV = 9; burst(e.x, 1, e.planted ? 5 : 3, [css(pal.turf), css(pal.soil)], 50); break;
        case 'dive': A.dive(); squashV = 6; break;
        case 'land': A.land(e.dived); squash = e.dived ? -0.4 : -0.24; if (e.dived) burst(e.x, 1, 7, [css(pal.turf)], 70); break;
        case 'harvest': {
          A.harvest(e.chain, e.gold, e.perfect); squash = -0.35; squashV = 8; stop = e.gold ? 0.05 : 0.03; punch = e.gold ? 1 : 0.6;
          burst(e.px, 12, e.gold ? 22 : 13, e.gold ? ['#ffc52e', '#fff3c0', '#ff9d2e'] : [css(pal.petal), '#ffd45e'], e.gold ? 150 : 115, 'petal');
          float('+' + e.pts, e.px, 26, INK, e.gold ? 9 : 7); if (e.perfect) { float('PERFECT', e.px, 38, INK, 4.6); burst(e.px, 12, 6, ['#ffffff'], 190); }
          chainShown = e.chain; chainPop = 1; chainFade = 1.4;
          if (lesson < 9 && ++lessonHits >= 3) { lesson = 9; store.set('learnt', 1); caption = { t: 0, calm: true, lines: ['EVERY LEAP', 'PLANTS A FLOWER', 'DIVE ON IT', 'NEXT TIME ROUND'] }; tips = 1; }
          break;
        }
        case 'prick': A.prick(); shake = 1; flash = 0.8; squash = -0.4; burst(e.px, 8, 16, e.plant.stage === 3 ? [INK, '#e0344e'] : [css(pal.petal), css(pal.turf)], 130); break;
        case 'ripen': if (Math.abs(wrap(e.plant.x - sim.x)) < 60) { e.plant.pop = 1; } break;
        case 'month': { const s = Math.floor(sim.month / 3); banner = { t: 0, a: MONTHS[sim.month], b: sim.month === 0 ? 'YEAR ' + sim.year : null }; A.season(s); A.month(); if (tips && sim.level === 2) { tips = 0; caption = { t: 0, lines: ['LEFT ALONE', 'FLOWERS TURN GOLD', 'THEN TO THORNS'] }; } break; }
        case 'leapDay': banner = { t: 0, a: 'LEAP DAY!', b: '+' + 1000 * sim.year }; A.fanfare(); punch = 1.5; for (let i = 0; i < 90; i++) burst(sim.x + (Math.random() - 0.3) * 160, 5 + Math.random() * 40, 1, ['#ffc52e', '#fff', css(pal.petal)], 120, 'petal'); break;
        case 'over': phase = 'over'; overT = 0; A.over(); if (sim.score > best) { best = sim.score; newBest = true; store.set('best', best); } break;
      }
    }
  }

  /* ---------- first-run lesson: slow the world at the two moments that matter ---------- */
  function teach() {
    prompt = null; if (lesson >= 9 || phase !== 'play') return 1;
    if (sim.mode === 'run') { const a = sim.ahead(4); if (a && a.p.stage < 3 && a.d < 17) { prompt = 'LEAP'; return 0.045; } }
    else if (sim.mode === 'air' && sim.lock <= 0 && sim.h > 14) { const u = sim.under(); if (u && u.stage < 3 && wrap(u.x - sim.landing()) < 2.5) { prompt = 'DIVE'; return 0.03; } }
    return 1;
  }

  /* ---------- loop ---------- */
  let last = 0, acc = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    if (!paused) update(dt);
    draw();
  }
  const STEP = 1 / 120;
  function update(dt) {
    clock += dt;
    if (phase === 'play') {
      if (stop > 0) stop -= dt;
      else {
        acc += dt * teach();
        while (acc >= STEP && phase === 'play') {
          acc -= STEP; const x0 = sim.x; sim.step(STEP); drain();
          if (sim.mode === 'run') { const d = stepD; stepD += (sim.x - x0 + C) % C; if (Math.floor(d / 15) !== Math.floor(stepD / 15)) A.step(); }
          if (lesson < 9) { teach(); if (prompt) { acc = Math.min(acc, STEP); break; } }
        }
      }
      if (sim.energy < 25) { lowBeep -= dt; if (lowBeep <= 0) { A.low(); lowBeep = 0.35 + sim.energy / 30; } }
      trail.push([sim.x, sim.h, sim.mode]); if (trail.length > 16) trail.shift();
    } else { overT += dt; }
    const ease = (r) => 1 - Math.exp(-r * dt);
    shift -= shift * ease(7); cam = -(sim.x + shift) / R;
    shownE += (sim.energy - shownE) * ease(9); shownScore += (sim.score - shownScore) * ease(12);
    dusk += ((phase === 'over' ? 0.62 : phase === 'play' ? clamp((28 - sim.energy) / 28, 0, 1) * 0.36 : 0) - dusk) * ease(phase === 'over' ? 3 : 7);
    promptA += ((prompt ? 1 : 0) - promptA) * ease(16);
    shake = Math.max(0, shake - dt * 3); punch = Math.max(0, punch - dt * 5); flash = Math.max(0, flash - dt * 3); chainPop = Math.max(0, chainPop - dt * 5);
    if (sim.chain < 1) chainFade = Math.max(0, chainFade - dt * 1.6);
    squashV += (-squash * 260 - squashV * 17) * dt; squash = clamp(squash + squashV * dt, -0.45, 0.45);
    seasonNow = sim.leapDay ? 0 : Math.floor(sim.month / 3);
    for (const k in pal) pal[k] = mix(pal[k], PALN[seasonNow][k], ease(2.2));
    for (const b of bits) { b.x += b.vx * dt; b.h += b.vh * dt; b.vh -= (b.kind ? 170 : 330) * dt; b.vx *= 1 - 1.4 * dt; if (b.h < 0) { b.h = 0; b.vh *= -0.3; } b.a -= dt / b.life; b.spin += dt * 6; }
    bits = bits.filter(b => b.a > 0);
    for (const f of floats) { f.h += 20 * dt; f.a -= dt * 1.3; } floats = floats.filter(f => f.a > 0);
    if (banner && (banner.t += dt) > 2.2) banner = null;
    if (caption && (caption.t += dt) > 5.5) { caption = null; }
    // Grace period: energy only starts to drain once the lesson caption has gone.
    sim.calm = lesson < 9 || !!(caption && caption.calm);
    for (const p of sim.plants) if (p.pop) p.pop = Math.max(0, p.pop - dt * 3);
  }

  /* ---------- drawing ---------- */
  const at = (x, h, fn) => { g.save(); g.rotate(x / R); g.translate(0, -R - h); fn(); g.restore(); };
  const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  function blob(r, amp, n, rot, c) {
    g.fillStyle = c; g.beginPath();
    for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, q = r + Math.sin(a * n + rot) * amp + Math.sin(a * (n * 2 + 1) - rot * 1.7) * amp * 0.4; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    g.fill();
  }

  function plant(p) {
    const k = p.grow, near = sim.under() === p && sim.mode === 'air', pop = 1 + (p.pop || 0) * 0.35, sway = Math.sin(clock * 2 + p.seed * 9) * 0.06;
    at(p.x, 0, () => {
      // roots
      g.strokeStyle = css(pal.deep); g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath();
      for (const r of [-1, 0, 1]) { g.moveTo(0, 2); g.quadraticCurveTo(r * 2, 7, r * 5 * k, 5 + 8 * k); } g.stroke();
      g.rotate(sway); g.scale(pop, pop);
      if (p.stage === 3) {
        const s = 0.3 + 0.7 * k, live = k > 0.6;
        g.translate(0, -6.2 * s); g.scale(s, s); g.fillStyle = INK; g.beginPath();
        for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + 0.17, r = i % 2 ? 4.4 : 9; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
        if (live) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.17; disc(Math.cos(a) * 8.2, Math.sin(a) * 8.2, 1.15, '#ff3d57'); }
        disc(0, 0, 1.8, '#ff3d57'); return;
      }
      const h = (p.stage === 2 ? 11 : 9) * k;
      g.strokeStyle = seasonNow === 3 ? '#3f8f6b' : css(mix(pal.turf, [20, 50, 40], 0.35)); g.lineWidth = 1.7;
      g.beginPath(); g.moveTo(0, 1); g.lineTo(0, -h); g.stroke();
      if (k > 0.25) { g.beginPath(); g.moveTo(0, -h * 0.25); g.quadraticCurveTo(3, -h * 0.35, 4, -h * 0.6); g.moveTo(0, -h * 0.25); g.quadraticCurveTo(-3, -h * 0.35, -4, -h * 0.6); g.stroke(); }
      g.translate(0, -h);
      const o = clamp((k - 0.35) / 0.4, 0, 1);
      if (o <= 0) { disc(0, 0, 1.6, css(pal.petal)); return; }
      const gold = p.stage === 2, n = gold ? 8 : 5, pr = (gold ? 3.1 : 3) * o, rr = (gold ? 4.9 : 3.8) * o;
      if (near) { g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, rr + pr + 2.6 + Math.sin(clock * 18) * 0.5, 0, TAU); g.stroke(); }
      if (gold) for (let i = 0; i < n; i++) { const a = i / n * TAU; disc(Math.cos(a) * rr, Math.sin(a) * rr, pr + 0.8, '#c95e12'); }
      for (let i = 0; i < n; i++) { const a = i / n * TAU + p.seed; const b = gold ? i / n * TAU : a; disc(Math.cos(b) * rr, Math.sin(b) * rr, pr, gold ? '#ffc52e' : css(pal.petal)); }
      disc(0, 0, (gold ? 3 : 2.3) * o, gold ? '#7a3413' : '#ffd45e');
    });
  }

  function hopper() {
    const over = phase === 'over', run = sim.mode === 'run', blink = Math.sin(clock * 1.7) > 0.985;
    if (sim.inv > 0 && phase === 'play' && Math.floor(clock * 16) % 2) return;
    if (sim.mode === 'dive') for (const q of trail) if (q[2] === 'dive') at(q[0], q[1] + 9, () => { g.globalAlpha = 0.35; disc(0, 0, 4, '#fff'); g.globalAlpha = 1; });
    at(sim.x, sim.h, () => {
      const sq = squash, bob = run && !over ? Math.abs(Math.sin(phase === 'title' ? clock * 3 : stepD / 15 * Math.PI)) * 1.6 : 0;
      const st = clamp(sq + (sim.mode === 'dive' ? 0.25 : 0), -0.45, 0.45);
      g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 1.7;
      const a = stepD / 15 * Math.PI, foot = i => run ? (over ? [i * 3, 0] : [Math.sin(a + i * 1.57) * 4, -Math.max(0, Math.cos(a + i * 1.57)) * 2.4]) : [i * 2.4 - (sim.v > 0 ? 2 : 0), sim.v > 0 ? 1 : -1.5];
      g.beginPath(); for (const i of [-1, 1]) { const f = foot(i); g.moveTo(i * 1.8, -5 - bob); g.lineTo(f[0], f[1]); g.lineTo(f[0] + 1.6, f[1]); } g.stroke();
      g.translate(0, -3 - bob); g.scale(1 - st * 0.7, 1 + st); if (!run) g.rotate(clamp(-sim.v / 900, -0.2, 0.35)); if (over) g.scale(1.1, 0.8);
      // leaf hair
      g.save(); g.translate(0, -11.5); g.rotate(-0.5 - clamp(sim.v / 420, -0.7, 0.5) * -1 + Math.sin(clock * 9) * 0.06);
      for (const q of [-1.05, 0.15]) { g.save(); g.rotate(q); g.fillStyle = over ? '#a58a5a' : '#58b368'; g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 1); g.quadraticCurveTo(-3.4, -4, 0, -8.5); g.quadraticCurveTo(3.4, -4, 0, 1); g.fill(); g.stroke(); g.restore(); }
      g.restore();
      g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, -6, 6.4, 6.2, 0, 0, TAU); g.fill(); g.stroke();
      if (over || blink) { g.lineWidth = 1.1; g.beginPath(); g.moveTo(0.6, -6.4); g.lineTo(2.2, -6.4); g.moveTo(3.8, -6.4); g.lineTo(5.2, -6.4); g.stroke(); }
      else { const ly = sim.mode === 'air' && sim.v < 60 ? 0.8 : 0; disc(1.3, -6.8 + ly, 1.05, INK); disc(4.4, -6.8 + ly, 1.05, INK); }
      disc(-0.6, -4.3, 1.1, '#ff9c8f');
    });
  }

  function core() { // energy, score and progress live in the heart of the planet
    const e = clamp(shownE / 100, 0, 1), low = sim.energy < 25 && phase === 'play', txt = css(pal.text);
    if (phase === 'title') {
      text('LEAP', 0, -34, 27, txt, 1.35); text('YEAR', 0, 3, 27, '#ffc52e', 1.35);
      const k = 1 + Math.sin(clock * 4) * 0.03; g.save(); g.translate(0, 34); g.scale(k, k); text('SPACE / TAP', 0, 0, 7.5, txt, 1.1); g.restore();
      if (best) text('BEST ' + best, 0, 52, 5.5, txt, 1); return;
    }
    if (phase === 'over') {
      const s = sim.score, k = clamp(overT / 0.35, 0, 1), when = MONTHS[sim.month].slice(0, 3);
      g.globalAlpha = k;
      text(newBest ? 'NEW BEST!' : 'BEST ' + best, 0, -50, 7, newBest ? '#ffc52e' : txt, 1.1);
      text(s, 0, -23, 27, txt, 1.3, 118);
      text((sim.leapDay ? 'LEAP DAY' : when) + '  YEAR ' + sim.year, 0, 7, 7.5, txt, 1.1);
      text('LONGEST CHAIN ' + sim.bestChain, 0, 23, 6, txt, 1);
      if (overT > 0.75) { const q = 1 + Math.sin(clock * 5) * 0.04; g.save(); g.translate(0, 46); g.scale(q, q); text('GROW AGAIN', 0, 0, 8.5, '#ffc52e', 1.2); g.restore(); }
      g.globalAlpha = 1; return;
    }
    const r = 50; g.lineCap = 'round';
    g.lineWidth = 8; g.strokeStyle = css(pal.deep); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
    if (e > 0.005) { g.lineWidth = low ? 8 + Math.sin(clock * 14) * 1.5 : 8; g.strokeStyle = low ? '#ff4d5e' : '#ffc52e'; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * e * 0.9999); g.stroke(); }
    text(Math.round(shownScore), 0, -5, 19 * (1 + punch * 0.1), txt, 1.3, 74);
    text(sim.leapDay ? 'LEAP DAY' : MONTHS[sim.month].slice(0, 3), 0, 15, 6.5, txt, 1.1);
    for (let i = 0; i < 12; i++) { // twelve months to the leap day
      const a = -Math.PI / 2 + i / 12 * TAU, done = sim.leapDay || i < sim.month, cur = !sim.leapDay && i === sim.month;
      disc(Math.cos(a) * 62, Math.sin(a) * 62, cur ? 2.4 : 1.7, done || cur ? '#ffc52e' : css(pal.deep));
    }
  }

  function draw() {
    const s = S * (1 + punch * 0.012), jig = calmMotion ? 0 : shake * shake * 5;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = css(pal.sky); g.fillRect(0, 0, W, H);
    g.translate(cx + (Math.random() - 0.5) * jig * S, cy + (Math.random() - 0.5) * jig * S); g.scale(s, s);
    // cut-paper sky: pale rings that turn slower than the ground
    const white = [255, 255, 255], turn = cam * 0.35;
    const dark = mix(pal.sky, pal.soil, 0.09);
    disc(118, -92, 21, css(mix(pal.sky, white, 0.55)));
    blob(232, 9, 5, turn * 5, css(dark)); blob(186, 8, 6, 2 - turn * 6 + cam, css(mix(pal.sky, white, 0.14))); blob(150, 6, 7, cam * 4, css(mix(pal.sky, white, 0.32)));
    g.save(); g.rotate(TILT); g.save(); g.rotate(cam);
    // planet
    blob(R + 0.4, 0.5, 40, 0, css(pal.turf)); blob(R - 4.5, 1.1, 23, 1, css(pal.soil));
    for (let i = 0; i < 26; i++) { const a = i * 2.399, r = 72 + (i * 37 % 19); disc(Math.cos(a) * r, Math.sin(a) * r, 1 + i % 3 * 0.7, css(pal.deep)); }
    if (phase === 'play') { // month line
      const mx = sim.x + (C - sim.dist); at(mx, 0, () => { g.fillStyle = '#ffc52e'; g.fillRect(-1.2, 0, 2.4, 11); });
    }
    for (const p of sim.plants) plant(p);
    // plumb line: where a dive would land now
    if (sim.mode === 'air' && phase === 'play') {
      const x = sim.landing(), u = sim.under(), bad = u && u.stage === 3;
      at(x, 0, () => { g.strokeStyle = bad ? '#e0203f' : INK; g.globalAlpha = u ? 0.95 : 0.45; g.lineWidth = u ? 1.5 : 1; g.setLineDash([2.4, 3]); g.lineCap = 'butt'; g.beginPath(); g.moveTo(0, -1); g.lineTo(0, -Math.max(1, sim.h - 1)); g.stroke(); g.setLineDash([]); g.beginPath(); g.ellipse(0, 0, 4, 1.3, 0, 0, TAU); g.fillStyle = g.strokeStyle; g.fill(); g.globalAlpha = 1; });
    }
    for (const b of bits) at(b.x, b.h, () => { g.globalAlpha = Math.min(1, b.a * 2); if (b.kind) { g.rotate(b.spin); g.fillStyle = b.c; g.beginPath(); g.ellipse(0, 0, b.r * 1.7, b.r * 0.9, 0, 0, TAU); g.fill(); } else disc(0, 0, b.r, b.c); g.globalAlpha = 1; });
    hopper();
    g.restore(); g.restore();

    if (dusk > 0.01) { g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = dusk; g.fillStyle = '#1d1836'; g.fillRect(0, 0, W, H); g.restore(); }
    core();
    // labels stay upright
    const topOf = (x, h) => { const a = (x - sim.x) / R + TILT - Math.PI / 2; return [Math.cos(a) * (R + h), Math.sin(a) * (R + h)]; };
    for (const f of floats) { const q = topOf(f.x - 13, f.h); g.globalAlpha = clamp(f.a * 2, 0, 1); text(f.t, q[0], q[1], f.s, f.c, 1.3); }
    g.globalAlpha = 1;
    // Messages sit beside the planet on wide screens and above it on tall ones.
    const skyTop = -(cy / S), half = W / S / 2, side = half > 178, tx = side ? Math.min(half - 52, 175) : 0;
    const wide = side ? 100 : half * 1.8, ty = side ? -78 : Math.max(skyTop + 11, -R - 88); let line = ty;
    if (phase === 'play') {
      if (banner) {
        g.globalAlpha = clamp((2.2 - banner.t) * 3, 0, 1); text(banner.a, tx, line, 6 + 6 * clamp(banner.t * 6, 0, 1), INK, 1.4, wide);
        if (banner.b) text(banner.b, tx, line += 14, 7, INK, 1.2); line += 16;
      } else if (chainFade > 0 && chainShown > 1) { g.globalAlpha = clamp(chainFade, 0, 1); text(chainShown + ' CHAIN', tx, line, 10 * (1 + chainPop * 0.3), INK, 1.4, wide); line += 16; }
      if (caption && (side || !banner)) {
        g.globalAlpha = clamp((5.5 - caption.t) * 2, 0, 1); const L = caption.lines;
        if (side) L.forEach((l, i) => text(l, tx, ty + 34 + i * 9.5, 5.3, INK, 1.2, wide));
        else { const n = Math.ceil(L.length / 2); text(L.slice(0, n).join(' '), 0, ty + 15, 5.8, INK, 1.2, wide); text(L.slice(n).join(' '), 0, ty + 25, 5.8, INK, 1.2, wide); }
      }
      g.globalAlpha = 1;
    }
    if (promptA > 0.03 && prompt) {
      const q = topOf(sim.x, sim.h + 9), k = 1 + Math.sin(clock * 9) * 0.05;
      g.save(); g.globalAlpha = promptA; g.translate(Math.max(q[0] - 44, -half + 32), Math.max(q[1], skyTop + 14)); g.scale(k, k);
      g.fillStyle = INK; g.beginPath(); const w = 58, h = 21; g.moveTo(-w / 2 + 6, -h / 2); g.arcTo(w / 2, -h / 2, w / 2, h / 2, 6); g.arcTo(w / 2, h / 2, -w / 2, h / 2, 6); g.arcTo(-w / 2, h / 2, -w / 2, -h / 2, 6); g.arcTo(-w / 2, -h / 2, w / 2, -h / 2, 6); g.fill();
      text(prompt, 0, -3.2, 7.5, '#ffc52e', 1.3); text('SPACE / TAP', 0, 5.6, 3.6, '#fff', 1); g.restore();
    }
    if (flash > 0) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = flash * 0.28; g.fillStyle = '#ff3d57'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (paused) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = 'rgba(29,24,54,.6)'; g.fillRect(0, 0, W, H); text('PAUSED', W / 2, H / 2 - 14, 40, '#fff', 1.3, W * 0.8); text('SPACE / TAP', W / 2, H / 2 + 32, 14, '#ffc52e', 1.2); }
  }
  window.__leapyear = { sim, get phase() { return phase; }, get prompt() { return prompt; } };
  requestAnimationFrame(frame);
})();
