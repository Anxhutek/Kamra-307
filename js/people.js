// The cast: people with a small skeleton, a sculpted head (human.js) and tailored clothes (wardrobe.js).
// A "copy" (नक़ल) is the same person mirrored left to right, so moles and scars change side.
import * as THREE from 'three';
import { buildHead, headGeometry } from './human.js';
import { dress, hand } from './wardrobe.js';
export { hand };
import { D, V, G, clamp, lerp, ss, rng, clay, cloth, knit, metal, steel, mesh, ball, cyl, caps, tube, lathe, box, grp, at, tex } from './kit.js';

const UP = V(0, 1, 0), DOWN = V(0, -1, 0);

export const CAST = {
  tarun: { h: 1.74, skin: '#a58270', hair: '#120d0a', iris: '#3a2113', stubble: .42, brow: 1.25, jaw: .30, w: 1.0, wear: 'jacket', hairdo: 'short', tired: .3 },
  varun: { h: 1.70, skin: '#ad8a77', hair: '#0f0b09', iris: '#3f2415', stubble: 0, brow: .85, jaw: .36, w: .97, wear: 'sweater', hairdo: 'curls', mole: 1, tired: .06, cheek: 1.25 },
  bhandari: { h: 1.66, skin: '#a38d7e', hair: '#cfcbc2', iris: '#4a463f', stubble: 0, brow: .7, jaw: .42, w: .90, wear: 'waistcoat', hairdo: 'slick', scar: 'head', moustache: 'thin', tired: .7, old: 1, cheek: -.6 },
  mother: { h: 1.58, skin: '#ab8873', hair: '#17120f', iris: '#38200f', stubble: 0, brow: .6, jaw: .26, w: 1.05, wear: 'saree', hairdo: 'bun', bindi: 1, tired: .28, woman: 1, old: .5, cheek: 1.5 },
  father: { h: 1.78, skin: '#9a7663', hair: '#4c4742', iris: '#33200f', stubble: .1, brow: 1.15, jaw: .22, w: 1.08, wear: 'vest', hairdo: 'crop', scar: 'brow', moustache: 'thick', tired: .45, old: .8, watch: 1, cheek: .8 },
  staff1: { h: 1.72, skin: '#a07c66', hair: '#1a1512', iris: '#222', brow: 1, jaw: .3, w: 1, wear: 'waistcoat', hairdo: 'short', moustache: 'thin' },
  staff2: { h: 1.64, skin: '#86654f', hair: '#1a1512', iris: '#222', brow: 1, jaw: .36, w: .95, wear: 'waistcoat', hairdo: 'crop' },
  guest1: { h: 1.6, skin: '#aaa', hair: '#999', iris: '#222', brow: .6, jaw: .24, w: 1.06, hairdo: 'bun', woman: 1, cheek: 1.4 },
  guest2: { h: 1.7, skin: '#aaa', hair: '#999', iris: '#222', brow: 1, jaw: .18, w: 1.1, hairdo: 'crop', moustache: 'thick', old: 1, cheek: -.3 },
  guest3: { h: 1.7, skin: '#aaa', hair: '#999', iris: '#222', brow: 1, jaw: .44, w: .92, hairdo: 'slick', cheek: .2 },
  boy1: { h: 1.32, skin: '#a58270', hair: '#120d0a', iris: '#3a2113', kid: .7, brow: .7, jaw: .3, w: 1.02, wear: 'tee', shirt: '#355d8c', hairdo: 'short', cheek: 1.6, big: 1.18 },
  boy2: { h: 1.02, skin: '#ad8a77', hair: '#0f0b09', iris: '#3f2415', kid: 1, brow: .5, jaw: .3, w: 1.04, wear: 'tee', shirt: '#b23a32', hairdo: 'curls', mole: 1, cheek: 2, big: 1.36 },
};

