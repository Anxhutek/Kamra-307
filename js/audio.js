// The recorded sound: voices, effects, room tone and music, played on one clock so everything stays in step.
// If a file cannot load, the synthesised sounds in sound.js stand in for it.
import { Sound } from './sound.js';
import { SFX, BED, MUSIC } from './sheet.js';
import { TIMING } from './timing.js';

const url = f => new URL('../audio/' + f + '.mp3', import.meta.url).href;
const PLAIN = { hotel: 'hum', whisper: 'breath', line: 'hiss' }; // nearest synthesised bed

export class Score extends Sound {
  constructor() { super(); this.got = {}; this.live = new Set(); this.tune = null; this.want = null; }
  start() {
    const first = !this.c; super.start(); if (!this.c || !first) return; const c = this.c, bus = (v, to = this.out) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.voiceBus = bus(1.5); this.fxBus = bus(1); this.duck = bus(1); this.bedBus = bus(.9, this.duck); this.tuneBus = bus(1.15, this.duck);
    this.get('sfx'); this.get('beds');
  }
  get now() { return this.c ? this.c.currentTime : 0; }
  get running() { return this.c?.state === 'running'; }
  get(f) { // fetch and decode once; hand back the buffer, or null
    return this.got[f] ??= (async () => { try { const r = await fetch(url(f)); if (!r.ok) throw 0; return await new Promise(async (y, n) => this.c.decodeAudioData(await r.arrayBuffer(), y, n)); } catch { return null; } })().then(b => { if (b) this.got[f].b = b; else delete this.got[f]; return b; }); // a failed download may be tried again
  }
  has(f) { return this.got[f]?.b; }
  keep(re, list) { for (const f of Object.keys(this.got)) if (re.test(f) && !list.includes(f) && this.got[f].b) delete this.got[f]; } // free memory on phones

  // ---- voices
  async track(p) { if (!this.c) return null; const f = n => 'v' + String(n).padStart(2, '0'); this.keep(/^v\d/, [f(p), f(p + 1)]); return this.get(f(p)); } // the part about to play
  ahead(p) { if (this.c) this.get('v' + String(p).padStart(2, '0')); } // the next part, fetched early; must never drop the one playing
  say(p, id, at) { // one recorded line, `at` seconds from now on the audio clock
    const b = this.has('v' + String(p).padStart(2, '0')), t = TIMING[p]?.r[id]; if (!b || !t) return false; const s = this.c.createBufferSource(); s.buffer = b; s.connect(this.voiceBus); s.start(at, t[0], t[2] - t[0]); this.live.add(s); s.onended = () => this.live.delete(s); return true;
  }
  voiceOn(v) { if (this.voiceBus) this.voiceBus.gain.setTargetAtTime(v ? 1.5 : 0, this.c.currentTime, .03); }
  hush() { for (const s of this.live) { try { s.stop(); } catch { } } this.live.clear(); }
  lower(on) { if (this.duck) this.duck.gain.setTargetAtTime(on ? .62 : 1, this.c.currentTime, on ? .12 : .5); }

  // ---- effects
  play(n, t = 0, v = 1) {
    if (!this.c || !this.on) return; if (n === 'knock5') return [0, .19, .62, 1.05, 1.24].forEach(d => this.play('knock', t + d, v)); const b = this.has('sfx'), q = SFX[n]; if (!b || !q) return super.play({ sting: 'bass', wall: 'crack', nails: 'pen', lift: 'lock', pant: 'x' }[n] || n, t);
    const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; g.gain.value = v; if (n === 'knock') s.playbackRate.value = .94 + Math.random() * .1; s.connect(g).connect(this.fxBus); if (['bass', 'sting', 'slam', 'knock', 'creak'].includes(n)) { const w = this.c.createGain(); w.gain.value = .25 * v; s.connect(w).connect(this.verb); } s.start(this.c.currentTime + t, q[0], q[1]); this.live.add(s); s.onended = () => this.live.delete(s);
  }
  tap(n, t = 0) { for (let i = 0; i < n; i++) this.play('knock', t + i * .19, 1.15); }

