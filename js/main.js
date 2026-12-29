// The website around the stage: title screen, key rack, player, voice, subtitles, cast page.
import { Theatre } from './theatre.js';
import { SHOTS } from './shots.js';
import { SCRIPT } from './script.js';
import { Score, BEDS, CUES, EXTRA, SHOTBED, tuneOf } from './audio.js';
import { TIMING } from './timing.js';
import { clamp, lerp } from './kit.js';
import { loadWardrobe } from './wardrobe.js';

const $ = id => document.getElementById(id), WPS = 2.25, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('k307-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('k307-' + k, JSON.stringify(v)); } catch { } } };
const words = t => (t.match(/[\w\u0900-\u097F:]+/g) || []).length;
const show = (el, on) => { el.hidden = !on; };

// ---- Spare voice, used only if a part's recording cannot load: the browser's own Hindi voice, or Claude's -----
const PITCH = { tarun: [.78, .92], varun: [.98, 1.0], varunC: [.92, .86], mother: [1.28, .95], bh: [.55, .84], father: [.5, .88], fatherC: [.5, .84], staff2: [.9, 1.05], line: [.78, .95], line2: [.5, .88], whisper: [.7, .8], read: [.66, .84], none: [.92, .86] };
class Voice {
  constructor() { this.on = store.get('voice', true); this.n = 0; const f = () => { this.v = null; const L = window.speechSynthesis?.getVoices?.() || []; this.v = L.find(v => /^hi/i.test(v.lang) && /google|natural|hemant|madhur/i.test(v.name)) || L.find(v => /^hi/i.test(v.lang)) || null; }; f(); try { speechSynthesis.addEventListener('voiceschanged', f); } catch { } }
  async claude() { if (this.asked) return; this.asked = true; try { this.t = await window.claude?.use?.('tts'); } catch { } }
  get ready() { return this.on && !!(this.v || this.t); }
  stop() { this.n++; try { speechSynthesis.cancel(); } catch { } try { this.t?.stop?.()?.catch?.(() => { }); } catch { } }
  say(text, who, pace, done) {
    const id = ++this.n, [p, r] = PITCH[who] || PITCH.tarun; let over = false; const end = () => { if (!over && id === this.n) { over = true; clearTimeout(tm); done(); } }, tm = setTimeout(end, words(text) / WPS * 2100 + 2600);
    if (this.v) { const u = new SpeechSynthesisUtterance(text); u.voice = this.v; u.lang = this.v.lang; u.pitch = p; u.rate = r * pace; u.onend = end; u.onerror = end; this.u = u; try { speechSynthesis.speak(u); } catch { end(); } }
    else if (this.t) this.t.speak(text, { voice: { mother: 'airy', bh: 'glassy', father: 'rounded', fatherC: 'rounded' }[who] || 'buttery', rate: clamp(r * pace, .7, 1.5) }).then(end, e => { if (e?.code === 'not_granted') this.t = null; setTimeout(end, words(text) / WPS * 900); });
    else end();
  }
}

// ---- Who is speaking: the name and colour beside a spoken line
const INK = { tarun: '#a9c4ff', varun: '#ffab9c', varunC: '#ff6a55', mother: '#ffdf8f', father: '#b5dcb8', fatherC: '#7fd08a', bh: '#e3d3ae', staff2: '#cfd6d2', dost: '#c9d8a8', clerk: '#d8c4b0', op: '#b8c6cc', kid1: '#ffc9bd', kid2: '#c6d8ff', line: '#b9d3da', line2: '#b9d3da', read: '#e0c79a', whisper: '#b9d3da' };
const NAMES = { tarun: 'तरुण', varun: 'वरुण', varunC: 'वरुण?', mother: 'माँ', father: 'अजनबी', fatherC: 'पापा?', bh: 'भंडारी', staff2: 'टेलीफ़ोन ऑफ़िस', dost: 'दोस्त', clerk: 'स्कूल क्लर्क', op: 'रिकॉर्डिंग', kid1: 'छोटा वरुण', kid2: 'छोटा तरुण', line: 'फ़ोन पर', line2: 'फ़ोन पर', read: 'दीवार पर लिखा', whisper: 'फ़ोन पर' };
const ODD = { '2-father': 'कोई', '6-read': 'अलमारी में लिखा', '7-father': 'कोई आदमी', '15-mother': 'दीवार से', '15-line': 'दीवार से' }; // people the story has not named yet
const NAME = (p, w) => NAMES[w] && [ODD[p + '-' + w] || NAMES[w], INK[w]];

// ---- Turning narration into timed pieces -------------------------------------------
const NARR = p => p < 14 ? 'tarun' : p === 14 ? 'varun' : 'varunC';
function pieces(p, s) {
  const rec = TIMING[p]?.r, src = SCRIPT[p - 1].shots[s], cue = SHOTS[p][s], sp = src.sp || cue.sp || cue.seq?.find(q => q[1].sp)?.[1].sp || [], out = []; let q = -1, open = false;
  for (const [i, [text, pause]] of src.s.entries()) {
    const runs = []; let buf = ''; const flush = who => { const t = buf.trim(); if (/[\u0900-\u097F\w]/.test(t)) runs.push({ t, who, q: open }); buf = ''; };
    for (const ch of text) { if (ch === '“') { flush(NARR(p)); open = true; q++; } else if (ch === '”') { flush(sp[Math.min(q, sp.length - 1)] || NARR(p)); open = false; } else buf += ch; }
    flush(open ? sp[Math.min(q, sp.length - 1)] || NARR(p) : NARR(p));
    const knocks = /^ठक/.test(text) ? (text.match(/ठक/g) || []).length : 0, est = knocks ? knocks * .19 + .1 : words(text) / (WPS * src.v);
    // recorded lines: where each one starts inside this piece, and how long the piece really lasts
    let len = 0; const take = !knocks && rec && runs.every((r, j) => rec[r.id = `${s + 1}-${i + 1}-${j + 1}`]); if (take) runs.forEach((r, j) => { const q = rec[r.id]; r.at = len + (j ? runs[j - 1].who === r.who ? .14 : .36 : 0); r.len = q[1] - q[0]; r.from = q[0]; len = r.at + r.len; });
    // subtitle lines of a comfortable length, each knowing who says it and when it starts (0 to 1 through this piece)
    const caps = [], all = runs.reduce((a, r) => a + r.t.length, 0) || 1; let gone = 0; for (const r of runs) { const L = []; let line = ''; for (const w of r.t.split(' ')) { if (line && (line + ' ' + w).length > 44 || /[।?!]$/.test(line) && line.length > 20) { L.push(line); line = w; } else line += (line ? ' ' : '') + w; } if (line) L.push(line); let c = 0; for (const t of L) { const k = c / r.t.length; caps.push({ t, who: r.q ? r.who : null, u: take ? (r.at + r.len * k) / len : (gone + c) / all }); c += t.length; } gone += r.t.length; } if (!caps.length) caps.push({ t: text, who: null, u: 0 });
    out.push({ text, runs, pause, est: Math.max(.35, est), take: take ? len : 0, knocks, caps });
  }
  return { list: out, pace: src.v, note: src.o };
}

class App {
  constructor() {
    this.mode = 'title'; this.voice = new Voice(); this.snd = new Score(); this.snd.on = store.get('sound', true); this.done = new Set(store.get('done', [])); this.orbit = { x: 0, y: 0, z: 1 }; this.tall = false; this.idle = 0; this.skip = 0;
  }
  async boot() {
    const step = async (t, n) => { $('load').style.setProperty('--p', n); $('loadt').textContent = t; await new Promise(r => setTimeout(r, 20)); };
    await step('रोशनी जल रही है', .1);
    await Promise.race([Promise.all(['Rozha One', 'Mukta', 'Kalam'].map(f => document.fonts.load(`40px "${f}"`, 'कमरा नंबर 307'))), new Promise(r => setTimeout(r, 4000))]).catch(() => { });
    try { await loadWardrobe((n, tot) => $('load').style.setProperty('--p', .1 + .2 * Math.min(1, n / tot))); } catch { $('loadt').textContent = 'फ़ाइलें नहीं आ पाईं। इंटरनेट देखकर पेज दोबारा खोलिए।'; $('load').classList.add('bad'); return; }
    let T; try { T = this.T = new Theatre($('view'), {}); } catch (e) { $('loadt').textContent = 'इस ब्राउज़र में 3D नहीं चल रहा। Chrome या Safari का नया वर्शन आज़माइए, या सेटिंग में हार्डवेयर एक्सेलरेशन चालू कीजिए।'; $('load').classList.add('bad'); return; }
    this.q0 = matchMedia('(pointer:coarse)').matches ? 1 : 2; T.tier(store.get('q', this.q0)); this.easy = 0; this.fit(); await step('सब लोग आ रहे हैं', .3); for (const n of ['tarun', 'varun', 'mother', 'father']) { T.actor(n); await step('सब लोग आ रहे हैं', .3 + .08 * Object.keys(T.actors).length); }
    await step('पुरानी फ़ोटो धुल रही हैं', .7); T.makePhotos(); await step('होटल खुल रहा है', .9);
    this.title(); T.frame(.001, 0); await step('', 1); document.body.classList.add('ready'); show($('load'), false); this.bind(); this.route();
    let last = performance.now(); const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.06, (now - last) / 1000); const raw = now - last; last = now; if (document.hidden) return; this.tick(dt); this.tune(raw); }; requestAnimationFrame(loop);
  }
  fit() { this.skip = 6; const w = innerWidth, h = innerHeight, f = $('frame'), tall = this.tall && w > h * .6, W = tall ? Math.round(h * 9 / 16) : w; f.style.width = W + 'px'; this.T?.size(W, h); document.body.classList.toggle('tall', tall); this.narrow = W / h < .8; }
  // Watch how long pictures really take. Too slow: drop a level at once. Easily fast: go up a level at the next cut, and never back to one that failed.
  tune(ms) {
    if (!['play', 'title', 'cast'].includes(this.mode) || this.skip-- > 0) return; const L = this.ms ??= []; L.push(ms); if (L.length < 24) return; const med = [...L].sort((a, b) => a - b)[12], T = this.T; this.ms = [];
    if (med > 21.5 && !this.fixed) {
      this.easy = 0; this.top = Math.max(0, T.q - 1); this.same = this.was && med > this.was * .93 ? (this.same || 0) + 1 : 0; this.was = med; if (this.same >= 3) { this.fixed = true; T.k = 1; T.tier(this.q0); return; } // the screen itself runs slow, so a lighter picture would not help
      if (T.q > 0) T.tier(T.q - 1); else if (T.k > .5) { T.k *= .75; T.tier(0); } this.skip = 6; store.set('q', T.q);
    } else if (med < 18.5 && T.q < 3 && T.q + 1 <= (this.top ?? 3)) { if (++this.easy > 5) this.up = true; } else this.easy = 0;
  }

  // ---- screens
  title() {
    this.mode = 'title'; this.t = 0; this.stopAll(); const T = this.T, wide = !this.narrow;
    T.load({ set: 'hotel', o: { lit: 'odd', front: 1, bright: 1 }, a: { tarun2: { y: 6.16, p: [4.8, -10.05], r: 0, face: 'scream' } }, fn: (u, t, S, E) => { const a = E.actor('tarun2').s, on = t % 14 > 6; a.lh = on ? [.34 + .16 * Math.sin(t * 9), 1.86, .22] : null; a.rh = on ? [-.34 - .16 * Math.sin(t * 9), 1.86, .22] : null; }, c: wide ? [{ at: [-2.4, 1.5, 7.4], t: [-3.9, 3.1, -9], fov: 47 }, { at: [.6, 1.7, 6.0], t: [-2.6, 3.4, -9], fov: 46 }] : [{ at: [3.6, 1.6, 8.6], t: [4.0, 3.4, -9], fov: 48 }, { at: [4.4, 1.7, 7.4], t: [4.1, 3.6, -9], fov: 46 }], fill: .2 });
    const r = store.get('at', null), b = $('start'), p = r && SCRIPT[r[0] - 1] ? r[0] : 0; b.textContent = p && !(p === 1 && !r[1]) ? `भाग ${p} से आगे देखें` : 'कहानी शुरू करें'; b.dataset.p = p || 1; b.dataset.s = p ? r[1] : 0;
    show($('title'), true); show($('bar'), false); show($('subs'), false); show($('note'), false); show($('end'), false); show($('cast'), false); show($('keys'), false); this.snd.setBed(['wind']); this.snd.setMusic('dread', .7); this.veil(0);
  }
  veil(v) { $('veil').style.opacity = v; }
  stopAll() { this.voice.stop(); this.snd.hush(); this.snd.lower(false); this.speaking = null; this.mr = null; this.mo = false; }
  async open(p, s = 0) {
    this.stopAll(); this.part = p; this.mode = 'card'; const my = this.job = (this.job || 0) + 1, D = SCRIPT[p - 1]; store.set('at', [p, s]); history.replaceState?.(null, '', '#bhag-' + p);
    show($('title'), false); show($('keys'), false); show($('end'), false); show($('cast'), false); show($('subs'), false); show($('note'), false); show($('bar'), true); this.veil(1); $('cardn').textContent = 'भाग ' + p; $('cardt').textContent = D.title; show($('card'), true); $('now').textContent = `भाग ${p}: ${D.title}`; this.snd.setBed(['hotel']); this.snd.setMusic('title', .8); this.snd.play('bass', .15);
    $('ticks').innerHTML = D.shots.map((_, i) => `<button data-s="${i}" aria-label="शॉट ${i + 1}"><i></i></button>`).join('');
    const t0 = performance.now(), here = () => my === this.job, w = $('cardw'), slow = setTimeout(() => here() && show(w, true), 2600); w.textContent = 'कमरा तैयार हो रहा है…'; await new Promise(r => setTimeout(r, 480)); if (!here()) return;
    const sound = Promise.race([Promise.all([this.snd.track(p), this.snd.get('sfx'), this.snd.get('beds')]), new Promise(r => setTimeout(r, 25000))]);
    await this.T.warm([...SHOTS[p].slice(s), ...SHOTS[p].slice(0, s)], () => here() && performance.now() - t0 < 24000, k => { w.textContent = `कमरा तैयार हो रहा है… ${Math.round(k * 100)}%`; }); if (!here()) return; w.textContent = 'आवाज़ आ रही है…';
    await sound; clearTimeout(slow); show(w, false); if (p < SCRIPT.length) setTimeout(() => here() && this.snd.ahead(p + 1), 9000);
    await new Promise(r => setTimeout(r, Math.max(0, 3400 - (performance.now() - t0)))); if (my !== this.job) return; show($('card'), false); this.play(s);
  }
  // turn "bass*.6@e2-.1" into {n, v, k, t}: which line it hangs on and how far from it
  cue(c) {
    const [, n, v, k, i, o] = /^(!?\w+?)(?:\*([\d.]+))?@(?:([ke])(\d+))?([+-]?[\d.]+)?$/.exec(c) || []; if (!n) return null; const L = this.P.list, j = i ? Math.min(i - 1, L.length - 1) : -1; let t = +(o || 0) + (k === 'e' ? L[j].est : 0), at = j; while (t < 0 && at > 0) { at--; t += L[at].est + L[at].pause; } return { n, v: +(v || 1), k: at, t };
  }
  play(s) {
    const p = this.part, D = SCRIPT[p - 1]; if (s >= D.shots.length) return this.finish(); if (s < 0) s = 0;
    if (this.up) { this.up = false; this.easy = 0; this.T.tier(this.T.q + 1); store.set('q', this.T.q); } this.skip = 5; this.stopAll(); this.shot = s; this.P = pieces(p, s); if (this.snd.c && !this.snd.has('v' + String(p).padStart(2, '0'))) this.snd.get('v' + String(p).padStart(2, '0')); this.rec = !!this.snd.has('v' + String(p).padStart(2, '0')) && this.snd.running; if (this.rec) for (const n of this.P.list) if (n.take) n.est = n.take; this.P.total = this.P.list.reduce((a, b) => a + b.est + b.pause, 0); this.mode = 'play'; this.ct = this.snd.now; this.time = 0; this.k = -1; this.u = 0; this.base = 0; this.orbitHold = 0; store.set('at', [p, s]);
    this.T.load(SHOTS[p][s]); show($('subs'), true); show($('note'), !!this.P.note); $('note').textContent = this.P.note || ''; this.veil(0);
    const set = this.T.cur.set; this.snd.setBed([...(BEDS[set] || []), ...(EXTRA[p] || []), ...(SHOTBED[p + '-' + (s + 1)] || [])]); this.snd.sour = p === 15 ? s : 0; this.snd.setMusic(tuneOf(p, s), p === 15 ? .7 + s * .05 : .85);
    this.cues = (CUES[p]?.[s] || '').split(' ').filter(Boolean).map(c => this.cue(c)).filter(Boolean);
    [...$('ticks').children].forEach((b, i) => { b.classList.toggle('on', i === s); b.firstChild.style.width = i < s ? '100%' : '0'; }); this.next(); this.sync();
  }
  next() { // next spoken piece
    const g = this.P.list[this.k]; if (g) this.base += g.est + g.pause; this.k++; const n = this.P.list[this.k]; this.pt = 0; this.saidAll = false; if (!n) { this.over = true; return; } this.over = false; this.run = -1; this.caps(n, 0); if (n.knocks) { this.snd.tap(n.knocks); this.saidAll = null; } else if (this.rec && n.take) { this.saidAll = null; const T = this.snd.now + .03; n.runs.forEach(r => this.snd.say(this.part, r.id, T + r.at)); this.snd.lower(true); } else this.speakRun();
  }
  speakRun() {
    const n = this.P.list[this.k]; this.run++; const r = n.runs[this.run]; if (!r) { this.saidAll = true; this.talk(null); return; } this.talk(r);
    if (this.voice.ready) { const k = this.k, s = this.shot, p = this.part; this.voice.say(r.t, r.who, this.P.pace, () => { if (this.k === k && this.shot === s && this.part === p && this.mode === 'play') this.speakRun(); }); } else this.saidAll = null;
  }
  mouth(n) { // mouths follow the recording
    const r = n.runs.findLast(r => this.pt >= r.at), on = r && this.pt < r.at + r.len; if (r !== this.mr || on !== this.mo) { this.mr = r; this.mo = on; this.talk(on ? r : null); } if (on) { const v = +(TIMING[this.part].e[Math.floor((r.from + this.pt - r.at) * 15)] || 0) / 9; for (const a of this.T.on) if (a.s?.talk) { a.s.talk = v + .001; a.s.env = 1; } }
  }
  talk(r) { for (const a of Object.values(this.T.actors)) if (a.s) a.s.talk = 0; const a = r && r.q && this.T.actors[r.who]; if (a && this.T.on.includes(a)) a.s.talk = 1; } // only someone speaking inside the scene moves their lips
  caps(n, u) { const c = n.caps.findLast(c => u >= c.u - .001) || n.caps[0]; if (this.capt === c) return; this.capt = c; const w = c.who && NAME(this.part, c.who); $('subt').textContent = c.t; const e = $('subw'); show(e, !!w); if (w) { e.textContent = w[0]; e.style.color = $('subt').style.color = w[1]; } else $('subt').style.color = ''; }
  finish() {
    this.stopAll(); this.mode = 'end'; const p = this.part, n = SCRIPT[p]; this.done.add(p); store.set('done', [...this.done]); store.set('at', n ? [p + 1, 0] : [1, 0]); this.veil(1); show($('subs'), false); show($('note'), false); show($('bar'), false); this.snd.setBed(['hotel']); this.snd.setMusic('title', .9);
    $('endh').textContent = n ? n.title : 'दो लोग आइएगा।'; $('ends').textContent = n ? `अगला, भाग ${p + 1}` : 'कहानी यहाँ ख़त्म होती है। शायद।'; $('endb').textContent = n ? 'अगला भाग देखें' : 'पहले भाग से देखें'; this.wait = n ? 8 : 0; $('endc').style.transform = 'scaleX(1)'; show($('endc').parentNode, !!n); show($('end'), true); $('endb').focus({ preventScroll: true });
  }
  toggle() { if (this.mode === 'play') { this.mode = 'pause'; this.voice.stop(); this.snd.suspend(true); } else if (this.mode === 'pause') { this.mode = 'play'; this.snd.suspend(false); this.ct = this.snd.now; if (!this.rec && this.voice.ready && this.saidAll === false) { this.run--; this.speakRun(); } } this.sync(); this.wake(); }
  sync() { const p = this.mode === 'pause'; $('pp').setAttribute('aria-label', p ? 'चलाएँ' : 'रोकें'); $('pp').firstElementChild.setAttribute('d', p ? 'M8 5v14l11-7z' : 'M7 5h4v14H7zM13 5h4v14h-4z'); $('snd').setAttribute('aria-pressed', this.snd.on); $('voc').setAttribute('aria-pressed', this.voice.on); $('tal').setAttribute('aria-pressed', this.tall); document.body.classList.toggle('paused', p); }
  wake() { this.idle = 0; document.body.classList.remove('quiet'); }

  // ---- every frame
  tick(dt) {
    const T = this.T; this.idle += dt; if (this.mode === 'play' && this.idle > 3.2) document.body.classList.add('quiet');
    if (!this.drag && this.mode !== 'pause' && this.mode !== 'cast') { this.orbitHold -= dt; if (!(this.orbitHold > 0)) { const o = this.orbit, k = 1 - Math.exp(-dt * 2.2); o.x = lerp(o.x, 0, k); o.y = lerp(o.y, 0, k); o.z = lerp(o.z, 1, k); } }
    T.orbit = this.orbit;
    if (this.mode === 'title') { this.t += dt; T.frame(dt, calm ? .5 : .5 - .5 * Math.cos(this.t * .09), false); return; }
    if (this.mode === 'play') {
      // follow the sound's clock, but smoothly: on many devices it moves in small jumps, and the camera would shake with it
      let step = dt; if (this.snd.running) { const now = this.snd.now, off = now - this.ct - dt; step = Math.abs(off) > .15 ? Math.max(0, now - this.ct) : dt + off * Math.min(1, dt * 4); this.ct += step; }
      this.time += step; this.pt += step; const P = this.P, n = P.list[this.k];
      for (const c of this.cues) if (!c.hit && (c.k < 0 ? this.time >= c.t : this.k > c.k || this.k === c.k && this.pt >= c.t)) { c.hit = 1; c.n[0] === '!' ? calm || this.T.jolt(c.n.slice(1), c.v) : this.snd.play(c.n, 0, c.v); }
      if (n && this.rec && n.take) this.mouth(n);
      if (n) {
        if (this.saidAll === null && this.pt >= n.est) { this.saidAll = true; this.talk(null); this.snd.lower(false); }
        if (this.saidAll && this.quiet === undefined) this.quiet = 0; if (this.saidAll) this.quiet += step; const inn = this.saidAll ? n.est + Math.min(this.quiet, n.pause) : Math.min(this.pt, n.est);
        this.caps(n, clamp(this.pt / n.est * (this.rec && n.take ? 1 : .92))); const want = clamp((this.base + inn) / P.total); this.u = clamp(this.u + step / P.total * (1 + clamp((want - this.u) * P.total * 1.4, -.7, 1.8))); if (this.saidAll && this.quiet >= n.pause) { this.quiet = undefined; this.next(); }
      }
      if (this.over) { this.u = Math.min(1, this.u + dt / P.total * 2.6); this.after = (this.after || 0) + dt; const last = this.shot === SCRIPT[this.part - 1].shots.length - 1; if (last) this.veil(clamp((this.after - .2) / .8)); if (this.after > (last ? 1.5 : .12)) { this.after = 0; return this.play(this.shot + 1); } } else this.after = 0;
      const b = $('ticks').children[this.shot]; if (b) b.firstChild.style.width = this.u * 100 + '%'; $('note').style.opacity = this.time < 3.6 ? Math.min(1, this.time * 2.5) : Math.max(0, 1 - (this.time - 3.6) * 2);
      T.frame(dt, this.u, calm); return;
    }
    if (this.mode === 'pause') { T.frame(dt * .0001, this.u, calm); return; }
    if (this.mode === 'cast') { T.frame(dt, .5, calm); return; }
    if (this.mode === 'end' && this.wait > 0 && !calm) { this.wait -= dt; $('endc').style.transform = `scaleX(${clamp(this.wait / 8)})`; if (this.wait <= 0) this.open(this.part + 1); }
  }

  // ---- cast page
  openCast(i = 0, twin = this.twin) {
    this.stopAll(); this.job++; this.mode = 'cast'; this.ci = i; this.twin = twin; const C = CAST[i], T = this.T; for (const q of ['title', 'keys', 'end', 'bar', 'subs', 'note', 'card']) show($(q), false); this.veil(0); show($('cast'), true); this.snd.setBed(['hotel']); this.snd.setMusic('mystery', .7); this.orbit.x = this.orbit.y = 0; this.orbit.z = 1;
    const two = twin && C.copy, st = { pose: 'stand', look: 'cam' }, a = two ? { [C.id]: { ...st, p: [this.narrow ? -.27 : -.42, 0], r: 6, face: C.face }, [C.copy]: { ...st, p: [this.narrow ? .27 : .42, 0], r: -6, face: 'copy' } } : { [C.id]: { ...st, p: [0, 0], r: 0, face: C.face } };
    const n = this.narrow, d = two ? (n ? 3.5 : 2.9) : (n ? 4.5 : 4.1); T.load({ set: 'stage', a, c: [{ t: [n ? 0 : -.62, two ? (n ? 1.02 : 1.28) : (n ? .62 : .90), 0], az: two ? 0 : 8, el: 4, d, fov: n ? 34 : 30 }], fill: 1 });
    $('cname').textContent = C.name; $('ctext').textContent = C.text; $('twin').hidden = !C.copy; $('twin').setAttribute('aria-pressed', !!two); $('twin').textContent = two ? 'नक़ल हटाओ' : 'नक़ल साथ में दिखाओ'; $('ctwin').textContent = two ? C.twin : ''; [...$('clist').children].forEach((b, k) => b.setAttribute('aria-current', k === i));
  }
  back() { if (this.part && this.from) { const [p, s] = this.from; this.from = null; this.open(p, s); } else { history.replaceState?.(null, '', location.pathname + location.search); this.title(); } }
  rack() { if (this.mode === 'play') this.toggle(); show($('keys'), true); $('hooks').querySelectorAll('button').forEach((b, i) => { b.classList.toggle('done', this.done.has(i + 1)); b.setAttribute('aria-current', this.part === i + 1); }); $('kx').focus({ preventScroll: true }); }

  route() { const m = /^#bhag-(\d+)$/.exec(location.hash); if (m && SCRIPT[m[1] - 1]) { const b = $('start'); b.textContent = `भाग ${m[1]} देखें`; b.dataset.p = m[1]; b.dataset.s = 0; } }
  bind() {
    const go = (p, s) => { this.snd.start(); this.snd.voiceOn(this.voice.on); this.open(+p, +s || 0); };
    $('hooks').innerHTML = SCRIPT.map((p, i) => `<li><button data-p="${i + 1}"><svg viewBox="0 0 60 92" aria-hidden="true"><circle cx="30" cy="8" r="5" class="nail"/><g class="k"><path d="M30 10v10" class="ring"/><circle cx="30" cy="42" r="24" class="tag"/><circle cx="30" cy="42" r="20" class="rim"/><text x="30" y="51" text-anchor="middle">${i + 1}</text><path d="M44 62v24m0-5h7m-7-7h5" class="bit"/></g></svg><span></span></button></li>`).join(''); $('hooks').querySelectorAll('span').forEach((e, i) => { e.textContent = SCRIPT[i].title; });
    $('clist').innerHTML = CAST.map(() => '<button></button>').join(''); [...$('clist').children].forEach((b, i) => { b.textContent = CAST[i].name; b.onclick = () => this.openCast(i, false); });
    $('start').onclick = e => go(e.target.dataset.p, e.target.dataset.s); $('hooks').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.p, 0); };
    $('tkeys').onclick = $('rack').onclick = () => this.rack(); $('kx').onclick = () => show($('keys'), false); $('tcast').onclick = $('pcast').onclick = () => { if (this.part && ['play', 'pause'].includes(this.mode)) this.from = [this.part, this.shot]; this.snd.start(); this.snd.suspend(false); this.openCast(0, false); }; $('cx').onclick = () => this.back(); $('twin').onclick = () => this.openCast(this.ci, !this.twin);
    $('home').onclick = () => { this.job++; this.part = 0; this.snd.suspend(false); history.replaceState?.(null, '', location.pathname + location.search); this.title(); };
    $('pp').onclick = () => this.toggle(); const jump = d => { if (this.mode === 'card') return; if (this.mode === 'pause') this.snd.suspend(false); this.after = 0; this.quiet = undefined; this.play(d < 0 && this.time > 3 ? this.shot : this.shot + d); this.wake(); }; $('pv').onclick = () => jump(-1); $('nx').onclick = () => jump(1);
    $('ticks').onclick = e => { const b = e.target.closest('button'); if (b && this.mode !== 'card') { this.shot = +b.dataset.s; this.time = 9; jump(-1); } };
    $('snd').onclick = () => { this.snd.start(); this.snd.on = !this.snd.on; this.snd.mute(!this.snd.on); store.set('sound', this.snd.on); this.sync(); };
    $('voc').onclick = () => { this.voice.on = !this.voice.on; store.set('voice', this.voice.on); this.snd.voiceOn(this.voice.on); if (!this.voice.on) { this.voice.stop(); if (this.mode === 'play' && !this.saidAll) this.saidAll = null; } this.sync(); this.tell(this.voice.on ? (this.rec || this.mode !== 'play' || this.voice.ready ? 'आवाज़ चालू' : 'इस डिवाइस में हिंदी आवाज़ नहीं मिली, सबटाइटल चलते रहेंगे') : 'आवाज़ बंद'); };
    $('tal').onclick = () => { this.tall = !this.tall; this.fit(); this.sync(); this.tell(this.tall ? 'खड़ा 9:16 फ़्रेम' : 'पूरी स्क्रीन'); };
    $('endb').onclick = () => go(SCRIPT[this.part] ? this.part + 1 : 1, 0); $('endk').onclick = () => { this.wait = 0; $('endc').parentNode.hidden = true; this.rack(); };
    addEventListener('resize', () => { this.fit(); if (this.mode === 'cast') this.openCast(this.ci); });
    // look around by dragging, zoom by pinch or wheel
    const v = $('view'), pts = new Map(); let moved = 0, gap = 0;
    v.addEventListener('pointerdown', e => { v.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; this.drag = true; gap = 0; });
    v.addEventListener('pointermove', e => { const q = pts.get(e.pointerId); if (e.pointerType === 'mouse') this.wake(); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.orbit.z = clamp(this.orbit.z * gap / g, .45, 2.2); gap = g; } else if (moved > 5) { this.orbit.x -= dx * .0062; this.orbit.y = clamp(this.orbit.y - dy * .0045, -1.1, .7); } });
    const up = e => { if (!pts.delete(e.pointerId)) return; if (!pts.size) { this.drag = false; this.orbitHold = 1.6; if (moved < 6 && ['play', 'pause'].includes(this.mode)) { if (e.pointerType === 'mouse' || !document.body.classList.contains('quiet')) this.toggle(); else this.wake(); } } }; v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
    v.addEventListener('wheel', e => { e.preventDefault(); this.orbit.z = clamp(this.orbit.z * Math.exp(e.deltaY * .001), .45, 2.2); this.orbitHold = 1.6; }, { passive: false }); $('bar').addEventListener('pointermove', () => this.wake());
    addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('keys').hidden) return show($('keys'), false); if (this.mode === 'cast') return this.back(); } if (!['play', 'pause'].includes(this.mode) || !$('keys').hidden || e.target.closest?.('button') && e.key === ' ') return; const f = { ' ': () => this.toggle(), ArrowRight: () => jump(1), ArrowLeft: () => jump(-1), m: () => $('snd').click() }[e.key]; if (f) { e.preventDefault(); f(); } this.wake(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'play') this.toggle(); });
    this.sync();
  }
  tell(t) { const e = $('toast'); e.textContent = t; show(e, true); clearTimeout(this.tt); this.tt = setTimeout(() => show(e, false), 2400); }
}