// ---- Expressions ------------------------------------------------------------
// brow: height, tilt (+ = worried); lid: 0 shut, 1 wide; low: lower lid; c: smile; o: open; w: width
const FACES = {
  neutral: { brow: 0, tilt: 0, lid: .72, low: .5, c: 0, o: 0, w: 1 },
  blank: { brow: .35, tilt: .15, lid: .82, low: .55, c: .05, o: .06, w: .9 },
  tired: { brow: -.15, tilt: .3, lid: .52, low: .55, c: -.2, o: 0, w: 1 },
  sad: { brow: .1, tilt: .8, lid: .6, low: .6, c: -.55, o: 0, w: .95 },
  cry: { brow: .2, tilt: 1, lid: .45, low: .75, c: -.5, o: .28, w: 1.05, tears: 1 },
  weep: { brow: .25, tilt: .95, lid: .62, low: .7, c: .45, o: .16, w: 1.1, tears: 1 },
  fear: { brow: .75, tilt: .75, lid: 1, low: .3, c: -.3, o: .28, w: .9 },
  shock: { brow: 1, tilt: .3, lid: 1.08, low: .2, c: -.1, o: .6, w: .72 },
  scream: { brow: .4, tilt: -.6, lid: .82, low: .5, c: -.2, o: 1.25, w: 1.02 },
  worry: { brow: .3, tilt: .6, lid: .8, low: .5, c: -.25, o: .06, w: .92 },
  grim: { brow: -.5, tilt: -.5, lid: .66, low: .6, c: -.25, o: 0, w: .95 },
  smile: { brow: .2, tilt: .15, lid: .66, low: .75, c: .85, o: .06, w: 1.18 },
  laugh: { brow: .35, tilt: .2, lid: .42, low: .9, c: 1, o: .5, w: 1.2 },
  soft: { brow: .1, tilt: .6, lid: .6, low: .65, c: .5, o: 0, w: 1.05 },
  polite: { brow: -.1, tilt: -.1, lid: .62, low: .5, c: .6, o: 0, w: 1.12 },
  copy: { brow: .05, tilt: -.1, lid: 1.0, low: .3, c: 1.5, o: 0, w: 1.42, noblink: 1 },
  talk: { brow: .1, tilt: .2, lid: .74, low: .5, c: 0, o: .35, w: .95 },
  closed: { brow: .05, tilt: .35, lid: 0, low: .9, c: 0, o: 0, w: 1, noblink: 1 },
  peace: { brow: .05, tilt: .5, lid: 0, low: .9, c: .4, o: 0, w: 1, noblink: 1 },
};

export const faceOf = n => FACES[n] || FACES.neutral;

const UA = .285, FA = .262, TH = .42, SH = .40;

// ---- Poses -----------------------------------------------------------------
// Angles in degrees. ua: upper arm [fwd-, , out], th: thigh [fwd-, , out], fa / sh: bend.
const P0 = { y: 0, spine: [2, 0, 0], neck: [0, 0, 0], uaL: [6, 0, 8], uaR: [6, 0, -8], faL: -16, faR: -16, thL: [0, 0, 3], thR: [0, 0, -3], shL: 0, shR: 0, curl: .3 };
const POSES = {
  stand: {},
  slump: { spine: [12, 0, 0], neck: [14, 0, 0], uaL: [2, 0, 5], uaR: [2, 0, -5] },
  walk: { spine: [4, 0, 0], thL: [-22, 0, 2], shL: 10, thR: [18, 0, -2], shR: 22, uaL: [20, 0, 7], uaR: [-20, 0, -7], faL: -22, faR: -30 },
  run: { spine: [16, 0, 0], thL: [-52, 0, 2], shL: 42, thR: [28, 0, -2], shR: 58, uaL: [46, 0, 9], uaR: [-52, 0, -9], faL: -82, faR: -88, y: -.03 },
  sit: { sit: 1, spine: [6, 0, 0], thL: [-84, 0, 6], thR: [-84, 0, -6], shL: 84, shR: 84, uaL: [-22, 0, 7], uaR: [-22, 0, -7], faL: -52, faR: -52 },
  sitlean: { sit: 1, spine: [22, 0, 0], neck: [-6, 0, 0], thL: [-84, 0, 8], thR: [-84, 0, -8], shL: 84, shR: 84, uaL: [-30, 0, 6], uaR: [-30, 0, -6], faL: -50, faR: -50 },
  floor: { sit: 1, floor: 1, spine: [-4, 0, 0], thL: [-112, 0, 8], thR: [-88, 0, -8], shL: 118, shR: 26, uaL: [-26, 0, 9], uaR: [-10, 0, -14], faL: -46, faR: -26 },
  kneel: { y: -.40, spine: [10, 0, 0], thL: [-86, 0, 6], shL: 92, thR: [8, 0, -4], shR: 86, uaL: [-24, 0, 8], uaR: [-24, 0, -8], faL: -40, faR: -40 },
  crouch: { y: -.36, spine: [26, 0, 0], neck: [-14, 0, 0], thL: [-98, 0, 10], shL: 126, thR: [-60, 0, -8], shR: 118, uaL: [-40, 0, 8], uaR: [-40, 0, -8], faL: -40, faR: -40 },
  lie: { lie: 1, spine: [0, 0, 0], neck: [8, 0, 0], uaL: [0, 0, 10], uaR: [-10, 0, -10], faL: -20, faR: -60 },
  pull: { spine: [-16, 0, 0], y: -.05, thL: [-32, 0, 6], shL: 30, thR: [10, 0, -6], shR: 24 },
};