  // ---- room tone
  setBed(list) {
    if (!this.c) return; const c = this.c, b = this.has('beds');
    if (!b) { super.setBed(list.map(k => PLAIN[k] || k).filter(k => this['b_' + k])); this.get('beds').then(x => { if (x && this.bedList === list) { super.setBed([]); this.setBed(list); } }); this.bedList = list; return; }
    this.bedList = list; for (const k in this.beds) if (!list.includes(k)) { const o = this.beds[k]; delete this.beds[k]; o.g.gain.setTargetAtTime(0, c.currentTime, .4); setTimeout(() => o.stop(), 2200); }
    for (const k of list) if (!this.beds[k] && BED[k]) { const [a, l] = BED[k], s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = a + l; g.gain.value = 0; g.gain.setTargetAtTime(1, c.currentTime, .7); s.connect(g).connect(this.bedBus); s.start(0, a + Math.random() * l * .8); this.beds[k] = { g, stop: () => { try { s.stop(); } catch { } g.disconnect(); } }; }
  }

  // ---- music
  async setMusic(n, v = 1, slow = 1.2) {
    if (!this.c) return; if (this.tune?.n === n) { this.tune.g.gain.setTargetAtTime(v, this.c.currentTime, .6); return; } this.want = n; const old = this.tune; this.tune = null;
    if (old) { old.g.gain.setTargetAtTime(0, this.c.currentTime, slow * .45); setTimeout(() => { try { old.s.stop(); } catch { } old.g.disconnect(); }, slow * 3000); }
    if (!n) return; const b = await this.get('m-' + n); if (!b || this.want !== n || this.tune) return; this.keep(/^m-/, ['m-' + n, old && 'm-' + old.n]);
    const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; if (n !== 'title') { s.loop = true; s.loopStart = .2; s.loopEnd = .2 + MUSIC[n]; } g.gain.value = 0; g.gain.setTargetAtTime(v, c.currentTime, n === 'title' || n === 'panic' ? .05 : slow * .5); s.connect(g).connect(this.tuneBus); s.start(0, .2); this.tune = { n, s, g };
  }
}

