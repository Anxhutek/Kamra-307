// The stage manager: owns the renderer, the cast and the sets, and plays one shot at a time.
import * as THREE from 'three';
import { D, V, G, clamp, lerp, ss, canvas, clay, mesh, lathe, grp, at, plane, box } from './kit.js';
import { Puppet, CAST, watch, hand } from './people.js';
import { sleeveOf } from './wardrobe.js';
import * as SETS from './sets.js';
import * as P from './props.js';
import { Lens } from './lens.js';

const CASTLIST = { tarun: ['tarun'], varun: ['varun'], varunC: ['varun', 1], mother: ['mother'], motherC: ['mother', 1], father: ['father'], fatherC: ['father', 1], bh: ['bhandari', 1], bhR: ['bhandari'], tarun2: ['tarun'], boy1: ['boy1'], boy2: ['boy2'], staff1: ['staff1'], staff2: ['staff2'] };
const BUILD = { ...SETS, room: SETS.room307, ruin: c => SETS.hotel(c, true) };
const ease = { io: t => t * t * (3 - 2 * t), lin: t => t, out: t => 1 - (1 - t) ** 3, in: t => t ** 2.2 };

// What shiny things reflect: a dim room with one tall window and a weak lamp.
function gloom() { const s = new THREE.Scene(), w = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }), b = (m, x, y, z, a, h, d) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, h, d), m); q.position.set(x, y, z); s.add(q); }; b(w('#2a2c28', .55), 0, 0, 0, 10, 6, 10); b(w('#16120d'), 0, -2.9, 0, 9.8, .1, 9.8); b(w('#8fa6b0', 3.2), -4.7, .9, 1.6, .1, 2.6, 1.3); b(w('#ffcf96', 4), 3.2, 1.7, 3.6, .7, .5, .7); b(w('#ffd9a8', 1.6), 1.0, 2.8, -1.5, 1.4, .1, .4); return s; }

export class Theatre {
  constructor(cv, { low = false } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.NoToneMapping; this.lens = new Lens(r); const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(gloom(), .03).texture; pm.dispose(); this.fxs = {};
    this.cam = new THREE.PerspectiveCamera(32, 1, .03, 120); this.sets = {}; this.actors = {}; this.photos = {}; this.extra = {};
    this.ctx = { photos: this.photos, actors: this.actors, watch };
    this.fill = new THREE.PointLight('#ffe9cf', 1, 3.6, 1.5); this.clock = 0; this.n = 0; this.q = 2; this.k = 1; this.still = false;
  }
  // How much picture the device can afford: 0 light, 3 full. Pixels first, then samples, then how often shadows move.
  tier(q) { this.q = q; this.lens.tier(q); for (const S of Object.values(this.sets)) S.lite = q < 2; if (this.w) this.size(this.w, this.h); }
  size(w, h) { this.w = w; this.h = h; const d = this.dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt([4.2e5 * this.k, 8e5, 1.35e6, 2.1e6][this.q] / (w * h))); this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.lens.size(Math.round(w * d), Math.round(h * d)); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  actor(n) { return this.actors[n] ??= new Puppet(CASTLIST[n][0], !!CASTLIST[n][1]); }
  stage(n) { if (!this.sets[n]) { const S = this.sets[n] = BUILD[n](this.ctx); S.name = n; S.lite = this.q < 2; S.scene.environment = this.env; S.scene.environmentIntensity = .55; } return this.sets[n]; }