const s0 = v => (v || 0) * D;
let uid = 0;
export class Puppet {
  constructor(name, copy = false) {
    const o = this.o = CAST[name];
    this.name = name; this.copy = copy; this.seed = ++uid;
    const root = this.root = new G(), body = this.body = new G(); body.name = 'body'; root.add(body);
    this.k = o.h / 1.70; body.scale.set(this.k * (copy ? -1 : 1), this.k, this.k);
    const J = this.J = {}, j = (n, p, x, y, z) => { J[n] = at(new G(), x, y, z); (p ? J[p] : body).add(J[n]); };
    j('hips', null, 0, .885, 0); j('spine', 'hips', 0, .02, 0); j('chest', 'spine', 0, 0, 0); j('neck', 'chest', 0, .455, -.004); j('head', 'neck', 0, .170, .018);
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      j('ua' + s, 'chest', k * (o.woman ? .132 : .150), .352, -.004); j('fa' + s, 'ua' + s, 0, -UA, 0); j('ha' + s, 'fa' + s, 0, -FA, 0);
      j('th' + s, 'hips', k * .080, -.03, 0); j('sh' + s, 'th' + s, 0, -TH, 0); j('ft' + s, 'sh' + s, 0, -SH + .005, 0);
    }
    dress(body, J, o);
    const head = J.head; head.scale.setScalar(o.big || 1.07); this.H = buildHead({ cheek: 1, ...o }); head.add(this.H); this.F = this.H.userData.F; this.H.userData.bind(J);
    this.hand = {};
    for (const [s, k] of [['L', 1], ['R', -1]]) { const h = hand(o.skin); h.scale.set(k * 1.06, 1.06, 1.06); J['ha' + s].add(h); this.hand[s] = h; }
    if (o.watch) this.watchOn = this.addWatch();
    this.set({ pose: 'stand', face: 'neutral' });
  }
  addWatch(side = 'L') {
    const w = watch(); this.J['fa' + side].add(at(w, 0, -FA + .012, 0, 0, side === 'L' ? 1.1 : -1.1, 0)); w.scale.setScalar(1); return w;
  }
  // Where things are in the world.
  pos(what = 'head') { const m = { head: this.J.head, chest: this.J.chest, hips: this.J.hips, lh: this.hand.L, rh: this.hand.R }[what] || this.J.head; const v = V(0, what === 'chest' ? .28 : what === 'lh' || what === 'rh' ? -.05 : 0, 0); m.updateWorldMatrix(true, false); return m.localToWorld(v); }
  set(s) {
    this.s = s = { face: 'neutral', ...s };
    const p = this.p = { ...P0, ...(POSES[s.pose || 'stand'] || {}), ...(s.tweak || {}) };
    const g = this.root; g.position.set(s.p?.[0] ?? 0, s.y || 0, s.p?.[1] ?? 0); g.rotation.set(0, (s.r || 0) * D, 0);
    this.body.position.y = 0; this.body.rotation.set(0, 0, 0);
    if (p.lie) { this.body.rotation.x = -Math.PI / 2; this.body.position.y = .12; }
    for (const k of ['L', 'R']) this.hand[k].userData.curl(s['curl' + k] ?? p.curl, s['spread' + k] || 0);
    this.t = -1; this.tick(0);
  }
  // Called about 12 times a second, like stop-motion frames.
  tick(t) {
    const { J, p, s } = this, e = this.seed * 1.7, br = Math.sin(t * 1.9 + e), still = s.still ? 0 : 1, copyish = this.copy ? .25 : 1;
    const seatH = p.floor ? .09 : (s.seat ?? .47), base = p.sit ? seatH / this.k + .075 : .885 + p.y;
    J.hips.position.y = base + .0015 * br * still;
    const shake = (s.shake || 0) * .02;
    const e3 = (o, a, m = 1) => o.rotation.set(a[0] * D * m, a[1] * D, a[2] * D);
    e3(J.spine, p.spine); J.spine.rotation.x += .010 * br * still; J.spine.rotation.z += .006 * Math.sin(t * .8 + e) * still * copyish + Math.sin(t * 31 + e) * shake * .5;
    J.chest.scale.set(1 + .006 * br * still, 1, 1 + .012 * br * still);
    e3(J.neck, p.neck);
    for (const k of ['L', 'R']) { e3(J['ua' + k], p['ua' + k]); J['fa' + k].rotation.set(p['fa' + k] * D, 0, 0); J['ha' + k].rotation.set(0, (k === 'L' ? -70 : 70) * D, 0); e3(J['th' + k], p['th' + k]); J['sh' + k].rotation.set(p['sh' + k] * D, 0, 0); J['ft' + k].rotation.set(p.sit || p.lie ? 0 : -(p['th' + k][0] + p['sh' + k]) * D, 0, 0); }
    if (s.cycle) {
      const w = t * (s.pace || 5.4), A = s.cycle * 30, q = Math.sin(w), c = Math.cos(w);
      for (const [k, d] of [['L', 1], ['R', -1]]) { J['th' + k].rotation.x = -d * q * A * D; J['sh' + k].rotation.x = Math.max(4, (d * c * .9 + .35) * A * 1.1) * D; J['ft' + k].rotation.x = -(J['th' + k].rotation.x + J['sh' + k].rotation.x) * .6; J['ua' + k].rotation.x = d * q * A * .8 * D; J['fa' + k].rotation.x = -(18 + s.cycle * 22) * D; }
      J.hips.position.y -= .012 * Math.abs(q) * s.cycle; J.hips.rotation.y = q * .06;
    } else J.hips.rotation.y = 0;
    J.head.rotation.set(.02 * Math.sin(t * .9 + e) * still * copyish, .03 * Math.sin(t * .53 + e) * still * copyish, .02 * Math.sin(t * .7 + e * 2) * still * copyish + Math.sin(t * 27) * shake);
    this.root.updateMatrixWorld(true);
    if (s.look) this.gaze(typeof s.look === 'function' ? s.look() : s.look, s.eyesOnly);
    else { const sx = Math.sin(Math.floor(t * .7 + e) * 12.9) * .05, sy = Math.sin(Math.floor(t * .9 + e) * 7.7) * .025; this.F.eyes.forEach(x => x.rotation.set((s.eye?.[1] || 0) * D * -1 + sy, (s.eye?.[0] || 0) * D + sx, 0)); }
    this.root.updateMatrixWorld(true);
    if (s.lh) this.reach('L', s.lh, s.lhr); if (s.rh) this.reach('R', s.rh, s.rhr);
    const f = FACES[s.face] || FACES.neutral, ph = (t * .27 + e * .37) % 1, blink = f.noblink || s.still || this.copy ? 0 : ph > .965 ? 1 : 0;
    let fx = f;
    if (s.talk) { const m = s.env ? s.talk : Math.max(0, Math.sin(t * 13 + e) * .5 + Math.sin(t * 7.3) * .5) * s.talk; this.op = lerp(this.op || 0, m, .6); fx = { ...f, o: (f.o || 0) * .55 + this.op * (f.o > .5 ? .5 : .62), w: f.w - .06 * this.op }; }
    if (s.lid !== undefined) fx = { ...fx, lid: s.lid };
    this.F.apply(fx, blink);
  }
  gaze(target, eyesOnly) {
    const { J } = this, m = J.chest.matrixWorld, t = Array.isArray(target) ? V(...target) : target;
    J.neck.updateWorldMatrix(true, false);
    const from = J.head.getWorldPosition(V()), inv = J.neck.getWorldQuaternion(new THREE.Quaternion()).invert();
    const d = t.clone().sub(from).applyQuaternion(inv); if (this.copy) d.x *= -1;
    let yaw = Math.atan2(d.x, d.z), pit = -Math.atan2(d.y, Math.hypot(d.x, d.z));
    const hy = eyesOnly ? 0 : clamp(yaw * .82, -1.15, 1.15), hp = eyesOnly ? 0 : clamp(pit * .75, -.6, .7);
    J.head.rotation.x += hp; J.head.rotation.y += hy;
    const ey = clamp(yaw - hy, -.55, .55), ep = clamp(pit - hp, -.35, .4);
    this.F.eyes.forEach(x => x.rotation.set(ep, ey, 0));
  }
  spot(n, side) { // named places near the head, in world space
    const s = side === 'L' ? 1 : -1, H = this.J.head, q = { ear: [s * .112, -.050, .030], phone: [s * .03, -.165, .150], mouth: [s * .016, -.068, .118], chin: [s * .026, -.118, .092], cover: [s * .012, -.060, .114], brow: [s * .040, .070, .105], hair: [s * .055, .118, .060], cheek: [s * .064, -.040, .076], heart: null }[n];
    if (n === 'heart') return this.J.chest.localToWorld(V(s * .02, .27, .16));
    if (n === 'lap') return this.J.hips.localToWorld(V(s * .10, .10, .34));
    return H.localToWorld(V(...q));
  }
  reach(side, to, twist = 0) {
    const { J } = this, up = J['ua' + side], fo = J['fa' + side], par = up.parent, s = side === 'L' ? 1 : -1;
    let w; if (typeof to === 'string') w = this.spot(to, side); else if (typeof to === 'function') w = to(); else if (to.w) w = V(...to.w); else w = this.body.localToWorld(V(...to));
    par.updateWorldMatrix(true, false);
    const T = par.worldToLocal(w.clone()).sub(up.position), L = clamp(T.length(), .08, UA + FA + .045 - .001), a = UA, b = FA + .045, dir = T.clone().normalize();
    const c = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), pole = V(s * .55, -1, -.35); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const el = dir.clone().multiplyScalar(a * c).addScaledVector(pole, a * Math.sqrt(1 - c * c));
    up.quaternion.setFromUnitVectors(DOWN, el.clone().normalize());
    const f = dir.multiplyScalar(L).sub(el).applyQuaternion(up.quaternion.clone().invert()).normalize();
    fo.quaternion.setFromUnitVectors(DOWN, f);
    const H = J['ha' + side], pn = this.s['palm' + side];
    if (pn) { // press the palm against a surface, fingers up
      const y = V(...(this.s['fing' + side] || [0, 1, 0])).normalize().negate(), z = V(...pn); z.addScaledVector(y, -z.dot(y)).normalize();
      H.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); fo.updateWorldMatrix(true, false); H.quaternion.premultiply(fo.getWorldQuaternion(new THREE.Quaternion()).invert());
    } else H.rotation.set(s0(this.s['bend' + side]), twist * D, 0);
  }
  // Things that sit against the face or back rather than in the fingers.
  wear(kind, obj) {
    (this.worn ??= {})[kind]?.removeFromParent(); this.worn[kind] = obj; if (!obj) return;
    if (kind === 'phoneR' || kind === 'phoneL') { const k = kind === 'phoneR' ? -1 : 1; this.J.head.add(at(obj, k * .090, -.034, .024, .52, k * -1.42, 0)); }
    if (kind === 'pack') this.J.chest.add(at(obj, 0, -.02, -.205, 0, Math.PI, 0));
    if (kind === 'chin') this.J.head.add(at(obj, .02, -.122, .150, -.75, .25, .1));
  }
  give(side, obj) { this.drop(side); if (obj) { this.hand[side].userData.grip.add(obj); this['h' + side] = obj; } }
  drop(side) { const h = this['h' + side]; if (h) h.removeFromParent(); this['h' + side] = null; }
}

