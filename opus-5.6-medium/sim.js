/* LEAP YEAR: rules only. No drawing, no DOM, so the balance can be tested headlessly. */
(function (root) {
  'use strict';
  const R = 100, C = Math.PI * 2 * R;
  const G = 425, JUMP = 172, DIVE = 340, DIVE_DRIFT = 0.35;
  const TOP = [0, 11, 13.5, 14];            // height of: sprout, bloom, gold, briar
  const SPACING = 24, SEED_COST = 2.4;
  const wrap = d => { d = (d % C + C) % C; return d > C / 2 ? d - C : d; };

  class Sim {
    constructor(rng) { this.rng = rng || Math.random; this.reset(); }
    reset() {
      Object.assign(this, {
        t: 0, x: 0, dist: 0, h: 0, v: 0, mode: 'run', energy: 100, score: 0, chain: 0, bestChain: 0,
        harvested: 0, month: 0, year: 1, leapDay: false, inv: 0, lock: 0, buffer: 0, over: false,
        calm: false, plants: [], events: [], id: 0
      });
      // A ready-made chain, so the first lap already shows what a garden is for.
      for (const x of [105, 160, 212, 262, 390, 440]) this.add(x, 1, 1);
    }
    get level() { return (this.year - 1) * 12 + this.month; }
    get speed() { return 87 * Math.min(1.75, 1 + this.level * 0.032); }
    get drain() { return this.calm || this.leapDay ? 0 : Math.min(9, 2 + this.level * 0.2); }
    emit(type, o) { this.events.push(Object.assign({ type, x: this.x, h: this.h }, o)); }
    add(x, stage, grow) {
      const p = { id: ++this.id, x: (x % C + C) % C, stage, grow: grow || 0, passes: 0, seed: this.rng() };
      p.prev = wrap(p.x - this.x); this.plants.push(p); return p;
    }
    room(x, gap) { return this.plants.every(p => Math.abs(wrap(p.x - x)) >= gap); }
    ahead(min) { // nearest plant in front
      let best = null, bd = 1e9;
      for (const p of this.plants) { const d = (p.x - this.x + C) % C; if (d >= (min || 0) && d < bd) { bd = d; best = p; } }
      return best && { p: best, d: bd };
    }
    landing() { return this.x + DIVE_DRIFT * this.speed * Math.max(0, this.h - 11) / DIVE; }
    under() { // the flower a dive would hit right now
      const x = this.landing();
      return this.plants.find(p => p.grow > 0.6 && Math.abs(wrap(p.x - x)) < 8.5) || null;
    }

    press() {
      if (this.over) return;
      if (this.mode === 'run') this.leap();
      else if (this.mode === 'air' && !(this.v < 0 && this.h < 4)) {
        if (this.lock <= 0) { this.mode = 'dive'; this.emit('dive'); }
      } else this.buffer = 0.13;
    }
    leap() {
      this.mode = 'air'; this.v = JUMP; this.h = 0.01; this.lock = 0.05; this.buffer = 0;
      if (!this.calm && !this.leapDay) this.energy -= SEED_COST;
      const ok = this.room(this.x, SPACING);
      if (ok) this.add(this.x, 1, 0);
      this.emit('leap', { planted: ok });
    }
    harvest(p, dx) {
      const gold = p.stage === 2, perfect = Math.abs(dx) < 3;
      this.chain++; this.harvested++; this.bestChain = Math.max(this.bestChain, this.chain);
      const pts = (gold ? 30 : 10) * this.chain * (perfect ? 2 : 1);
      this.score += pts;
      this.energy = Math.min(100, this.energy + (gold ? 8 : 3.5) + Math.min(this.chain, 10) * 0.8 + (perfect ? 1.5 : 0));
      this.plants.splice(this.plants.indexOf(p), 1);
      this.h = Math.max(this.h, TOP[p.stage]); this.v = JUMP; this.mode = 'air'; this.lock = 0.07; this.buffer = 0;
      this.emit('harvest', { gold, perfect, pts, chain: this.chain, px: p.x, plant: p });
    }
    prick(p) {
      this.energy -= 16; this.inv = 0.8;
      this.plants.splice(this.plants.indexOf(p), 1);
      this.endChain(); this.mode = 'air'; this.v = 85; this.h = Math.max(this.h, 0.5); this.lock = 0.2;
      this.emit('prick', { px: p.x, plant: p });
    }
    endChain() { if (this.chain > 1) this.emit('chainEnd', { chain: this.chain }); this.chain = 0; }

    nextMonth() {
      if (this.leapDay) { this.leapDay = false; this.month = 0; this.year++; }
      else if (this.month === 11) {
        this.leapDay = true; this.score += 1000 * this.year; this.energy = 100;
        this.plants = []; // twelve months survived: one free lap through a golden garden
        for (let x = 60; x < C - 30; x += 46) this.add(this.x + x, 2, 1);
        this.emit('leapDay'); return;
      } else this.month++;
      this.emit('month');
      const briars = Math.min(5, Math.floor((this.level + 1) / 3)), blooms = 2;
      for (let i = 0; i < briars + blooms; i++) {
        for (let tries = 0; tries < 12; tries++) {
          const x = this.x + C * (0.33 + this.rng() * 0.6);
          if (this.room(x, i < briars ? 26 : SPACING)) { this.add(x, i < briars ? 3 : 1, 0); break; }
        }
      }
    }

    step(dt) {
      if (this.over) return;
      this.t += dt; this.inv -= dt; this.lock -= dt; this.buffer -= dt;
      const dx = this.speed * (this.mode === 'dive' ? DIVE_DRIFT : 1) * dt;
      this.x = (this.x + dx) % C; this.dist += dx;
      if (this.mode === 'air') { this.v -= G * dt; this.h += this.v * dt; }
      else if (this.mode === 'dive') { this.v = -DIVE; this.h -= DIVE * dt; }

      const lapT = C / this.speed;
      for (const p of this.plants.slice()) {
        p.grow = Math.min(1, p.grow + dt / (lapT * 0.3));
        const d = wrap(p.x - this.x);      // >0: still in front
        if (p.grow > 0.6) {
          const top = TOP[p.stage], down = this.v < 0 && this.mode !== 'run';
          if (p.stage < 3 && down && this.h <= top && d < 11 && d > -8) { this.harvest(p, d); continue; }
          if (this.inv <= 0) {
            const hit = p.stage === 3 ? Math.abs(d) < 5 && this.h < 11 : Math.abs(d) < 3 && this.h < 6 && !down;
            if (hit) { this.prick(p); continue; }
          }
        }
        if (p.prev > 0 && d <= 0 && d > -50 && p.grow > 0.6) p.due = true;
        if (p.due && d < -12) {            // flown past untouched: it ripens
          p.due = false; p.passes++;
          if (this.leapDay) { /* gold keeps */ }
          else if (p.stage < 3) { p.stage++; p.passes = 0; this.emit('ripen', { plant: p }); }
          else if (p.passes >= 2) this.plants.splice(this.plants.indexOf(p), 1);
        }
        p.prev = d;
      }

      if (this.h <= 0 && this.mode !== 'run') {
        const dived = this.mode === 'dive';
        this.h = 0; this.v = 0; this.mode = 'run'; this.endChain(); this.emit('land', { dived });
        if (this.buffer > 0) this.leap();
      }
      if (this.dist >= C) { this.dist -= C; this.nextMonth(); }
      this.energy -= this.drain * dt;
      if (this.energy <= 0) { this.energy = 0; this.over = true; this.emit('over'); }
    }
  }
  const api = { Sim, R, C, TOP, wrap };
  if (typeof module !== 'undefined') module.exports = api; else root.LeapYear = api;
})(this);
