// Stand-ins made with Web Audio, used only when a recorded file in audio/ cannot load (see audio.js).
const TAU = Math.PI * 2;
export class Sound {
  constructor() { this.on = true; this.beds = {}; this.vol = .9; }
  start() {
    if (this.c) { this.c.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C();
    this.out = c.createGain(); this.out.gain.value = this.on ? this.vol : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -15; k.knee.value = 10; k.ratio.value = 8; k.attack.value = .004; k.release.value = .18; this.out.connect(k).connect(c.destination); this.last = k;
    this.bed = c.createGain(); this.bed.gain.value = .55; this.bed.connect(this.out);
    const n = this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a room to ring in
    const r = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = r.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; }
    this.verb = c.createConvolver(); this.verb.buffer = r; const w = c.createGain(); w.gain.value = .5; this.verb.connect(w).connect(this.out);
  }
  mute(m) { this.on = !m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : this.vol, this.c.currentTime, .05); }
  suspend(v) { if (this.c) v ? this.c.suspend() : this.c.resume(); }
  env(a, d, g = 1, t = 0, dest = this.out, wet = .35) { const c = this.c, n = c.createGain(), T = c.currentTime + t; n.gain.setValueAtTime(0.0001, T); n.gain.exponentialRampToValueAtTime(g, T + a); n.gain.exponentialRampToValueAtTime(.0001, T + a + d); n.connect(dest); if (wet) { const w = c.createGain(); w.gain.value = wet; n.connect(w).connect(this.verb); } return n; }
  osc(type, f, to, t, dur, f2) { const o = this.c.createOscillator(), T = this.c.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + dur); o.connect(to); o.start(T); o.stop(T + dur + .1); return o; }
  hiss(filter, f, q, to, t, dur, f2) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), T = c.currentTime + t; s.buffer = this.noise; s.loop = true; b.type = filter; b.frequency.setValueAtTime(f, T); if (f2) b.frequency.exponentialRampToValueAtTime(f2, T + dur); b.Q.value = q; s.connect(b).connect(to); s.start(T, Math.random() * 2); s.stop(T + dur + .1); return s; }
  // ---- cues ----
  play(n, t = 0) { if (this.c && this.on && this[n + '_']) this[n + '_'](t); }
  bass_(t) { this.osc('sine', 74, this.env(.008, 1.5, .85, t), t, 1.5, 30); this.hiss('lowpass', 260, 1, this.env(.004, .22, .3, t), t, .3); }
  thud_(t) { this.osc('sine', 92, this.env(.004, .32, .6, t), t, .4, 40); }
  knock_(t) { for (const k of [0, .19, .62, 1.05, 1.24]) { const q = t + k; this.osc('sine', 158, this.env(.002, .10, .75, q), q, .15, 88); this.hiss('bandpass', 820, 2.2, this.env(.001, .05, .5, q), q, .08); } }
  tap(n, t = 0) { if (!this.c || !this.on) return; for (let i = 0; i < n; i++) { const q = t + i * .19; this.osc('sine', 158, this.env(.002, .10, .8, q), q, .15, 88); this.hiss('bandpass', 820, 2.2, this.env(.001, .05, .5, q), q, .08); } }
  ring_(t) { for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const q = t + r * 1.9 + i * .048; for (const f of [1130, 1420, 2790]) this.osc('sine', f, this.env(.001, .07, .07, q), q, .1); } }
  mobile_(t) { for (let r = 0; r < 3; r++) for (const [f, d] of [[659, 0], [784, .14], [988, .28]]) { const q = t + r * .9 + d; this.osc('triangle', f, this.env(.01, .22, .16, q), q, .3); } }
  static_(t) { this.hiss('bandpass', 2400, .5, this.env(.06, 1.5, .20, t, this.out, .05), t, 1.7); for (let i = 0; i < 9; i++) { const q = t + Math.random() * 1.5; this.hiss('highpass', 3000, 1, this.env(.001, .03, .35, q, this.out, 0), q, .05); } }
  burst_(t) { this.hiss('bandpass', 1900, .4, this.env(.01, .5, .55, t, this.out, .05), t, .6); }
  key_(t) { for (const [f, d] of [[3150, 0], [4210, .05], [2760, .13], [5200, .17]]) this.osc('sine', f, this.env(.001, .35, .07, t + d), t + d, .4); }
  lock_(t) { this.hiss('bandpass', 1500, 3, this.env(.001, .05, .6, t), t, .08); this.osc('square', 180, this.env(.001, .06, .16, t + .12), t + .12, .1, 90); this.hiss('bandpass', 700, 3, this.env(.001, .09, .7, t + .13), t + .13, .12); }
  creak_(t) { const e = this.env(.25, 1.1, .10, t), o = this.osc('sawtooth', 96, e, t, 1.4, 190), l = this.c.createOscillator(), g = this.c.createGain(); l.frequency.value = 17; g.gain.value = 34; l.connect(g).connect(o.frequency); l.start(this.c.currentTime + t); l.stop(this.c.currentTime + t + 1.6); }
  slam_(t) { this.thud_(t); this.hiss('lowpass', 900, .8, this.env(.002, .35, .7, t), t, .4); }
  tear_(t) { for (let i = 0; i < 14; i++) { const q = t + i * .10 + Math.random() * .04; this.hiss('bandpass', 1500 + i * 190, 1.1, this.env(.008, .10, .28, q), q, .14); } }
  paper_(t) { for (const d of [0, .12]) this.hiss('highpass', 2600, .7, this.env(.03, .14, .13, t + d), t + d, .2); }
  crack_(t) { this.hiss('highpass', 3200, 1, this.env(.001, .5, .7, t), t, .6); for (let i = 0; i < 12; i++) { const q = t + Math.random() * .7; this.osc('sine', 2200 + Math.random() * 4200, this.env(.001, .22, .08, q), q, .3); } }
  glass_(t) { for (const f of [1210, 1213, 1817]) this.osc('sine', f, this.env(1.2, 3.2, .035, t), t, 4.6); }
  heart_(t) { for (let i = 0; i < 9; i++) for (const d of [0, .21]) { const q = t + i * .82 + d; this.osc('sine', d ? 50 : 60, this.env(.012, .16, d ? .5 : .75, q, this.out, 0), q, .22, 34); } }
  fast_(t) { for (let i = 0; i < 14; i++) for (const d of [0, .15]) { const q = t + i * .5 + d; this.osc('sine', d ? 54 : 64, this.env(.01, .13, d ? .5 : .75, q, this.out, 0), q, .2, 36); } }
  bell_(t) { for (const [f, d] of [[740, 0], [587, .42]]) for (const m of [1, 2.01, 3.02]) this.osc('sine', f * m, this.env(.004, 1.2 / m, .16 / m, t + d), t + d, 1.4); }
  note_(t) { for (const m of [1, 2, 3]) this.osc('sine', 220 * m, this.env(.006, 2.6 / m, .16 / m, t, this.out, .7), t, 2.8); }
  sad_(t) { [[220, 0], [261.6, .9], [246.9, 1.8], [164.8, 2.9]].forEach(([f, d]) => { for (const m of [1, 2]) this.osc('triangle', f * m, this.env(.02, 2.2, .09 / m, t + d, this.out, .8), t + d, 2.4); }); }
  box_(t) { const k = 1 - (this.sour || 0) * .06; [659, 784, 988, 880, 784, 659, 587, 494].forEach((f, i) => { const q = t + i * .42, F = f * k * (1 + (Math.random() - .5) * (this.sour || 0) * .05); this.osc('sine', F, this.env(.003, 1.1, .085, q, this.out, .7), q, 1.3); this.osc('sine', F * 3.01, this.env(.002, .4, .025, q), q, .5); }); }
  rise_(t) { for (const f of [82, 87, 123.5, 131]) { const c = this.c, b = c.createBiquadFilter(), T = c.currentTime + t; b.type = 'lowpass'; b.frequency.setValueAtTime(160, T); b.frequency.exponentialRampToValueAtTime(1900, T + 4); b.connect(this.env(3.4, .5, .10, t)); this.osc('sawtooth', f, b, t, 4, f * 1.06); } }
  steps_(t) { for (let i = 0; i < 9; i++) { const q = t + i * .56; this.osc('sine', 112, this.env(.003, .08, .34, q), q, .1, 60); this.hiss('lowpass', 700, 1, this.env(.002, .05, .22, q), q, .08); } }
  run_(t) { for (let i = 0; i < 12; i++) { const q = t + i * .27; this.osc('sine', 118, this.env(.002, .07, .4, q), q, .1, 62); this.hiss('lowpass', 900, 1, this.env(.002, .05, .3, q), q, .08); } }
  pen_(t) { for (let i = 0; i < 7; i++) { const q = t + i * .16; this.hiss('bandpass', 3300, 2, this.env(.02, .09, .10, q), q, .13); } }
  drop_(t) { this.osc('sine', 1400, this.env(.002, .16, .22, t), t, .2, 520); }
  dish_(t) { for (const [f, d] of [[1890, 0], [2430, .03], [2010, .9], [2620, .94]]) this.osc('sine', f, this.env(.001, .28, .06, t + d), t + d, .3); }
  cough_(t) { for (const d of [0, .34]) this.hiss('bandpass', 620, 1.6, this.env(.015, .17, .42, t + d), t + d, .22, 300); }
  hurt_(t) { this.osc('sawtooth', 210, this.env(.03, .3, .03, t), t, .3, 150); }
  buzz_(t) { for (let i = 0; i < 12; i++) { const q = t + i * .11 + Math.random() * .05; this.osc('square', 100, this.env(.002, .05, .05, q), q, .06); } }
  mud_(t) { for (let i = 0; i < 5; i++) { const q = t + i * .3; this.hiss('lowpass', 420, 4, this.env(.05, .22, .5, q), q, .3, 160); } }
  // ---- beds ----
  setBed(list) {
    if (!this.c) return; const c = this.c;
    for (const k in this.beds) if (!list.includes(k)) { const b = this.beds[k]; b.g.gain.setTargetAtTime(0, c.currentTime, .5); setTimeout(() => b.stop(), 2500); delete this.beds[k]; }
    for (const k of list) if (!this.beds[k]) { const g = c.createGain(); g.gain.value = 0; g.connect(this.bed); const n = this['b_' + k](g); g.gain.setTargetAtTime(1, c.currentTime, 1.0); this.beds[k] = { g, stop: () => { n.forEach(x => { try { x.stop ? x.stop() : clearInterval(x); } catch { } }); g.disconnect(); } }; }
  }
  lfo(f, amt, param) { const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.value = f; g.gain.value = amt; o.connect(g).connect(param); o.start(); return o; }
  loop(type, f, q, gain, to) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = gain; s.connect(b).connect(g).connect(to); s.start(); return { s, b, g }; }
  tone(type, f, gain, to) { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.value = f; g.gain.value = gain; o.connect(g).connect(to); o.start(); return { o, g }; }
  b_wind(g) { const a = this.loop('bandpass', 380, 1.2, .5, g), b = this.loop('bandpass', 900, 3, .12, g); return [a.s, b.s, this.lfo(.11, 190, a.b.frequency), this.lfo(.17, .22, a.g.gain), this.lfo(.07, 420, b.b.frequency)]; }
  b_drone(g) { const c = this.c, f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; f.connect(g); const a = this.tone('sawtooth', 48, .26, f), b = this.tone('sawtooth', 48.5, .26, f), d = this.tone('sine', 72.3, .16, f); return [a.o, b.o, d.o, this.lfo(.06, 60, f.frequency)]; }
  b_clock(g) { let k = 0; return [setInterval(() => { if (this.c.state !== 'running') return; const f = k++ % 2 ? 1900 : 2300; this.hiss('bandpass', f, 9, this.env(.001, .035, .35, 0, g, .1), 0, .05); }, 500)]; }
  b_fan(g) { const a = this.loop('lowpass', 210, .6, .5, g); return [a.s, this.lfo(3.4, .16, a.g.gain)]; }
  b_hum(g) { const a = this.tone('sine', 100, .10, g), b = this.tone('triangle', 200, .03, g); return [a.o, b.o]; }
  b_breath(g) { const a = this.loop('bandpass', 210, 1.4, .45, g); return [a.s, this.lfo(.27, .42, a.g.gain), this.lfo(.27, 70, a.b.frequency)]; }
  b_evening(g) { const a = this.tone('sine', 4100, .010, g); return [a.o, this.lfo(21, .010, a.g.gain), ...this.b_wind((() => { const q = this.c.createGain(); q.gain.value = .3; q.connect(g); return q; })())]; }
  b_hiss(g) { return [this.loop('highpass', 4200, .5, .045, g).s]; }
}
