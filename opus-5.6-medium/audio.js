/* All sound is synthesised. Harvest notes climb a scale, so a long chain plays a tune. */
(function () {
  'use strict';
  let ac, out, pad = [], noise;
  const ROOT = [261.63, 293.66, 220, 246.94];                        // one key per season
  const SCALE = [[0, 2, 4, 7, 9], [0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 3, 7, 9]];
  const CHORD = [[0, 7, 16], [0, 7, 14], [0, 7, 15], [0, 7, 14]];
  let season = 0;
  const semi = n => Math.pow(2, n / 12);

  function tone(f, len, vol, type, when, slide) {
    if (!ac) return;
    const t = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  function hiss(len, vol, from, to) {
    if (!ac) return;
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + len);
  }
  const A = {
    unlock() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try {
        ac = new AC(); if (ac.state === 'suspended') ac.resume();
        const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = 0.7;
        out.connect(comp); comp.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const lp = ac.createBiquadFilter(), g = ac.createGain();
        lp.type = 'lowpass'; lp.frequency.value = 520; g.gain.value = 0;
        g.gain.linearRampToValueAtTime(0.045, ac.currentTime + 3);
        lp.connect(g); g.connect(out);
        pad = [0, 1, 2].map(i => { const o = ac.createOscillator(); o.type = 'triangle'; o.detune.value = (i - 1) * 6; o.connect(lp); o.start(); return o; });
        A.season(season, true);
      } catch (e) { ac = null; }
    },
    sleep(on) { if (ac) on ? ac.suspend() : ac.resume(); },
    season(s, now) {
      season = s; if (!ac) return;
      pad.forEach((o, i) => o.frequency.setTargetAtTime(ROOT[s] / 2 * semi(CHORD[s][i]), ac.currentTime, now ? 0.01 : 0.6));
    },
    harvest(chain, gold, perfect) {
      const sc = SCALE[season], n = Math.min(chain - 1, 14), f = ROOT[season] * semi(sc[n % 5] + 12 * Math.floor(n / 5));
      tone(f, 0.5, 0.26, 'triangle'); tone(f * 2, 0.25, 0.09, 'sine');
      if (gold) { tone(f * 1.5, 0.6, 0.15, 'triangle', 0.05); tone(f * 2, 0.7, 0.12, 'triangle', 0.1); }
      if (perfect) tone(f * 4, 0.35, 0.05, 'sine', 0.04);
    },
    leap(ok) { tone(ok ? 190 : 130, 0.14, 0.17, 'sine', 0, ok ? 420 : 170); if (ok) tone(ROOT[season] / 2, 0.16, 0.13, 'triangle', 0.03); },
    dive() { hiss(0.13, 0.16, 2400, 500); },
    land(d) { tone(d ? 120 : 95, 0.1, d ? 0.26 : 0.1, 'sine', 0, 50); },
    step() { hiss(0.03, 0.025, 900, 600); },
    prick() { tone(180, 0.28, 0.2, 'sawtooth', 0, 65); hiss(0.2, 0.22, 700, 180); },
    month() { tone(ROOT[season], 0.5, 0.08, 'sine'); tone(ROOT[season] * 1.5, 0.7, 0.08, 'sine', 0.12); },
    fanfare() { [0, 4, 7, 12, 16, 19].forEach((n, i) => tone(ROOT[season] * semi(n), 0.7, 0.16, 'triangle', i * 0.09)); },
    low() { tone(110, 0.12, 0.13, 'sine'); tone(104, 0.14, 0.1, 'sine', 0.16); },
    over() { [7, 3, 0, -5].forEach((n, i) => tone(ROOT[season] * semi(n), 0.7, 0.16, 'triangle', i * 0.17)); }
  };
  window.LYAudio = A;
})();