const CAST = [
  { id: 'tarun', name: 'तरुण', face: 'tired', text: 'बड़ा भाई, 29 साल। नीली जैकेट कभी नहीं उतारता। पूरी दुनिया में सिर्फ़ इसे याद है कि इसका एक छोटा भाई था।' },
  { id: 'varun', copy: 'varunC', name: 'वरुण', face: 'fear', text: 'छोटा भाई, 24 साल। तीन साल पहले पहाड़ घूमने गया और फिर किसी को याद नहीं रहा। लाल स्वेटर, और आँख के नीचे एक तिल।', twin: 'बाईं तरफ़ असली वरुण, दाईं तरफ़ नक़ल। तिल देखिए, और माँग।' },
  { id: 'mother', copy: 'motherC', name: 'माँ', face: 'soft', text: 'पीली साड़ी, लाल बिंदी, और वो आवाज़ जो फ़ोन पर पूछती है: आप कौन बोल रहे हैं?', twin: 'बाईं तरफ़ असली माँ, दाईं तरफ़ नक़ल। पल्लू किस कंधे पर है?' },
  { id: 'bhR', copy: 'bh', name: 'भंडारी', face: 'polite', text: 'होटल धुंधगिरि का रिसेप्शनिस्ट। 1987 की फ़ोटो में भी इतना ही बूढ़ा था।', twin: 'दोनों में से एक ही रिसेप्शन पर बैठता है। माथे का निशान देखिए।' },
  { id: 'father', copy: 'fatherC', name: 'अजनबी', face: 'soft', text: 'भाग 12 में दरवाज़ा खोलकर अंदर आता है। बाईं भौंह पर कटे का पुराना निशान, कलाई पर पुरानी घड़ी।', twin: 'नक़ल के हाथ में घड़ी नहीं है।' },
];
window.app = new App(); window.app.boot();