  // Family portraits are photographed from the real puppets, then printed.
  makePhotos() {
    const W = 768, H = 512, s = new THREE.Scene(); s.background = new THREE.Color('#5d6a62');
    const k = new THREE.SpotLight('#fff0d8', 60, 0, .7, .7, 1.6); k.position.set(1.6, 3, 4); k.target.position.set(0, 1.3, 0); s.add(k, k.target, new THREE.HemisphereLight('#c8d4d0', '#5a4636', 1.6));
    const c = new THREE.PerspectiveCamera(24, W / H, .1, 30), rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), px = new Uint8Array(W * H * 4);
    const shoot = (list, y, z, grade) => {
      const on = list.map(([n, x, st, zz = 0]) => { const a = this.actor(n); a.set({ p: [x, zz], pose: 'stand', still: 1, r: x * -7, ...st }); s.add(a.root); return a; });
      c.position.set(0, y, z); c.lookAt(0, y - .05, 0); this.r.setRenderTarget(rt); this.r.render(s, c); this.r.readRenderTargetPixels(rt, 0, 0, W, H, px); this.r.setRenderTarget(null); on.forEach(a => s.remove(a.root));
      const t = new THREE.CanvasTexture(canvas(W, H, g => {
        const d = g.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = ((H - 1 - j) * W + i) * 4, b = (j * W + i) * 4; let q = [0, 1, 2].map(m => Math.pow(px[a + m] / 255, 1 / 2.2) * 255); if (grade) { const l = q[0] * .35 + q[1] * .5 + q[2] * .15, n = (Math.sin(i * 91.7 + j * 47.3) * 9999 % 1) * 13; q = [l * 1.02 + 14 + n, l * .97 + 11 + n, l * .88 + 6 + n]; } d.data.set([...q, 255], b); }
        g.putImageData(d, 0, 0); const v = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95); v.addColorStop(0, 'rgba(30,18,6,0)'); v.addColorStop(1, 'rgba(30,18,6,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.strokeStyle = grade ? '#d8d2c0' : '#efe6d0'; g.lineWidth = 26; g.strokeRect(0, 0, W, H);
      })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    };
    const sm = { face: 'smile' };
    this.photos.two = shoot([['tarun', -.82, sm], ['mother', .82, sm]], 1.22, 4.1);
    this.photos.one = shoot([['tarun', -.82, sm], ['varun', -.34, sm], ['mother', .82, sm]], 1.22, 4.1);
    this.photos.copies = shoot([['fatherC', -.56, { face: 'copy' }], ['varunC', .02, { face: 'copy' }], ['motherC', .56, { face: 'copy' }]], 1.30, 3.3);
    this.photos.p1987 = shoot([['staff1', -.95, {}], ['staff2', -.46, {}], ['bhR', 0, { face: 'polite' }, .12], ['staff1b', .48, {}], ['staff2b', .95, {}]].map(q => q[0].endsWith('b') && q[0] !== 'bh' ? (CASTLIST[q[0]] = [q[0].slice(0, -1), 1], q) : q), 1.30, 3.7, 1);
    rt.dispose();
  }
  makeCorridorPic() { // what the viewer's own phone shows in part 15
    const S = this.stage('corridor'); S.set({}); S.tick(0); const W = 256, H = 556, rt = new THREE.WebGLRenderTarget(W, H, { samples: 2 }), c = new THREE.PerspectiveCamera(70, W / H, .05, 30); c.position.set(-6.2, 1.5, .1); c.lookAt(2, 1.1, -.1); this.r.setRenderTarget(rt); this.r.render(S.scene, c); this.r.setRenderTarget(null); this.pic = rt.texture;
  }

  freeHand({ at: p, f, n, who = 'tarun', curl = .3, spread = 0, left = false, long = .34, cuff = .028 }) { // a hand on its own, for close-ups
    const o = CAST[who], h = hand(o.skin), g = new G(); h.scale.set((left ? 1 : -1) * 1.06, 1.06, 1.06); h.userData.curl(curl, spread); g.add(h);
    const cm = sleeveOf(who), q = []; cm.vertexColors = false; for (let i = 0; i <= 30; i++) { const t = i / 30; q.push([.043 + .012 * t + (who === 'tarun' ? .010 * Math.abs(Math.sin(t * 15)) : 0), cuff + t * long]); } if (cuff > .03) g.add(mesh(new THREE.CylinderGeometry(.032, .026, cuff + .03, 20), clay(o.skin, { roughness: .66 }), 0, (cuff + .03) / 2, 0)); { const l = lathe(q, cm, 30), u = l.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .32, u.getY(i) * long); g.add(l); }
    const y = V(...f).normalize().negate(), z = V(...n).normalize(); z.addScaledVector(y, -z.dot(y)).normalize(); const x = y.clone().cross(z); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.position.set(...p); g.userData.h = h; return g;
  }

  target(t) {
    if (Array.isArray(t)) return V(...t); if (typeof t === 'function') return t(this.S, this); if (t?.isVector3) return t.clone();
    const [n, w] = t.split('.'); if (this.extra[n]) return this.extra[n].getWorldPosition(V()); return this.actor(n).pos(w || 'head');
  }
  eye(k) { // turn a camera note {t, az, el, d} or {at, t} into a position
    const t = this.target(k.t); t.y += k.up || 0; t.x += k.right || 0; t.z += k.fwd || 0; let p; const near = typeof k.t === 'string' && (!k.t.includes('.') || k.t.endsWith('.head')) && !this.extra[k.t.split('.')[0]] ? .80 : 1;
    if (k.at) p = V(...k.at); else { const a = (k.az || 0) * D, e = (k.el || 0) * D; p = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar((k.d || 1.5) * near).add(t); k = { ...k, near }; }
    return { p, t, f: k.fov, near: k.near || 1 };
  }

  load(shot) {
    if (shot.seq) { this.seq = shot.seq; this.shot = shot; this.seqI = -1; return this.pick(0); }
    this.seq = null; this.shot = shot; this.setup(shot);
  }
  pick(u) { let i = 0; this.seq.forEach((q, k) => { if (u >= q[0]) i = k; }); if (i !== this.seqI) { this.seqI = i; this.u0 = this.seq[i][0]; this.u1 = this.seq[i + 1]?.[0] ?? 1; this.setup(this.seq[i][1]); } }
  setup(s) {
    this.cur = s; delete this.fxs.cold; for (const a of Object.values(this.actors)) { a.root.removeFromParent(); a.root.traverse(o => o.layers.set(0)); }
    for (const e of Object.values(this.extra)) e.removeFromParent(); this.extra = {};
    const S = this.S = this.stage(s.set); S.set(s.o || {}); S.tick(this.clock);
    this.on = [];
    const place = (n, st, scene) => {
      const a = this.actor(n); scene.add(a.root); this.on.push(a);
      if (a.watchOn) a.watchOn.visible = n !== 'fatherC' && !st.nowatch; if (st.watch && !a.watchOn) a.watchOn = a.addWatch(); if (n === 'tarun' && a.watchOn) a.watchOn.visible = !!st.watch;
      a.wear('phoneR', st.phone ? this.phoneFor(st.phone) : null); a.wear('chin', st.chin ? (() => { const m = P.mobile(); m.userData.scr.material.map = this.recT ??= P.recScreen(); return m; })() : null); a.wear('pack', st.pack ? P.pack(st.pack === 1 ? '#1b1d20' : st.pack) : null);
      const q = { ...st }; if (st.phone && !st.rh) { q.rh = 'ear'; q.curlR ??= .75; q.rhr ??= 40; } if (st.chin) { q.lh = 'phone'; q.curlL ??= .6; } for (const k of ['look']) if (typeof q[k] === 'string') { const w = q[k]; q[k] = w === 'cam' ? () => this.cam.position : () => this.actor(w.split('.')[0]).pos(w.split('.')[1] || 'head'); }
      a.set(q); if (st.ghost) a.root.traverse(o => { if (!o.isLight) o.layers.set(1); }); a.root.visible = true; return a;
    };
    for (const [n, st] of Object.entries(s.a || {})) place(n, st, S.scene);
    if (S.mirror?.camera) S.mirror.camera.layers.enable(1);
    if (s.portal) { const H = this.H = this.stage('dining'); H.set(s.portal.o || {}); for (const [n, st] of Object.entries(s.portal.a || {})) place(n, st, H.scene); } else this.H = null;
    if (s.add) { this.extra = s.add(this, S); Object.values(this.extra).forEach(o => S.scene.add(o)); }
    S.scene.add(this.fill); this.fill.color.set(s.fillC || '#ffe9cf'); this.fillK = s.fill ?? .9;
    this.t0 = this.clock; this.step(0, true); this.on.forEach(a => a.tick(this.clock)); this.keys = this.camKeys(s.c); this.step(0, true);
  }
  // Get a whole part ready before it starts: build its rooms and people, compile every surface, send every texture. Returns when nothing is left to stumble on.
  async warm(shots, alive = () => true, tell = () => { }) {
    const r = this.r, L = this.lens.main, nap = () => new Promise(y => setTimeout(y, 0)), keep = [L.viewport.clone()];
    const all = shots.flatMap(s => s.seq ? s.seq.map(k => k[1]) : [s]); for (const [i, q] of all.entries()) {
      tell(i / all.length); await nap(); if (!alive()) return; this.seq = null; this.setup(q); const jobs = [[this.S.scene, this.cam], ...(this.H ? [[this.H.scene, this.S.pcam]] : [])];
      for (const [sc, c] of jobs) { r.setRenderTarget(L); const done = r.compileAsync(sc, c); r.setRenderTarget(null); await Promise.race([done, new Promise(y => setTimeout(y, 6000))]); if (!alive()) return; }
      L.viewport.set(0, 0, 8, 8); this.lens.quiet = true; try { for (const u of [.5, .03, .97]) this.frame(.001, u, true); } finally { L.viewport.copy(keep[0]); this.lens.quiet = false; } this.S.fresh = true;
    }
    const gl = r.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; f && i < 120 && alive(); i++) { const q = gl.clientWaitSync(f, 0, 0); if (q === gl.ALREADY_SIGNALED || q === gl.CONDITION_SATISFIED || q === gl.WAIT_FAILED) break; await new Promise(y => setTimeout(y, 40)); } // let the graphics chip catch up
  }
  phoneFor(k) { if (k === 'mobile') { const m = P.mobile(); m.userData.scr.material.color.set('#8fb8ff'); m.userData.scr.material.map = this.callT ??= P.callScreen(); return m; } return P.receiver(k === 'beige' ? '#cdbd98' : '#141414'); }
  camKeys(c) { return (Array.isArray(c[0]) ? c : [[0, c[0]], [1, c[1] || c[0]]]).map(([u, k]) => [u, this.eye(k), k]); }

  step(u, force) { // everything moves on every picture; shadows, mirrors and the view into the house follow a little less often
    const t = this.clock, s = this.cur, n = ++this.n, k = this.q > 1 ? 2 : 3;
    this.S.tick(t); this.H?.tick(t); s.fn?.(u, t - this.t0, this.S, this); this.on.forEach(a => a.tick(t)); if (force || n % k === 0) this.r.shadowMap.needsUpdate = true; if (force || n % k === 1) this.dirty = true; if (force) this.S.fresh = true;
  }
  frame(dt, uAll, calm) {
    this.clock += dt; if (this.seq) this.pick(uAll); const u = this.seq ? clamp((uAll - this.u0) / (this.u1 - this.u0)) : uAll;
    this.step(u); const s = this.cur, K = this.keys = s.live ? this.camKeys(s.c) : this.keys; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const [ua, a, ka] = K[i], [ub, b, kb] = K[i + 1] || K[i], q = calm ? .5 : ease[s.e || 'io'](clamp((u - ua) / Math.max(1e-4, ub - ua)));
    const p = a.p.clone().lerp(b.p, q), t = a.t.clone().lerp(b.t, q), c = this.cam;
    if (!ka.at && !kb.at) { const az = lerp(ka.az || 0, kb.az || 0, q) * D, el = lerp(ka.el || 0, kb.el || 0, q) * D, d = lerp((ka.d || 1.5) * a.near, (kb.d || 1.5) * b.near, q); p.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(t); }
    const hh = calm ? 0 : (s.hh || 0), n = this.clock; p.x += hh * .012 * (Math.sin(n * 2.1) + Math.sin(n * 5.3) * .5); p.y += hh * .012 * (Math.sin(n * 2.7 + 1) + Math.sin(n * 6.1) * .4); t.x += hh * .010 * Math.sin(n * 3.3 + 2); t.y += hh * .010 * Math.sin(n * 2.9);
    let fov = lerp(ka.fov || s.fov || 30, kb.fov || s.fov || 30, q); if (c.aspect < .5) fov *= 1 + (.5 - c.aspect) * .8; // very tall phones see a little more
    if (this.orbit) { const o = this.orbit, v = p.clone().sub(t), sp = new THREE.Spherical().setFromVector3(v); sp.theta += o.x; sp.phi = clamp(sp.phi + o.y, .12, 2.6); sp.radius *= o.z; p.setFromSpherical(sp).add(t); }
    c.fov = fov; c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(t); c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.fill.position.copy(p).add(V(-.12, .22, 0).applyQuaternion(c.quaternion)); this.fill.intensity = this.fillK * .44 * clamp(p.distanceTo(t) * .9, .2, 1.6);
    if (this.H && this.S.portalOn && this.dirty) { const pc = this.S.pcam, k = s.portal.c, f2 = this.S.portal.visible; this.S.portal.visible = false; const e = typeof k === 'function' ? k(u) : k; pc.position.set(...e.at); pc.fov = e.fov || 40; pc.lookAt(...e.t); pc.updateProjectionMatrix(); const au = this.r.shadowMap.needsUpdate; this.r.shadowMap.needsUpdate = true; this.r.setRenderTarget(this.S.rt); this.r.render(this.H.scene, pc); this.r.setRenderTarget(null); this.r.shadowMap.needsUpdate = au; this.S.portal.visible = f2; this.dirty = false; }
    this.shoot(this.S.scene, c, dt, p.distanceTo(t), calm);
  }
  // Jolts for the eyes: flick, glitch, shake, black, punch, cold
  jolt(n, v = 1) { this.fxs[n] = { t: 0, v }; }
  shoot(scene, c, dt, focus, calm) {
    const F = this.fxs, L = this.lens, q = (n, len, f) => { const e = F[n]; if (!e) return 0; e.t += dt; if (e.t > len) { delete F[n]; return 0; } return f(e.t / len, e.t) * e.v; }, R = k => { const s = Math.sin(this.clock * 991.7 + k * 77.7) * 43758.5; return s - Math.floor(s); };
    const shake = q('shake', .9, k => (1 - k) ** 2) + q('punch', .45, k => (1 - k) ** 3) * 1.6, gl = q('glitch', .5, k => R(1) > .25 + k * .5 ? 1 - k * .6 : 0), dark = q('flick', 1.3, k => R(Math.floor(k * 16)) > .52 - k * .4 ? 0 : .82), blk = q('black', .55, k => k < .7 ? 1 : 0), punch = F.punch ? 1 - F.punch.t / .45 : 0;
    if (shake) { c.position.x += (R(2) - .5) * .035 * shake; c.position.y += (R(3) - .5) * .035 * shake; c.rotateZ((R(4) - .5) * .05 * shake); } if (punch) { c.fov *= 1 - .16 * punch; c.updateProjectionMatrix(); } c.updateMatrixWorld();
    const cold = F.cold ? (F.cold.t += dt, F.cold.v * ss(0, 1.2, F.cold.t)) : 0; L.render(scene, c, { t: this.clock, focus, glitch: gl, dark: Math.max(dark, blk), cold, punch, calm });
  }
}