// What a place sounds like
export const BEDS = { dining: ['clock'], bedroom: ['fan'], gate: ['evening'], office: ['fan'], road: ['wind'], hotel: ['wind'], ruin: ['wind'], lobby: ['hotel', 'clock'], corridor: ['hotel'], room: ['hotel', 'clock'], stage: ['hotel'] };
export const EXTRA = { 9: ['breath'], 11: ['breath'] };
// Which music plays under each shot
const M = { d: 'dread', m: 'mystery', p: 'panic', g: 'grief', b: 'box', w: 'wall', '-': null };
const TUNES = ['dggdd-wmm', 'dmgdmmdw', 'dmmmmwpw', 'dmmmgdmdw', '-dgw-bdgw', 'dgdmdmww', 'dmwpdwgw', 'wwbwdwdww', 'dwwwdwgw', 'wpddpwpw', 'wwdpdg-w', 'mppwggdgd', 'ddgdgdgg', 'dmgwpgww', 'bbbbbbbbb'];
export const tuneOf = (p, s) => M[TUNES[p - 1][s] || 'd'];
// Extra beds for single shots
export const SHOTBED = { '1-6': ['line'], '1-7': ['line'], '3-6': ['whisper'], '4-5': ['whisper'], '6-7': ['whisper'], '6-8': ['whisper'], '7-3': ['line'], '7-4': ['line'], '7-5': ['line'], '7-8': ['line'], '8-8': ['line'], '8-9': ['line', 'whisper'], '9-4': ['whisper'], '9-6': ['whisper'], '9-8': ['line', 'whisper'], '10-2': ['line'], '10-3': ['line'], '10-5': ['line'], '10-6': ['line'], '11-3': ['whisper'], '11-8': ['whisper'], '12-4': ['breath', 'whisper'], '14-4': ['line'], '14-8': ['whisper'], '15-3': ['breath'], '15-7': ['whisper'], '15-9': ['breath', 'whisper'] };
// Effects. name*loudness@when — k2+.5 is half a second after line 2 starts, e2 is when line 2 ends, a bare number counts from the shot's start.
// Names with ! are for the eyes: flick (lights), glitch, shake, black (blackout), punch (camera jolt), cold (colour drains).
export const CUES = {
  1: ['dish@.1 glass*.6@e2 bass@e3-.15 !cold@e3', 'bass*.5@e2', 'glass*.5@k1+3 bass*.4@e2', 'paper@.2 bass*.7@e2 !flick@k2', 'pant*.5@.1 heart*.6@1.5', 'mobile@.1 !shake@.2 burst*.5@k2 !glitch@k2', 'burst@.05 !glitch@.05 burst*.8@e2 !glitch@e2 !glitch@k3+.3', 'lift*.8@.05 paper@k2+.6', 'key@k1+.5 bass*.6@k3 sting*.55@e4 !black@e4'],
  2: ['bass@e2-.1 !flick@k2+1', 'lift*.5@.1 paper@k1+3', 'evening@0', 'glass*.7@.2 bass*.5@e2', 'glass*.5@k2 bass*.6@k2+.4', 'creak*.4@.3 bass*.4@k1+4', 'glass*.6@k2 sting*.4@e3 !punch@e3', 'paper@k2 bass@e3 sting*.6@e4 !flick@k4+.6 !black@e4+.1'],
  3: ['bass*.4@k1+1 bass*.7@e3', 'key@k1+.7', 'steps@.2 buzz@k2 !flick@k2', 'steps@.1 bass*.5@k3', 'run@.1 bass*.7@k3 sting*.35@e3', 'heart@.3 buzz@k2 !flick@k2+.4', 'fast@.1 !shake@k2+1.2', 'heart@.1 rise*.8@k4 sting@e5-.05 !punch@e5-.05 !black@e5+.5'],
  4: ['paper@.2 bass*.8@e2', 'creak*.7@.4 buzz@k1+2.4 !flick@k1+2.4', 'paper@.4 bass*.5@k3 bass*.8@k4', 'pen@k1+2 pen*.8@k1+4', 'heart*.6@.4', 'bass*.6@k2 rise*.6@k2+.3', 'pen@.2 glass*.6@k3', 'glass*.6@k2 heart*.7@k2+.6 sting*.6@e3-2.6 !punch@e3-2.6', 'buzz@k1+1 !flick@k1+1 sting*.6@k3 !black@e3+.2'],
  5: ['knock5@.05 bass*.5@e2', 'steps*.7@.1', 'glass*.4@k3', 'wall@k1+1.6 !shake@k1+1.7 wall*.8@k1+3.6 bass*.6@k2 bass@k3+.2 !flick@k3', 'key*.8@.1 lock@k1+.6 creak*.8@e1', 'creak@.1 glass*.4@k2', 'glass@k2 bass*.5@k3', 'run@k2 heart*.6@k3', 'slam@k4-.1 !shake@k4 !black@k4 sting*.8@k5 !punch@k5'],
  6: ['glass*.5@.1 bass@e2-.1', 'glass*.6@k3 bass*.7@e4', 'glass*.4@k2 heart*.5@k2', 'lift*.6@k1+3 bass*.4@e2', 'fast*.7@.2 bass*.7@k2', 'creak*.8@.5 nails@k2 nails*.8@k3', 'nails@k1 bass@k2 !flick@k2', 'rise@k3 bass*.8@k4 sting@e6-.1 !glitch@e6-.1 !black@e6+.4'],
  7: ['lift@.1 glass*.6@e2 bass*.8@e3-.1', 'lift@.1 heart*.5@k2', 'bass@.2 !cold@.2', 'fast*.8@.1', 'dish*.7@.5 bass*.7@k3', 'bass*.6@k2 glass*.5@k2', 'pant*.4@.2', 'dish@k3 rise*.7@k3 sting*.8@e4-.1 !punch@e4-.1 !black@e4+.6'],
  8: ['glass@.1 bass@k3 !punch@k3', 'glass@.1 sting*.5@k2 !punch@k2', 'glass*.7@.2 dish@k2+1', 'dish@.2 bass@k2', 'glass*.6@k1 bass*.4@k2+1 bass*.4@k2+3 glass*.7@k3', 'bass*.5@k2 rise*.6@k3', 'pen@1 bass*.6@k2', 'burst*.6@k1 rise*.8@k2 sting*.7@e2-.3 !punch@e2-.3', 'burst*.5@.05 !glitch@.05 !flick@k2 !glitch@k3 bass@k4 sting*.7@e4 !black@e4+.4'],
  9: ['tear*.8@.1 bass@e2', 'mud@k1+1 heart*.7@k2 bass*.7@k3', 'tear@k1+.4 bass*.8@k2 sting@k3 !shake@k3 !flick@k3', 'bass*.5@k1 glass*.6@k2 sting*.6@k3 !punch@k3', 'bass*.5@k1+2 bass*.6@k2+1.5 rise*.7@k3 bass@k4', 'nails@.2 nails*.8@k2', 'bass*.6@k3 bass@k4 !cold@k4', 'ring@.05 !shake@.1 lift*.8@k2 mud*.8@k4 sting*.8@e4 !black@e4+.3'],
  10: ['ring*.6@.05 bass@e2-.2 !glitch@e2-.2', 'lift*.8@.1 bass@k4 !punch@k4', 'heart*.7@.2 bass*.6@k3', 'rise*.6@.2 glass*.4@k3', 'burst*.6@.05 !shake@k2', 'burst@k1 !glitch@k1 burst*.7@k2 !glitch@k2 burst*.8@k4 !glitch@k4 bass@e4', 'run@.1 bass*.8@k3 !punch@k3', 'fast@.1 bass*.5@k3 glass*.6@k4 sting*.8@e5-.1 !black@e5+.5'],
  11: ['mud@.2 bass@e2', 'mud@.1 heart*.7@k2', 'heart*.8@.2 bass*.6@k4', 'mud@.1 rise@k1+1 mud@k2 mud*.9@k4 !shake@k2', 'lift*.6@.1 crack@k2-.1 !shake@k2-.1 bass*.8@k3 sting*.4@k4', 'heart*.8@.2 pant*.5@k2', '!flick@k1 bass*.5@e1', 'glass*.5@.2 bass*.6@k3 heart*.6@k4 key@k5+1 sting*.5@e5 !black@e5+1.2'],
  12: ['creak*.7@.1 bass*.7@e2', 'lock@.1 creak*.9@k2 slam*.4@k3+2', 'mud@.1 bass*.5@k2', 'mud@.1 rise*.7@k2 mud*.9@k3 bass@k4 !shake@k4', 'heart*.6@.4 glass*.5@k3', 'key*.6@k1+3 bass*.5@k4', 'slam@.5 !shake@.55 bass*.6@k2 glass*.6@k3', 'pant*.4@k3', 'steps*.6@.1 paper@k1+2 bass*.7@k2 sting*.5@e4 !flick@k3 !black@e4+.5'],
  13: ['bass*.4@k1 bass@e2 !cold@k2', 'creak*.8@.3 bass*.6@k2', 'bell*.5@.1', 'dish@.2 bass*.6@k2', 'paper*.6@.2 glass*.6@k2 bass*.7@k3', 'glass*.5@k2', 'glass*.7@k3 heart*.7@k3+.5', 'heart*.7@.2 bass*.6@k3 rise*.6@k4 sting*.7@e5 !black@e5+.4'],
  14: ['burst*.6@.05 !glitch@.05 bass*.7@k3 !glitch@k3 bass*.6@e4', 'paper*.6@.3', 'glass*.5@k3', 'ring@.05 run*.7@k1+2 burst*.6@k3 burst*.8@e4 !glitch@e4', 'fast*.6@.1 lift*.7@k2 glass*.6@k3', 'glass*.5@.2 bell@k2+.3', 'creak@.1 bass*.7@k3 rise*.6@k4 sting@e4-.2 !punch@e4-.2', 'heart@.2 glass*.6@k3 bass@k5 sting*.8@e6-.05 !cold@k3 !black@e6+.6'],
  15: ['bass*.4@e3', 'bass*.6@e2', 'mud*.6@k2 bass*.6@e3', 'knock@k2-.4 knock@k2-.2 knock@k3-.3 knock@k4-.4 knock@k4-.2 creak@k5 bass*.8@e5 !flick@k5', 'bass*.4@k2 bass*.4@k3 bass*.6@e4 key*.5@e4 !flick@e4', 'glass@.2 sting*.6@e2 !cold@e2-2.2', 'heart*.8@.3 bass*.7@k4 !flick@k4 bass@k6', 'key*.8@k2 bass*.6@k3+3', 'rise@k2 sting*.9@e3 !glitch@e3 !black@e3+.5 knock5@e3+.9'],
};