export function watch() {
  const g = new G(), leather = clay('#5d3920', { roughness: .6 }), st = steel();
  g.add(mesh(new THREE.TorusGeometry(.0405, .0036, 8, 40), leather, 0, 0, 0, Math.PI / 2)); g.children[0].scale.z = 3.0;
  const face = grp(cyl(.021, .021, .010, st, 0, 0, 0, Math.PI / 2), mesh(new THREE.CircleGeometry(.0175, 28), new THREE.MeshStandardMaterial({ color: '#efe9d6', roughness: .3, emissive: '#4a4638' }), 0, 0, .0056), box(.0016, .012, .001, clay('#111'), 0, .005, .0064), box(.0016, .009, .001, clay('#111'), .0035, .0015, .0066, 0, 0, -1.3), cyl(.003, .003, .006, st, .023, 0, 0, 0, 0, Math.PI / 2));
  g.add(at(face, 0, 0, .046)); return g;
}
// The same faces in one plaster colour, eyes shut and mouths stretched, for the wall.
export function plasterHead(name, mat, look = { close: 1, jaw: .9, inner: .8, frown: .6 }) {
  const o = CAST[name], g = new G(), hg = headGeometry({ cheek: 1, ...o }, { plain: true }), p = hg.attributes.position, m = hg.morphAttributes.position, N = ['up', 'inner', 'smile', 'frown', 'jaw', 'wide', 'close', 'open', 'low'];
  for (const [k, v] of Object.entries(look)) { const a = m[N.indexOf(k)]; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + a.getX(i) * v, p.getY(i) + a.getY(i) * v, p.getZ(i) + a.getZ(i) * v); } hg.morphAttributes = {}; hg.computeVertexNormals(); g.add(mesh(hg, mat));
  if (o.scar) { const q = o.scar === 'head' ? [[.026, .070], [.029, .060], [.0335, .051], [.032, .041]] : [[.0255, .034], [.030, .0245], [.0335, .0145]], z = hg.userData.z; g.add(tube(q.map(([x, y]) => V(x, y, z(x, y) + .001)), .0022, clay('#55524c'), 16, 6)); }
  return g;
}
