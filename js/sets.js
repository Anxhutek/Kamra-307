// The nine places in the story. Walls face inward only, so a camera outside a room looks straight in.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { D, V, G, clamp, lerp, ss, rng, tex, rep, label, clay, cloth, metal, steel, glow, mesh, box, ball, cyl, plane, tube, lathe, rbox, grp, at, damaskTex, tileTex, wallTex, soilTex, woodTex, carpetTex, FONT } from './kit.js';
import * as P from './props.js';
import { plasterHead } from './people.js';

const std = o => new THREE.MeshStandardMaterial({ roughness: .92, ...o });
const brass = () => metal('#c39a4a');

function base(fog, density, hemi = ['#8fa6b0', '#2a211a', .5]) {
  const s = new THREE.Scene(); s.background = new THREE.Color(fog); s.fog = new THREE.FogExp2(fog, density);
  const h = new THREE.HemisphereLight(...hemi); s.add(h); return { scene: s, hemi: h, ticks: [], state: {} };
}
function spot(S, color, k, p, t, ang = .9, pen = .7, { shadow = true, size = 1024, near = .3, far = 14, dist = 0, decay = 1.6 } = {}) {
  const l = new THREE.SpotLight(color, k, dist, ang, pen, decay); l.position.set(...p); l.target.position.set(...t); S.scene.add(l, l.target);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -.0006; l.shadow.normalBias = .018; l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.radius = 4; } l.userData.k = k; return l;
}
function point(S, color, k, p, dist = 6, decay = 1.7) { const l = new THREE.PointLight(color, k, dist, decay); l.position.set(...p); l.userData.k = k; S.scene.add(l); return l; }

function room(S, [x0, x1], [z0, z1], h, { wall, floor, ceil = '#a9a392', skirt = '#4a3020', only = 'blrfcd', wallRep = [1.1, 1.65] }) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const wm = (len) => std({ map: rep(wall, len / wallRep[0], h / wallRep[1]) }), sk = std({ color: skirt });
  const o = {};
  const W = (n, len, x, z, ry) => { if (!only.includes(n)) return; o[n] = plane(len, h, wm(len), x, h / 2, z, 0, ry); S.scene.add(o[n]); if (skirt) { const p = plane(len, .11, sk, x + Math.sin(ry) * .012, .055, z + Math.cos(ry) * .012, 0, ry); S.scene.add(p); } };
  W('b', w, cx, z0, 0); W('f', w, cx, z1, Math.PI); W('l', d, x0, cz, Math.PI / 2); W('r', d, x1, cz, -Math.PI / 2);
  if (only.includes('d')) S.scene.add(o.floor = plane(w, d, floor, cx, 0, cz, -Math.PI / 2));
  if (only.includes('c')) S.scene.add(o.ceil = plane(w, d, std({ color: ceil }), cx, h, cz, Math.PI / 2));
  return o;
}
const finish = S => {
  { const b = new THREE.Box3(), v = V(); S.scene.updateMatrixWorld(true); S.scene.traverse(o => { if (o.isMesh && o.castShadow && !o.isInstancedMesh && b.setFromObject(o).getSize(v).length() < .13) o.castShadow = false; }); }
  if (S.mirror) { const f = S.mirror.onBeforeRender; let n = 0; S.mirror.onBeforeRender = function (...a) { if (n++ % (S.lite ? 3 : 2) === 0 || S.fresh) { S.fresh = false; f.apply(this, a); } }; } // the mirror redraws on every second picture
  S.tick = t => { S.now = t; S.ticks.forEach(f => f(t)); };
  S.set = o => { S.state = o; S.apply?.(o); };
  return S;
};
const swing = (d, k) => { d.userData.hinge.rotation.y = -k * 1.75; };
const dusk = (a, b, c) => tex(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(.55, b); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, w, h); });

// ---- Home: dining room -----------------------------------------------------
export function dining(ctx) {
  const S = base('#1a2220', .035, ['#a9bdb4', '#33261c', .75]);
  room(S, [-3, 3], [-2.2, 3], 2.9, { wall: wallTex('#7d957c'), floor: std({ map: rep(tileTex('#b7a98c', '#a08f72'), 5, 4.4), roughness: .55 }), skirt: '#5a3b28', wallRep: [3, 2.9] });
  S.scene.add(P.table(1.55, .88));
  S.chairs = { b: at(P.chair(), 0, 0, -.80), l: at(P.chair(), -1.14, 0, 0, 0, Math.PI / 2), r: at(P.chair(), 1.14, 0, 0, 0, -Math.PI / 2), f: at(P.chair(), 0, 0, .86, 0, Math.PI) };
  S.scene.add(...Object.values(S.chairs));
  // dishes
  const D3 = S.dish = { b: at(P.thali(1), 0, .768, -.24), l: at(P.thali(1), -.52, .768, .02), r: at(P.thali(1), .52, .768, .02), half: at(P.thali(.5), 0, .768, .22) }; S.scene.add(...Object.values(D3));
  const roti = grp(cyl(.10, .085, .05, clay('#8a6a3a', { bumpScale: 3 }), 0, .025, 0), ...[0, 1, 2, 3].map(i => cyl(.078, .08, .006, clay(['#dcb47c', '#cfa468'][i % 2]), 0, .052 + i * .007, 0, .03 * i, i, 0))); S.scene.add(S.roti = at(roti, .05, .768, -.02)); S.scene.add(S.glass = at(P.glass(), .26, .768, -.22));
  // wall things
  S.photo = P.frame(.96, .64, ctx.photos.two, '#5a3318', { roughness: .95 }); S.scene.add(at(S.photo, -.95, 1.72, -2.175));
  const tube1 = S.tube = mesh(new THREE.CapsuleGeometry(.018, 1.15, 4, 10), glow('#eef6ff', 1.6), .35, 2.52, -2.14, 0, 0, Math.PI / 2); tube1.castShadow = false; S.scene.add(tube1, box(1.3, .05, .05, clay('#d5d2c4'), .35, 2.56, -2.17));
  S.scene.add(at(P.clock(9, 0, .14), .42, 2.02, -2.17));
  S.door = at(P.door('', { c: '#54331e' }), 1.75, 0, -2.16); S.scene.add(S.door);
  S.out = plane(1.0, 2.1, new THREE.MeshBasicMaterial({ map: dusk('#f3e2bb', '#e9c48c', '#a98a60'), fog: false }), 1.75, 1.04, -2.185); S.scene.add(S.out);
  const hook = S.hook = grp(rbox(.36, .07, .03, .012, P.wood('#4a2c18'), 0, 0, 0), ...[-.12, 0, .12].map(x => tube([[x, .0, .01], [x, -.03, .05], [x, .0, .065]], .006, brass(), 10))); S.scene.add(at(hook, .82, 1.62, -2.17));
  S.jacket = jacketOnHook(); S.scene.add(at(S.jacket, .82, 1.58, -2.06)); S.jacket.visible = false;
  // landline on a corner stand
  S.stand = grp(rbox(.44, .36, .03, .03, P.wood('#6b4327'), 0, .72, 0, Math.PI / 2), ...[-.17, .17].flatMap(x => [-.13, .13].map(z => cyl(.015, .012, .71, P.wood('#6b4327'), x, .36, z)))); S.scene.add(at(S.stand, -2.45, 0, -1.55));
  S.phone = at(P.rotary('#cdbd98'), -2.45, .735, -1.55, 0, .5); S.scene.add(S.phone);
  // sideboard, plant and calendar give the room a life
  const sb = grp(rbox(1.2, .82, .38, .02, P.wood('#6f4629'), 0, .41, 0), ...[-.3, .3].map(x => rbox(.54, .66, .02, .015, P.wood('#5c3820'), x, .41, .195)), ...[-.06, .06].map(x => ball(.014, brass(), x, .45, .215))); S.scene.add(at(sb, 2.72, 0, .2, 0, -Math.PI / 2));
  S.scene.add(at(grp(lathe([[.05, 0], [.09, .16], [.10, .16], [.06, 0]], clay('#a4502f')), ...[...Array(9)].map((_, i) => { const a = i * .7, m = mesh(new THREE.SphereGeometry(.09, 10, 6), clay('#3f6a3a'), Math.cos(a) * .08, .26 + (i % 3) * .07, Math.sin(a) * .08); m.scale.set(.32, 1, .12); m.rotation.set(.5 * Math.sin(a), -a, .5 * Math.cos(a)); return m; })), 2.7, .82, .45));
  S.scene.add(plane(.34, .48, std({ map: tex(256, 360, (g, w, h) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8542c'; g.fillRect(12, 12, w - 24, 140); g.fillStyle = '#f1c45a'; g.beginPath(); g.arc(w / 2, 90, 38, 0, 7); g.fill(); g.fillStyle = '#5a3a20'; g.font = `34px ${FONT}`; g.textAlign = 'center'; g.fillText('दिसंबर', w / 2, 192); g.font = '15px sans-serif'; for (let i = 0; i < 31; i++) g.fillText(i + 1, 34 + (i % 7) * 31, 226 + Math.floor(i / 7) * 26); }) }), -2.1, 1.75, -2.19));
  // letter under the door, watch on the table
  S.env = at(P.envelope(), 1.72, .006, -1.72, -Math.PI / 2, 0, .35); S.scene.add(S.env); S.gap = plane(.9, .5, new THREE.MeshBasicMaterial({ color: '#ffe9b8', transparent: true, opacity: .5, map: tex(64, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }), depthWrite: false }), 1.75, .004, -1.9, -Math.PI / 2); S.scene.add(S.gap);
  S.shadow = plane(.7, .55, new THREE.MeshBasicMaterial({ color: '#050403', transparent: true, opacity: .8 }), 1.75, .008, -1.92, -Math.PI / 2); S.scene.add(S.shadow);
  S.watch = at(ctx.watch(), 0, .80, .16, 0, .4, 0); S.watch.scale.setScalar(1.25); S.cloth = rbox(.40, .28, .012, .02, cloth('#e3c97c'), 0, .776, .16, -Math.PI / 2, 0, .2); S.scene.add(S.watch, S.cloth);
  S.manShade = plane(.9, 1.7, new THREE.MeshBasicMaterial({ transparent: true, opacity: .55, depthWrite: false, map: tex(256, 480, (g, w, h) => { g.filter = 'blur(9px)'; g.fillStyle = '#000'; g.beginPath(); g.ellipse(128, 110, 46, 58, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(20, 480); g.bezierCurveTo(20, 210, 60, 190, 128, 185); g.bezierCurveTo(196, 190, 236, 210, 236, 480); g.fill(); }) }), 2.96, 1.25, -.55, 0, -Math.PI / 2); S.scene.add(S.manShade);
  S.steam = P.mist([[0, .98, .2, .22, .34], [.03, 1.06, .2, .18, .30]], '#fff', .55); S.scene.add(S.steam);
  S.wallL = spot(S, '#ffdca0', 0, [-.6, 2.3, 1.2], [2.95, 1.35, -.55], .5, .8, { shadow: false }); S.key = spot(S, '#f3f1dc', 34, [.5, 2.62, .9], [0, .8, -.3], 1.1, .8);
  S.warm = point(S, '#ffb56b', 5, [-2.0, 1.6, 1.4], 6); S.day = spot(S, '#ffd59a', 0, [1.9, 1.9, -1.7], [.2, .7, .6], .8, .9, { shadow: false }); S.lampL = point(S, '#ffb458', 0, [0, 1.35, .1], 4); S.tv = point(S, '#7fa6ff', 0, [-1.4, 1.0, 2.6], 5);
  const lampM = S.lampM = at(P.desklamp(), -.55, .768, -.12); S.scene.add(lampM);
  S.ticks.push(t => { if (S.state.mood === 'night') S.tv.intensity = 2.2 + Math.sin(t * 7) * .7 + Math.sin(t * 17) * .4; S.steam.children.forEach((s, i) => { s.position.y = .92 + ((t * .12 + i * .5) % 1) * .22; }); });
  S.apply = o => {
    const m = o.mood || 'night', q = { night: [24, 3.4, 0, 0, .5], morning: [13, 5, 30, 0, 1.25], dark: [0, .5, 0, 7, .26] }[m];
    S.key.intensity = q[0]; S.warm.intensity = q[1]; S.day.intensity = q[2]; S.lampL.intensity = q[3]; S.hemi.intensity = q[4]; S.tv.intensity = m === 'night' ? 2 : 0;
    S.tube.material = m === 'night' ? glow('#eef6ff', 1.6) : clay('#9aa09c'); S.lampM.visible = m === 'dark'; S.scene.background.set(m === 'morning' ? '#cdb58c' : '#10160f');
    swing(S.door, o.door || 0); S.out.material.map = (m === 'morning' ? S.dayT ??= yard() : S.nightT ??= dusk('#0e1720', '#16242c', '#0a0f12')); S.out.material.needsUpdate = true;
    S.photo.userData.pic.material.map = ctx.photos[o.photo || 'two']; S.photo.userData.pic.material.needsUpdate = true;
    const d = o.dish ?? 'bl'; for (const k of ['b', 'l', 'r']) D3[k].visible = d.includes(k); D3.half.visible = d.includes('h'); S.roti.visible = S.glass.visible = d.length > 1 && !d.includes('h');
    S.env.visible = S.gap.visible = !!o.env; S.shadow.visible = !!o.shade; if (o.shade) S.gap.visible = true; S.watch.visible = !!o.watch; S.cloth.visible = !!o.cloth; S.jacket.visible = !!o.jacket; S.manShade.visible = !!o.man; S.wallL.intensity = o.man ? 34 : 0; S.steam.visible = !!o.steam;
    S.phone.userData.rec.visible = !o.off; S.chairs.f.position.z = o.pushed ? 1.25 : .86; S.chairs.f.rotation.y = Math.PI + (o.pushed ? .5 : 0); S.chairs.f.visible = o.front !== false; S.dish.b.position.z = -.24;
  };
  return finish(S);
}
const yard = () => tex(256, 540, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f4e6c4'); q.addColorStop(.5, '#f0cf98'); q.addColorStop(.62, '#cfa874'); q.addColorStop(1, '#9a7a56'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.fillStyle = '#b9a07a'; g.fillRect(0, 262, w, 76); g.fillStyle = '#8d7350'; g.fillRect(60, 232, 26, 112); g.fillRect(170, 232, 26, 112); g.strokeStyle = '#4a3a2a'; g.lineWidth = 3; for (let x = 92; x < 168; x += 11) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x, 340); g.stroke(); }
  g.fillStyle = '#c6a679'; g.beginPath(); g.moveTo(96, 340); g.lineTo(160, 340); g.lineTo(230, h); g.lineTo(26, h); g.fill();
  g.fillStyle = 'rgba(96,110,66,.75)'; for (const [x, y, s] of [[30, 190, 50], [70, 160, 42], [8, 140, 46], [226, 206, 40]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
});
function jacketOnHook() {
  const m = clay('#2b4f8a', { roughness: .6 }), p = []; for (let i = 0; i <= 60; i++) { const t = i / 60; p.push([lerp(.21, .10, ss(.75, 1, t)) + .011 * Math.abs(Math.sin(t * 20)), -.72 + t * .70]); }
  const b = lathe(p, m, 40); b.scale.z = .42; const g = grp(b); for (const s of [-1, 1]) { const q = []; for (let i = 0; i <= 40; i++) { const t = i / 40; q.push([lerp(.062, .048, t) + .008 * Math.abs(Math.sin(t * 22)), -t * .60]); } const a = lathe(q.reverse(), m, 20); g.add(at(a, s * .20, -.10, 0, 0, 0, s * .10)); }
  g.add(tube([[0, -.68, .098], [0, -.35, .100], [0, -.10, .072]], .0045, steel(), 10)); g.add(plane(.5, .75, new THREE.MeshBasicMaterial({ transparent: true, opacity: .0, depthWrite: false }), 0, -.35, .12)); return g;
}

// ---- Tarun's bedroom -------------------------------------------------------
export function bedroom(ctx) {
  const S = base('#0d141a', .04, ['#6c8597', '#241c16', .42]);
  room(S, [-2.3, 2.3], [-1.9, 2.3], 2.8, { wall: wallTex('#6f7f88'), floor: std({ map: rep(tileTex('#8f8b80', '#7f7b70'), 4, 4), roughness: .5 }), skirt: '#33291f', wallRep: [3, 2.8] });
  S.bed = P.bed(1.05, 2.0); S.scene.add(at(S.bed, -1.25, 0, -.70, 0, Math.PI / 2));
  S.desk = P.table(1.15, .60, '#6d4a2d'); S.scene.add(at(S.desk, 1.05, 0, .35)); S.dchair = at(P.chair('#5a3c26'), 1.05, 0, -.30); S.scene.add(S.dchair);
  S.papers = at(P.papers(9), 1.05, .768, .38); S.album = at(P.register(12), 1.25, .77, .40, 0, -.3); S.album.scale.setScalar(.7); S.scene.add(S.papers, S.album); S.album.visible = false;
  S.dl = at(P.desklamp(), .60, .768, .28); S.dk = at(P.key(), 1.34, .776, .50, -Math.PI / 2, 0, .8); S.scene.add(S.dl, S.dk);
  // window with an orange street light outside
  const w = grp(plane(1.0, 1.15, new THREE.MeshBasicMaterial({ map: tex(256, 300, (g, W, H) => { const q = g.createRadialGradient(190, 80, 4, 170, 120, 230); q.addColorStop(0, '#ffcf87'); q.addColorStop(.18, '#c9762c'); q.addColorStop(.6, '#3a2a28'); q.addColorStop(1, '#101a24'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = '#0b1016'; g.fillRect(0, 214, W, 90); g.fillRect(20, 150, 70, 80); g.fillRect(108, 178, 44, 60); }) }), 0, 0, 0)); const fm = P.wood('#3f2a1c'); for (const [a, b, x, y] of [[1.1, .06, 0, .6], [1.1, .06, 0, -.6], [.06, 1.2, -.52, 0], [.06, 1.2, .52, 0], [.035, 1.15, 0, 0], [1.0, .03, 0, .12]]) w.add(box(a, b, .06, fm, x, y, .02)); S.scene.add(at(w, .55, 1.62, -1.88));
  for (const s of [-1, 1]) { const c = mesh(new THREE.PlaneGeometry(.36, 1.55, 30, 1), cloth('#5c3b3a', { side: THREE.DoubleSide }), .55 + s * .66, 1.55, -1.80), p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .035 * Math.sin(p.getX(i) * 62)); c.geometry.computeVertexNormals(); S.scene.add(c); }
  S.fan = at(P.fan('#8a8f8e'), -.2, 2.8, .1); S.scene.add(S.fan); S.scene.add(at(P.clock(3, 7, .13), -1.3, 2.0, -1.87));
  S.scene.add(at(grp(rbox(.95, 1.9, .5, .02, P.wood('#5b3b25'), 0, .95, 0), rbox(.44, 1.75, .02, .015, P.wood('#4d3120'), -.23, .95, .255), rbox(.44, 1.75, .02, .015, P.wood('#4d3120'), .23, .95, .255)), 2.02, 0, -1.1, 0, -Math.PI / 2));
  S.key = spot(S, '#ffcf8a', 20, [.75, 1.6, .95], [1.05, .95, -.2], 1.2, .9, { decay: 1.5 }); S.street = spot(S, '#ff9a48', 10, [.9, 2.3, -1.7], [-.9, .4, .5], .9, .9, { shadow: false }); S.moon = point(S, '#6fa3d8', 3, [-1.2, 1.9, 1.7], 5); S.ph = point(S, '#a9d0ff', 0, [0, 1, 0], 1.6, 1.4);
  S.ticks.push(t => { S.fan.userData.rotor.rotation.y = t * 4.2; });
  S.apply = o => { const m = o.mood || 'desk'; S.key.intensity = m === 'desk' ? 20 : 0; S.dl.visible = m === 'desk'; S.moon.intensity = m === 'desk' ? 2.4 : 3.2; S.hemi.intensity = m === 'desk' ? .5 : .36; S.papers.visible = o.papers !== false; S.album.visible = !!o.album; S.dk.visible = !!o.key; S.ph.intensity = 0; S.dchair.visible = true; };
  return finish(S);
}

// ---- Government office -----------------------------------------------------
export function office() {
  const S = base('#1c2018', .05, ['#c3cdb8', '#3a3022', .8]);
  room(S, [-2.4, 2.4], [-2.4, 2.2], 2.9, { wall: wallTex('#a6a27c'), floor: std({ map: rep(tileTex('#8f8468', '#7d7258'), 4, 4) }), skirt: '#6a5a34', wallRep: [3, 2.9] });
  const c = P.wood('#6a4526'); S.scene.add(rbox(2.9, .07, .62, .02, c, 0, 1.02, -.2), box(2.8, 1.0, .05, c, 0, .5, .08)); for (const x of [-.9, 0, .9]) S.scene.add(rbox(.78, .74, .02, .02, P.wood('#57371f'), x, .5, .115));
  const r = rng(14); for (const [x, z, n, y] of [[-.95, -.25, 7, 1.055], [-1.28, -.3, 5, 1.055], [1.05, -.28, 9, 1.055]]) S.scene.add(at(P.fileStack(n, r), x, y, z));
  const sh = P.wood('#5a4028'); for (const y of [.4, .9, 1.4, 1.9, 2.4]) { S.scene.add(box(4.4, .03, .38, sh, 0, y, -2.18)); for (let x = -2.05; x < 2.1; x += .37) S.scene.add(at(P.fileStack(Math.floor(r(3, 8)), r), x, y + .015, -2.18)); }
  S.file = grp(rbox(.62, .42, .02, .01, clay('#a98a55'), 0, .01, 0, -Math.PI / 2), at(P.papers(4, 9), 0, .022, 0)); S.scene.add(at(S.file, .05, 1.055, -.18));
  const t = mesh(new THREE.CapsuleGeometry(.018, 1.15, 4, 10), glow('#f2ffe8', 1.6), 0, 2.72, -.3, 0, 0, Math.PI / 2); t.castShadow = false; S.scene.add(t);
  S.key = spot(S, '#eef6dc', 17, [.3, 2.7, .2], [0, 1, -.3], 1.1, .8); point(S, '#ffcf8a', 3, [-1.8, 1.6, 1.4], 6);
  return finish(S);
}

// ---- House gate at dusk ----------------------------------------------------
export function gate() {
  const S = base('#4a4a58', .055, ['#8d93b4', '#4a3428', .8]);
  S.scene.background = dusk('#232a45', '#6d5566', '#c98a62');
  S.scene.add(plane(30, 30, std({ map: rep(soilTex(), 14, 14), color: '#9a8f86' }), 0, 0, 0, -Math.PI / 2));
  const wm = std({ map: rep(wallTex('#c2a878'), 2, 1) }), h = grp(box(7, 5.2, .3, wm, 0, 2.6, 0)); h.children[0].castShadow = false; S.scene.add(at(h, 0, 0, -3.4));
  const dr = grp(plane(.98, 2.12, new THREE.MeshBasicMaterial({ map: dusk('#ffdf9e', '#f0b45e', '#b87a34') }), 0, 1.06, .02), box(.10, 2.2, .14, P.wood('#4a2c18'), -.54, 1.1, .03), box(.10, 2.2, .14, P.wood('#4a2c18'), .54, 1.1, .03), box(1.18, .10, .14, P.wood('#4a2c18'), 0, 2.2, .03), rbox(1.7, .16, .6, .02, clay('#9a8f80'), 0, .06, .28)); S.scene.add(at(dr, -.55, 0, -3.24));
  for (const x of [1.5, -2.4]) S.scene.add(at(grp(plane(.9, 1.0, new THREE.MeshBasicMaterial({ color: '#3a3238' })), ...[-.3, 0, .3].map(k => box(.03, 1.0, .03, clay('#2a2522'), k, 0, .03)), box(1.04, .08, .08, clay('#8a6b46'), 0, .54, .02), box(1.04, .08, .08, clay('#8a6b46'), 0, -.54, .02)), x, 1.6, -3.24));
  const pm = std({ map: rep(wallTex('#b7976a'), .5, 1) }); for (const s of [-1, 1]) { S.scene.add(box(.42, 1.75, .42, pm, s * 1.25, .875, 0), box(.52, .09, .52, clay('#8a7458'), s * 1.25, 1.79, 0), box(4, 1.25, .22, pm, s * 3.45, .62, 0)); }
  const ir = clay('#17181a', { roughness: .4 }), leaf = s => { const g = new G(); for (let i = 0; i < 6; i++) g.add(cyl(.012, .012, 1.35, ir, s * (.06 + i * .17), .78, 0)); g.add(box(1.0, .035, .025, ir, s * .5, .20, 0), box(1.0, .035, .025, ir, s * .5, 1.32, 0)); return g; };
  S.scene.add(at(leaf(1), -1.02, 0, 0, 0, -1.15), at(leaf(-1), 1.02, 0, 0, 0, 1.25));
  S.scene.add(cyl(.05, .07, 4.2, clay('#3a3a3c'), 2.5, 2.1, 1.0), tube([[2.5, 4.1, 1], [2.3, 4.35, 1], [1.9, 4.3, 1]], .035, clay('#3a3a3c')), ball(.10, glow('#ffc070', 1.8), 1.86, 4.22, 1));
  S.scene.add(plane(60, 8, new THREE.MeshBasicMaterial({ color: '#2c2a36' }), 0, 4, -9));
  S.key = spot(S, '#ffb264', 46, [1.86, 4.1, 1.2], [0, .8, .1], 1.0, .8); S.door = point(S, '#ffbe62', 10, [-.55, 1.5, -2.6], 5); spot(S, '#7f90d8', 14, [-4, 4, 3], [0, 1, 0], .8, .9, { shadow: false });
  return finish(S);
}

// ---- Hill road -------------------------------------------------------------
export function road() {
  const S = base('#8a9aa0', .075, ['#c9d6da', '#5a5a50', 1.25]);
  S.scene.add(plane(60, 80, std({ map: rep(soilTex(), 20, 26), color: '#b5bcae' }), 0, -.01, -20, -Math.PI / 2));
  S.scene.add(plane(3.1, 80, std({ map: tex(128, 512, (g, w, h) => { const r = rng(4); g.fillStyle = '#52565a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.14)'; g.fillRect(r(w), r(h), 2, 2); } g.fillStyle = '#c9c3a4'; for (let y = 20; y < h; y += 128) g.fillRect(61, y, 6, 58); }, { ry: 12 }) }), 0, .002, -20, -Math.PI / 2));
  const r = rng(33), t = []; for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; t.push([s * r(2.7, 9), 3 - i * .72 + r(-.6, .6), r(.8, 1.4)]); } S.scene.add(P.forest(t));
  const m = P.mist([[-2, 1.2, -4, 7, 3.2], [2.5, 1.5, -7, 9, 4], [0, 1.4, -11, 12, 5], [-3, 1.0, 0, 6, 2.4], [1, 2.2, -16, 16, 7]], '#c3d0d3', .75); S.scene.add(m); S.ticks.push(m.userData.tick);
  S.key = spot(S, '#e9f0ee', 60, [3, 8, 3], [0, 0, -3], .8, .9, { far: 26 });
  return finish(S);
}

// ---- The hotel from outside, alive or in ruins ----------------------------
export function hotel(ctx, ruin = false) {
  const S = base(ruin ? '#8d9a9c' : '#15222b', ruin ? .042 : .036, ruin ? ['#c4d0d0', '#5c5a4c', 1.15] : ['#53718a', '#1a1a16', .55]);
  const F = 2.9, r = rng(ruin ? 77 : 5), wall = std({ map: rep(wallTex(ruin ? '#a19c8a' : '#cfc3a2', 'rgba(50,50,30,.10)'), .22, .22), side: THREE.FrontSide });
  S.scene.add(plane(90, 90, std({ map: rep(soilTex(), 26, 26), color: ruin ? '#a5ab98' : '#8c989a' }), 0, 0, 0, -Math.PI / 2));
  // window list: third floor has the odd one out at x = 4.8
  const wins = []; for (const [f, xs] of [[0, [-6.4, -4.4, -2.4, 2.6, 4.6, 6.6]], [1, [-6.4, -4.4, -2.4, 0, 2.4, 4.4, 6.4]], [2, [-6.4, -4.4, -2.4, 1.6, 3.2, 4.8, 6.4]]]) xs.forEach(x => wins.push({ x, y: f * F + .85, f, odd: f === 2 && x === 4.8 }));
  const sh = new THREE.Shape(); sh.moveTo(-8, 0); sh.lineTo(8, 0); sh.lineTo(8, 9); if (ruin) { sh.lineTo(6.9, 8.2); sh.lineTo(5.9, 8.7); sh.lineTo(3.9, 8.55); sh.lineTo(2.4, 9.0); sh.lineTo(-3.4, 9); sh.lineTo(-5.2, 8.6); } sh.lineTo(-8, 9);
  const w = 1.0, h = 1.45; wins.forEach(q => { const p = new THREE.Path(); p.moveTo(q.x - w / 2, q.y); p.lineTo(q.x - w / 2, q.y + h); p.lineTo(q.x + w / 2, q.y + h); p.lineTo(q.x + w / 2, q.y); sh.holes.push(p); });
  const dp = new THREE.Path(); dp.moveTo(-.75, 0); dp.lineTo(-.75, 2.35); dp.lineTo(.75, 2.35); dp.lineTo(.75, 0); sh.holes.push(dp);
  const front = mesh(new THREE.ExtrudeGeometry(sh, { depth: .22, bevelEnabled: false }), wall, 0, 0, -9.22); S.scene.add(front);
  S.scene.add(box(.2, 9, 6, wall, -8, 4.5, -12.2), box(.2, 9, 6, wall, 8, 4.5, -12.2));
  const dark = new THREE.MeshBasicMaterial({ color: ruin ? '#23282a' : '#0b1319' }), lit = S.lit = new THREE.MeshBasicMaterial({ map: tex(64, 96, (g, W, H) => { const q = g.createRadialGradient(32, 40, 4, 32, 48, 62); q.addColorStop(0, '#ffe39a'); q.addColorStop(.6, '#f0ac3e'); q.addColorStop(1, '#9a5a18'); g.fillStyle = q; g.fillRect(0, 0, W, H); }) });
  const trim = clay(ruin ? '#6d6a5c' : '#3f5a48', { roughness: .8 }), fr = clay(ruin ? '#75705f' : '#d9d0b4');
  const bar = ruin ? fr : clay('#2c2a22', { roughness: .8 });
  S.wins = wins.map((q, i) => {
    const b = plane(q.odd ? 2.9 : w + .1, q.odd ? 4.2 : h + .1, dark, q.x, q.y + h / 2 + (q.odd ? .5 : 0), q.odd ? -10.9 : -9.5); S.scene.add(b); q.back = b;
    if (!ruin || r() > .45) { S.scene.add(box(.045, h, .05, bar, q.x, q.y + h / 2, -9.10), box(w, .045, .05, bar, q.x, q.y + h * .66, -9.10)); }
    S.scene.add(box(w + .24, .09, .20, trim, q.x, q.y - .05, -8.95), box(w + .24, .11, .14, trim, q.x, q.y + h + .06, -8.97));
    for (const s of [-1, 1]) if (!ruin || r() > .6) { const sh2 = rbox(.42, h, .04, .01, trim, q.x + s * .74, q.y + h / 2, -8.96, 0, 0, ruin ? r(-.18, .18) : 0); S.scene.add(sh2); }
    return q;
  });
  for (const y of [F - .02, 2 * F - .02]) S.scene.add(box(16.3, .16, .26, trim, 0, y, -8.93)); S.scene.add(box(16.4, .5, .12, clay('#6b655a'), 0, .25, -8.95));
  // people standing behind the glass, for the last part
  const figM = new THREE.MeshBasicMaterial({ transparent: true, map: tex(128, 200, (g) => { g.fillStyle = '#120a06'; g.beginPath(); g.ellipse(64, 58, 22, 28, 0, 0, 7); g.fill(); g.fillRect(54, 78, 20, 20); g.beginPath(); g.moveTo(14, 200); g.bezierCurveTo(16, 110, 30, 98, 64, 94); g.bezierCurveTo(98, 98, 112, 110, 114, 200); g.fill(); }) });
  S.figs = new G(); wins.forEach((q, i) => S.figs.add(plane(.92, 1.42, figM, q.x + ((i * 7) % 5 - 2) * .04, q.y + .70, -9.36))); S.scene.add(S.figs);
  // tin roof
  const tin = std({ map: tex(256, 64, (g, W, H) => { for (let i = 0; i < 16; i++) { const q = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); const [a, b, c] = ruin ? ['#4e4a3c', '#7a6a50', '#3f3c33'] : ['#23412f', '#3f6b4c', '#1d3527']; q.addColorStop(0, a); q.addColorStop(.5, b); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(i * 16, 0, 16, H); } }, { rx: 3 }), side: THREE.DoubleSide, roughness: .55 });
  const roof = (() => { const v = [-8.7, 9, -8.4, 8.7, 9, -8.4, 5.2, 11.6, -12, -5.2, 11.6, -12, -8.7, 9, -15.6, 8.7, 9, -15.6], uv = [0, 0, 1, 0, .8, 1, .2, 1, 0, 0, 1, 0], ix = [0, 1, 2, 0, 2, 3, 5, 4, 3, 5, 3, 2, 4, 0, 3, 1, 5, 2]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const n = g.toNonIndexed(); n.computeVertexNormals(); return mesh(n, tin); })();
  if (!ruin) S.scene.add(roof, box(17.5, .16, .12, trim, 0, 9.0, -8.42), box(.9, 1.7, .9, wall, -3.2, 11.0, -11.6));
  else { // rafters and a fallen sheet
    for (let x = -7.6; x < 7.8; x += 1.15) if (r() > .22) S.scene.add(box(.11, .13, r(2.6, 4.6), P.wood('#3f3022'), x, 9.7 + r(-.5, .7), -10.6, r(.45, .85), r(-.12, .12), 0));
    const q = roof.clone(); q.scale.set(.42, .7, .8); q.position.set(-4.3, 2.3, -2.2); q.rotation.set(.12, 0, -.13); S.scene.add(q, at(box(4.4, .04, 2.4, tin), 3.4, .7, -7.9, .75, .25, .2));
    const gm = new THREE.ConeGeometry(.022, 1, 4); gm.translate(0, .5, 0); const im = new THREE.InstancedMesh(gm, clay('#7a7a4e'), 1500), M = new THREE.Matrix4(); for (let i = 0; i < 1500; i++) im.setMatrixAt(i, M.compose(V(r(-9, 9), 0, r(-8.8, 5) * (r() > .4 ? 1 : .2)), new THREE.Quaternion().setFromEuler(new THREE.Euler(r(-.3, .3), r(6), r(-.3, .3))), V(1, r(.2, .85), 1))); S.scene.add(im);
    for (let i = 0; i < 26; i++) S.scene.add(box(r(.12, .4), r(.1, .3), r(.12, .4), clay('#8d8878'), r(-7, 7), .08, r(-8.7, -6.2), r(3), r(3), r(3)));
  }
  // porch and signboard
  S.scene.add(box(2.9, .16, 1.9, trim, 0, 2.62, -8.1), ...[-1.25, 1.25].map(x => cyl(.09, .11, 2.55, fr, x, 1.28, -7.3)), box(3.2, .14, 2.2, clay('#7d776a'), 0, .05, -8.1), box(2.6, .14, .5, clay('#8a8476'), 0, .0, -6.9));
  S.scene.add(S.entry = plane(1.5, 2.35, new THREE.MeshBasicMaterial(ruin ? { color: '#15191a' } : { map: lit.map }), 0, 1.17, -9.35));
  const sg = S.sign = new G(); sg.add(rbox(3.9, .92, .10, .04, clay(ruin ? '#6b4632' : '#2a1512', { roughness: .6 }), 0, 0, 0));
  const nt = label(ruin ? 'धुंधगिरि  1994' : 'होटल धुंधगिरि', { w: 1024, h: 230, size: ruin ? 112 : 146, fg: '#fff' }); S.neon = plane(3.7, .83, new THREE.MeshBasicMaterial({ map: nt, transparent: true, color: ruin ? '#3a2f26' : '#ff6a3d', fog: !ruin ? false : true }), 0, 0, .062); sg.add(S.neon);
  if (ruin) { sg.add(cyl(.012, .012, 1.0, clay('#5a4030'), -1.7, .9, 0)); at(sg, 0, 3.2, -7.1, 0, 0, -.22); } else at(sg, 0, 3.24, -7.16);
  S.scene.add(sg);
  // trees, car-park lines, lamp post
  const t = []; for (let i = 0; i < 40; i++) { const x = r(-19, 19); t.push([x, Math.abs(x) > 10 ? r(-17, 3) : r(-26, -18), r(1.2, 2.2)]); } S.scene.add(P.forest(t, 9));
  for (let i = -3; i <= 3; i++) S.scene.add(plane(.09, 2.6, std({ color: ruin ? '#a9a894' : '#8e9490' }), i * 1.9 + 1, .006, -3.6, -Math.PI / 2));
  const m = S.mist = P.mist([[-5, 1.4, -4, 11, 4.2], [5, 1.2, -5.5, 12, 3.6], [0, .9, -1, 10, 2.6], [8, 3.2, -8, 11, 6], [-9, 3.2, -9, 12, 6]], ruin ? '#c9d2d2' : '#6f8fa3', ruin ? .7 : .62); S.scene.add(m); S.ticks.push(m.userData.tick);
  S.key = spot(S, ruin ? '#f1eee0' : '#8fb4d8', ruin ? 420 : 260, [9, 14, 9], [1, 3, -7], .62, .8, { far: 42, size: 2048, near: 3 });
  S.oddL = point(S, '#ffbd4d', 0, [4.8, 8.6, -10.3], 5); S.oddF = spot(S, '#ffc868', 0, [4.8, 9.0, -6.5], [4.8, 7.0, -10], .5, .8, { shadow: false }); S.porch = point(S, '#ffa24a', ruin ? 0 : 16, [0, 2.2, -7.4], 8);
  S.gfx = spot(S, '#9cc0dd', 0, [1.5, 3.2, 6], [0, 1.4, 1], .7, .9, { shadow: false });
  S.ticks.push(t2 => { if (!ruin) { const f = Math.sin(t2 * 23) * Math.sin(t2 * 7.1) > .72 || (t2 % 9 > 8.6) ? .25 : 1; S.neon.material.color.set('#ff6a3d').multiplyScalar(f * 1.0); } else sg.rotation.z = -.22 + Math.sin(t2 * .9) * .03; });
  S.apply = o => {
    const L = o.lit || 'odd'; S.figs.visible = !!o.figs; S.wins.forEach((q, i) => { const on = !ruin && (L === 'all' || (L === 'few' ? (i * 7 % 5 < 2) : L === 'odd' ? q.odd : false)); q.back.material = on ? lit : dark; });
    S.oddL.intensity = ruin || L === 'none' ? 0 : 3.4; S.oddF.intensity = o.showJacket ? 26 : 0; S.gfx.intensity = o.front ? 24 : 0;
    const op = o.clear ? .12 : ruin ? .7 : .62; S.mist.children[0].material.opacity = op; S.scene.fog.density = o.clear ? .018 : ruin ? .042 : o.bright ? .026 : .036; if (!ruin) { S.key.intensity = o.bright ? 520 : 260; S.hemi.intensity = o.bright ? 1.0 : .55; }
  };
  return finish(S);
}

// ---- Lobby -----------------------------------------------------------------
export function lobby(ctx) {
  const S = base('#0c1310', .045, ['#8aa594', '#2c1d14', .46]);
  room(S, [-3.4, 3.4], [-2.6, 3.4], 3.1, { wall: damaskTex(), floor: P.carpet(5, 4.4), skirt: '#33200f', ceil: '#6d6552' });
  const w = P.wood('#5d3820'), w2 = P.wood('#472a17');
  // half-height panelling on the back wall
  for (let x = -3; x <= 3.01; x += .75) S.scene.add(rbox(.62, .74, .03, .02, w2, x, .52, -2.57)); S.scene.add(box(6.8, .06, .05, w, 0, .96, -2.565));
  S.scene.add(rbox(2.7, .62, .06, .03, w, 0, 1.06, -1.0, Math.PI / 2), box(2.5, 1.02, .46, w2, 0, .51, -1.02)); for (const x of [-.82, 0, .82]) S.scene.add(rbox(.70, .72, .03, .02, w, x, .52, -.775)); S.scene.add(box(2.56, .07, .5, w, 0, .035, -1.0));
  S.stool = grp(cyl(.18, .18, .05, clay('#5a1d1a'), 0, .72, 0), ...[0, 1, 2, 3].map(i => cyl(.016, .02, .72, w, Math.cos(i * 1.57 + .8) * .14, .36, Math.sin(i * 1.57 + .8) * .14)), rbox(.40, .55, .04, .04, clay('#5a1d1a'), 0, 1.06, -.20)); S.scene.add(at(S.stool, 0, 0, -1.72));
  S.lamp = at(P.lamp(), -.92, 1.09, -1.02); S.scene.add(S.lamp); S.reg = at(P.register(20), .16, 1.092, -.90); S.scene.add(S.reg);
  S.scene.add(at(grp(rbox(.30, .10, .02, .008, brass(), 0, .06, 0, -.25), plane(.27, .08, new THREE.MeshStandardMaterial({ map: label('भंडारी', { w: 256, h: 76, size: 58, fg: '#241405' }), transparent: true }), 0, .062, .0125, -.25), box(.30, .02, .07, w, 0, .01, 0)), .80, 1.09, -.82, 0, -.12));
  S.bell = at(grp(cyl(.045, .05, .012, w, 0, .006, 0), mesh(new THREE.SphereGeometry(.036, 24, 12, 0, 7, 0, Math.PI / 2), brass(), 0, .014, 0), ball(.006, brass(), 0, .054, 0)), 1.12, 1.09, -.86); S.scene.add(S.bell);
  // key rack
  const rack = grp(rbox(1.15, .80, .05, .02, w, 0, 0, 0)); const r = rng(3); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = -.46 + i * .184, y = .27 - j * .25; rack.add(ball(.009, brass(), x, y, .035)); if (r() > .22) { const k = P.key(0); k.scale.setScalar(.95); rack.add(at(k, x, y - .055, .042, Math.PI, 0, r(-.1, .1))); } } S.scene.add(at(rack, 1.12, 1.83, -2.55));
  S.photo = P.frame(.84, .58, ctx.photos.p1987, '#1d130b', { roughness: .95 }); S.scene.add(at(S.photo, -.78, 1.92, -2.56)); S.scene.add(at(P.clock(2, 50, .16), .20, 2.35, -2.56)); S.clock = S.scene.children.at(-1);
  // big mirror on the left wall
  const mw = 1.5, mh = 1.75; S.mirror = new Reflector(new THREE.PlaneGeometry(mw, mh), { textureWidth: 440, textureHeight: 512, color: 0x9fb0a8 }); at(S.mirror, -3.36, 1.68, -.75, 0, Math.PI / 2); S.scene.add(S.mirror);
  { const g = grp(rbox(mw + .22, .13, .07, .03, brass(), 0, mh / 2 + .05, 0), rbox(mw + .22, .13, .07, .03, brass(), 0, -mh / 2 - .05, 0), rbox(.13, mh + .1, .07, .03, brass(), mw / 2 + .05, 0, 0), rbox(.13, mh + .1, .07, .03, brass(), -mw / 2 - .05, 0, 0)); S.scene.add(at(g, -3.37, 1.68, -.75, 0, Math.PI / 2)); }
  // staircase and a plant on the right
  for (let i = 0; i < 8; i++) S.scene.add(box(1.1, .18, .30, w2, 2.8, .09 + i * .18, .4 - i * .30), box(.8, .012, .30, P.carpet(1, .4), 2.8, .187 + i * .18, .4 - i * .30)); S.scene.add(tube([[2.22, .95, .5], [2.22, 1.6, -.6], [2.22, 2.35, -1.8]], .03, w)); for (let i = 0; i < 7; i++) S.scene.add(cyl(.014, .014, .85, w, 2.22, .60 + i * .19, .35 - i * .31));
  S.scene.add(at(grp(lathe([[.10, 0], [.17, .30], [.19, .30], [.12, 0]], clay('#7a3f28')), ...[...Array(13)].map((_, i) => { const a = i * 2.4, m = mesh(new THREE.SphereGeometry(.28, 10, 6), clay('#29492f'), Math.cos(a) * .16, .62 + (i % 4) * .10, Math.sin(a) * .16); m.scale.set(.16, 1, .05); m.rotation.set(.62 * Math.sin(a), -a, -.62 * Math.cos(a)); return m; })), -2.85, 0, .9));
  S.dust = P.mist([[-.5, 1.3, .4, 4, 2], [1.4, 1.2, 0, 4, 2]], '#d8d3bd', .5); S.scene.add(S.dust);
  S.key = spot(S, '#bfe8a8', 9, [-.9, 1.75, -.55], [.1, 1.25, -1.6], 1.15, .9, { decay: 1.3 }); S.lampL = point(S, '#d6f2a0', 3.2, [-.86, 1.30, -.80], 3.4); S.top = spot(S, '#ffbd72', 24, [.6, 3.0, 1.0], [.1, 1.0, -1.0], .85, .85); S.side = point(S, '#ff9c4c', 4.5, [2.6, 2.3, 1.2], 6); S.cool = point(S, '#6fa0c8', 2.4, [-2.4, 2.0, 2.4], 6); S.morn = spot(S, '#dce6e4', 0, [1.5, 2.8, 3.2], [0, 1, -1.2], .8, .9, { shadow: false });
  S.ticks.push(t => { const f = S.state.flick ? (Math.sin(t * 31) * Math.sin(t * 9) > .2 ? 1 : .25) : 1; if (S.state.mood !== 'morning') { S.key.intensity = 9 * f * (S.off ? 0 : 1); S.lampL.intensity = 3.2 * f * (S.off ? 0 : 1); } });
  S.apply = o => {
    const m = o.mood || 'open', q = { open: [15, 4.2, 2.4, .36], dark: [2.2, .7, 1.8, .2], morning: [0, 0, 1, .85] }[m]; S.off = m === 'morning'; S.top.intensity = q[0]; S.side.intensity = q[1]; S.cool.intensity = q[2]; S.hemi.intensity = q[3]; S.morn.intensity = m === 'morning' ? 40 : 0;
    S.lamp.userData.bulb.visible = !S.off; S.lamp.userData.shade.material.emissiveIntensity = S.off ? 0 : .75; if (S.off) S.key.intensity = S.lampL.intensity = 0; S.dust.visible = m === 'morning';
    S.reg.userData.show(o.rows || 20); S.reg.visible = o.reg !== false; S.stool.visible = true; S.clock.userData.time(...(o.time || [11, 2]));
  };
  return finish(S);
}

// ---- Third-floor corridor --------------------------------------------------
export function corridor() {
  const S = base('#0b1110', .06, ['#8ea38f', '#2a1812', .42]);
  const R = room(S, [-7.5, 7.5], [-1, 1.15], 2.75, { wall: damaskTex(), floor: P.carpet(11, 1.6), skirt: '#33200f', ceil: '#6a6250' });
  S.wallM = R.b; const doors = [[305, -5.2], [306, -2.6], [308, 2.6], [309, 5.2]]; doors.forEach(([n, x]) => S.scene.add(at(P.door(n, { c: '#7d4a2c' }), x, 0, -.985)));
  for (const x of [-3.9, -1.32, 1.32, 3.9]) { const l = grp(rbox(.09, .18, .03, .015, brass(), 0, 0, 0), tube([[0, -.03, .01], [0, -.06, .09], [0, .02, .11]], .009, brass(), 12), mesh(new THREE.CylinderGeometry(.045, .072, .13, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#e8c98a', emissive: '#ffb54d', emissiveIntensity: 1.0, side: THREE.DoubleSide }), 0, .075, .11)); l.children.at(-1).castShadow = false; S.scene.add(at(l, x, 1.82, -.975)); }
  // the door that is not there
  S.d307 = P.door(307, { c: '#6a2f22', frameC: '#2c1610' }); S.scene.add(at(S.d307, 0, 0, -.985)); S.key307 = at(P.key(1), 0, 0, 0); S.key307.rotation.set(Math.PI / 2, 0, 0); S.key307.position.copy(S.d307.userData.lock).add(V(0, 0, .030)); S.d307.userData.leaf.add(S.key307);
  S.glowIn = plane(.92, 2.06, new THREE.MeshBasicMaterial({ map: dusk('#ffe9b0', '#ffc35a', '#e08a2c') }), 0, 1.03, -.992); S.scene.add(S.glowIn);
  const lm = S.lineM = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true }); S.lines = [plane(.022, 2.10, lm, -.47, 1.05, -.992), plane(.96, .022, lm, 0, 2.09, -.991), plane(.022, 2.10, lm, .47, 1.05, -.992)]; S.scene.add(...S.lines);
  S.shoe = at(P.shoe(), .12, 0, -.35, 0, 1.1); S.scene.add(S.shoe); S.dustBits = P.mist([[-.4, .4, -.7, 1.2, .8], [.4, .5, -.7, 1.2, .8]], '#d9cba6', .0); S.scene.add(S.dustBits);
  S.key = spot(S, '#ffc277', 26, [1.2, 2.68, .95], [0, .9, -.6], 1.15, .85); S.l1 = point(S, '#ffb04d', 3.4, [-1.32, 1.95, -.72], 4.2); S.l2 = point(S, '#ffb04d', 3.4, [1.32, 1.95, -.72], 4.2); S.l3 = point(S, '#ffb04d', 2.4, [-3.9, 1.95, -.6], 4); S.l4 = point(S, '#ffb04d', 2.4, [3.9, 1.95, -.6], 4); S.spill = point(S, '#ffc25c', 0, [0, 1.1, -.6], 3.2);
  S.ticks.push(t => { const f = .9 + .1 * Math.sin(t * 13) * Math.sin(t * 5.3); S.l1.intensity = 3.4 * f; S.l2.intensity = 3.4 * (S.state.flick && Math.sin(t * 29) * Math.sin(t * 8) > .1 ? .3 : 1); });
  S.form = (k, open = 0) => { // 0 = plain wall, .6 = glowing lines, 1 = a real door
    const L = clamp(k / .6); S.lines.forEach((m, i) => { const q = clamp(L * 3 - i); m.visible = k > 0 && k < .98 && q > 0; if (i === 1) { m.scale.x = q; m.position.x = -.48 + .48 * q; } else { m.scale.y = q; m.position.y = i ? 2.10 - 1.05 * q : 1.05 * q; } });
    S.d307.visible = k > .6; S.d307.position.z = lerp(-1.10, -.985, ss(.6, 1, k)); S.glowIn.visible = k > .97; swing(S.d307, open); S.spill.intensity = k > .02 && k < 1 ? 3 * L : open * 9; S.dustBits.children[0].material.opacity = k > 0 && k < 1 ? .6 : 0; S.key307.visible = !!S.state.key;
  };
  S.apply = o => { S.shoe.visible = !!o.shoe; S.form(o.form || 0, o.open || 0); S.l3.intensity = S.l4.intensity = 2.4; S.key.intensity = o.dim ? 10 : 26; };
  return finish(S);
}

// ---- Room 307 --------------------------------------------------------------
export function room307(ctx) {
  const S = base('#0a100e', .04, ['#8ba193', '#2b1c14', .44]);
  const X = [-2.4, 2.4], Zr = [-2, 2.3], H = 2.75;
  const R = room(S, X, Zr, H, { wall: damaskTex(), floor: std({ map: rep(woodTex('#6a4a30', '#2c1a10'), 3, 1.6), roughness: .7 }), skirt: '#3a2415', ceil: '#7d7663', only: 'lrfcd' });
  // back wall: left part (window), right part = the living wall
  const wm = (w, h, ox) => { const t = rep(damaskTex(), w / 1.1, h / 1.65); t.offset.x = ox; return std({ map: t }); };
  const wx0 = -1.15, wx1 = -.25, wy0 = .95, wy1 = 2.05;
  S.scene.add(plane(1.25, H, wm(1.25, H, 0), -1.775, H / 2, -2), plane(.9, wy0, wm(.9, wy0, .136), -.7, wy0 / 2, -2), plane(.9, H - wy1, wm(.9, H - wy1, .136), -.7, (H + wy1) / 2, -2), plane(.90, H, wm(.90, H, .95), .20, H / 2, -2));
  // bulging paper
  const pw = 1.75, PG = new THREE.PlaneGeometry(pw, H, 44, 60); S.paper = plane(1, 1, wm(pw, H, .77)); S.paper.geometry = PG; S.paper.position.set(1.525, H / 2, -2); S.paper.material = wm(pw, H, .77); S.paper.receiveShadow = true; S.scene.add(S.paper); const p0 = PG.attributes.position.array.slice();
  S.curl = mesh(new THREE.CylinderGeometry(.075, .09, pw, 24, 1, true, 0, 5.1), std({ color: '#b8ab86', side: THREE.DoubleSide }), 1.525, 1, -1.90, 0, 0, Math.PI / 2); S.scene.add(S.curl);
  const plaster = S.plaster = new THREE.MeshStandardMaterial({ color: '#a19c8e', roughness: .95, map: rep(wallTex('#b5b0a2'), 1, 1.4) }); S.scene.add(S.back = plane(pw, H, plaster, 1.525, H / 2, -2.03));
  // faces in the plaster, oldest at the bottom
  const pm = clay('#aaa597', { roughness: .92 }); S.faces = new G(); { const r = rng(19), names = ['staff1', 'guest1', 'guest2', 'staff2', 'guest3', 'guest1']; const src = names.map(n => { const g = plasterHead(n, pm); return g; }); const spots = [[.95, 2.38], [1.42, 2.44], [1.9, 2.36], [2.2, 2.05], [.98, 1.98], [1.36, 2.06], [1.75, 1.96], [1.02, 1.56], [1.44, 1.64], [1.86, 1.55], [2.2, 1.62], [.92, 1.16], [1.34, 1.23], [1.74, 1.12], [2.14, 1.18], [1.0, .74], [2.05, .72], [1.72, .74]]; spots.forEach(([x, y], i) => { const h = src[i % 6].clone(); h.position.set(x, y, -2.055 + r(-.01, .015)); h.rotation.set(r(-.25, .15), r(-.35, .35), r(-.3, .3)); h.scale.setScalar(r(1.22, 1.44)); S.faces.add(h); }); const b = S.bhFace = plasterHead('bhandari', pm); b.position.set(1.38, .60, -2.035); b.rotation.set(-.06, .02, .03); b.scale.setScalar(1.35); S.faces.add(b); } S.scene.add(S.faces);
  S.parents = new G(); [['father', 1.22], ['mother', 1.72]].forEach(([n, x], i) => { const h = plasterHead(n, pm); h.position.set(x, i ? 1.42 : 1.54, -2.035); h.rotation.set(0, i ? -.14 : .14, i ? .06 : -.05); h.scale.setScalar(1.42); S.parents.add(h); }); S.scene.add(S.parents);
  S.writing = plane(.72, .72, new THREE.MeshStandardMaterial({ map: P.scratchTex(['जिसे सब भूल जाएँ,', 'उसे सिर्फ़ एक आदमी', 'याद रखता है।', 'वही अगला', 'मेहमान होता है।'], { w: 760, h: 760, size: 94, dark: '#1a1712', light: '#ddd8ca' }), transparent: true, roughness: 1 }), 1.42, .74, -2.022); S.scene.add(S.writing);
  // the next face, still forming under the plaster
  S.hollow = plasterHead('varun', pm); S.hollow.scale.setScalar(1.5); S.hollow.position.set(1.42, 1.52, -2.2); S.scene.add(S.hollow);
  S.ripple = new G(); for (let i = 0; i < 3; i++) S.ripple.add(mesh(new THREE.TorusGeometry(.050 + i * .026, .0115 - i * .0028, 10, 36), pm, 0, 0, -.003 * i)); S.scene.add(S.ripple);
  // window: frame, night fog, outer face
  const fm = P.wood('#4a2d1a'), cx = -.7, cy = 1.5; for (const [a, b, x, y] of [[1.02, .07, 0, .57], [1.08, .07, 0, -.57], [.07, 1.16, -.47, 0], [.07, 1.16, .47, 0], [.035, 1.1, 0, 0], [.9, .035, 0, .12]]) S.scene.add(box(a, b, .09, fm, cx + x, cy + y, -2.0)); S.scene.add(box(1.1, .04, .16, fm, cx, cy - .6, -1.95));
  S.night = plane(60, 34, new THREE.MeshBasicMaterial({ map: dusk('#182a36', '#2a4350', '#101a20'), fog: false }), cx, 0, -24); S.scene.add(S.night); S.pane = plane(.9, 1.1, new THREE.MeshPhysicalMaterial({ color: '#b8d0d8', transparent: true, opacity: .10, roughness: .05, side: THREE.DoubleSide, depthWrite: false }), cx, cy, -2.01); S.scene.add(S.pane);
  S.breath = plane(.34, .30, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide, map: tex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(230,240,245,.75)'); q.addColorStop(1, 'rgba(230,240,245,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }) }), cx, 1.52, -2.016); S.scene.add(S.breath);
  { const o = new THREE.Shape(); o.moveTo(-3, -1); o.lineTo(3.4, -1); o.lineTo(3.4, 4); o.lineTo(-3, 4); const p = new THREE.Path(); p.moveTo(wx0, wy0); p.lineTo(wx0, wy1); p.lineTo(wx1, wy1); p.lineTo(wx1, wy0); o.holes.push(p); S.outer = mesh(new THREE.ShapeGeometry(o), std({ map: rep(wallTex('#8d8772'), .3, .3), side: THREE.BackSide }), 0, 0, -2.07); S.outer.castShadow = false; S.scene.add(S.outer); }
  { const o = new THREE.Shape(); o.moveTo(-3, 0); o.lineTo(3, 0); o.lineTo(3, 3.4); o.lineTo(-3, 3.4); const p = new THREE.Path(); p.moveTo(-.5, 0); p.lineTo(-.5, 2.1); p.lineTo(.5, 2.1); p.lineTo(.5, 0); o.holes.push(p); S.outR = mesh(new THREE.ShapeGeometry(o), std({ map: rep(damaskTex(), .9, .6), color: '#4a4a40' }), 2.44, 0, .3, 0, Math.PI / 2); S.outR.castShadow = false; S.scene.add(S.outR); }
  // the car park far below, with a tiny Tarun
  S.below = new G(); S.below.add(plane(26, 20, new THREE.MeshBasicMaterial({ fog: false, map: tex(512, 512, (g, w, h) => { const q = g.createRadialGradient(256, 256, 20, 256, 256, 330); q.addColorStop(0, '#5d7884'); q.addColorStop(.5, '#2c4350'); q.addColorStop(1, '#0f1a21'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(210,220,215,.35)'; for (let i = 0; i < 7; i++) g.fillRect(70 + i * 60, 90, 5, 120); }) }), -.9, -4.6, -9.6, -Math.PI / 2)); S.scene.add(S.below);
  // furniture
  S.scene.add(at(P.bed(1.0, 1.95), -1.86, 0, -.72)); S.fan = at(P.fan(), -.7, H, .3); S.scene.add(S.fan);
  S.tbl = grp(rbox(.46, .40, .035, .04, P.wood('#6b4327'), 0, .70, 0, Math.PI / 2), ...[-.17, .17].flatMap(x => [-.14, .14].map(z => cyl(.017, .013, .69, P.wood('#6b4327'), x, .35, z)))); S.scene.add(at(S.tbl, .30, 0, -1.70)); S.phone = at(P.rotary(), .30, .72, -1.70, 0, .12); S.scene.add(S.phone);
  S.clock = at(P.clock(3, 7, .15), .30, 2.05, -1.975); S.scene.add(S.clock); S.cup = at(P.cup(), -1.45, .53, .02); S.scene.add(S.cup); S.steam = P.mist([[-1.45, .7, .02, .16, .3], [-1.43, .78, .02, .13, .26]], '#fff', .7); S.scene.add(S.steam);
  S.scene.add(plane(.5, 1.1, new THREE.MeshBasicMaterial({ transparent: true, map: tex(256, 560, (g, w, h) => { g.strokeStyle = 'rgba(30,26,22,.85)'; g.fillStyle = 'rgba(30,26,22,.85)'; g.lineWidth = 4; g.font = `30px ${P ? '"Kalam","Mukta",cursive' : ''}`; [[500, 'वरुण 4'], [440, 'वरुण 5'], [380, 'गोलू 9'], [330, 'वरुण 7'], [276, 'गोलू 10'], [206, 'वरुण 9'], [150, 'गोलू 12'], [84, 'वरुण 12'], [36, 'गोलू 14']].forEach(([y, t]) => { g.beginPath(); g.moveTo(16, y); g.lineTo(96, y + 2); g.stroke(); g.fillText(t, 108, y + 10); }); }) }), 2.392, .95, 1.55, 0, -Math.PI / 2));
  // cupboard on the front wall
  const cw = P.wood('#6b4529'), cin = P.wood('#7a5534'); S.cup1 = new G(); S.cup1.add(box(1.0, .05, .5, cw, 0, 1.95, 0), box(1.0, .08, .5, cw, 0, .04, 0), box(.05, 1.95, .5, cw, -.5, .98, 0), box(.05, 1.95, .5, cw, .5, .98, 0), box(1.0, 1.95, .03, cin, 0, .98, -.24), box(.95, .03, .42, cw, 0, 1.45, .0)); S.cdoors = [-1, 1].map(s => { const h = at(new G(), s * .5, 0, .25); h.add(rbox(.49, 1.86, .035, .015, cw, -s * .25, 1.0, 0), ball(.018, brass(), -s * .45, 1.0, .03)); S.cup1.add(h); return [h, s]; });
  S.marks = plane(.86, 1.30, new THREE.MeshStandardMaterial({ transparent: true, roughness: 1, map: tex(700, 1060, (g, w, h) => { const r = rng(9); g.strokeStyle = '#241309'; for (let i = 0; i < 19; i++) { const y = 36 + i * 27, x = 110 + (i % 3) * 16, L = r(230, 430); for (let k = 0; k < 2; k++) { g.strokeStyle = k ? '#1c0e06' : '#cda06f'; g.lineWidth = 3.2; let q = x; g.beginPath(); while (q < x + L) { g.moveTo(q + (k ? 0 : 3), y + r(-9, 0)); g.lineTo(q + r(4, 14), y + r(3, 13)); q += r(8, 20); } g.moveTo(x, y - 9); g.lineTo(x + L, y - 7); g.stroke(); } } g.font = '112px "Kalam","Mukta",cursive'; g.textAlign = 'center'; for (const [o, c] of [[5, '#d9ae7d'], [0, '#120803'], [-2, '#120803'], [2, '#120803']]) { g.fillStyle = c; g.fillText('दो मत', w / 2 + o, 648 + o); g.fillText('होना', w / 2 + o, 762 + o); } g.font = '47px "Kalam","Mukta",cursive'; for (const [o, c] of [[3, '#cda06f'], [0, '#1c0e06'], [1, '#1c0e06']]) { g.fillStyle = c; ['जब अंदर दो होते हैं,', 'तो एक बाहर जाता है।', 'और जो बाहर जाता है,', 'वो इंसान नहीं होता।'].forEach((t, i) => g.fillText(t, w / 2 + o, 846 + i * 60 + o)); } }) }), 0, .74, -.221); S.cup1.add(S.marks); S.scene.add(at(S.cup1, .85, 0, 2.02, 0, Math.PI));
  // standing mirror on the left, plus the view into the house
  const mw = 1.06, mh = 1.86, mg = S.mg = at(new G(), -2.16, 0, 1.18, 0, Math.PI / 2); S.scene.add(mg);
  S.mirror = new Reflector(new THREE.PlaneGeometry(mw, mh), { textureWidth: 380, textureHeight: 664, color: 0xa9b8b2 }); at(S.mirror, 0, 1.10, .02); mg.add(S.mirror); const orig = S.mirror.onBeforeRender; S.mirror.onBeforeRender = function (...a) { const hid = (S.state.hide || []).map(n => ctx.actors[n]?.root).filter(Boolean); hid.forEach(h => h.visible = false); orig.apply(this, a); hid.forEach(h => h.visible = true); };
  S.rt = new THREE.WebGLRenderTarget(440, 772, { samples: 2, type: THREE.HalfFloatType }); S.pcam = new THREE.PerspectiveCamera(40, mw / mh, .05, 30); S.portal = plane(mw, mh, new THREE.MeshBasicMaterial({ map: S.rt.texture, transparent: true, fog: false }), 0, 1.10, .024); mg.add(S.portal);
  S.haze = plane(mw, mh, new THREE.MeshBasicMaterial({ color: '#c9d6d2', transparent: true, opacity: 0, fog: false }), 0, 1.10, .027); S.crack = plane(mw, mh, new THREE.MeshBasicMaterial({ map: P.crackTex(), transparent: true, opacity: 0, fog: false }), 0, 1.10, .030); mg.add(S.haze, S.crack); [S.portal, S.haze, S.crack].forEach((m, i) => { m.material.depthWrite = false; m.renderOrder = 2 + i * 2; }); S.patch = plane(.52, .95, new THREE.MeshBasicMaterial({ transparent: true, fog: false, map: tex(128, 200, (g, w, h) => { g.translate(64, 100); g.scale(1, 1.56); g.translate(-64, -100); const q = g.createRadialGradient(64, 100, 6, 64, 100, 63); q.addColorStop(0, 'rgba(104,120,112,.95)'); q.addColorStop(.6, 'rgba(104,120,112,.82)'); q.addColorStop(1, 'rgba(104,120,112,0)'); g.fillStyle = q; g.fillRect(0, 36, w, 128); }) }), .28, .95, .028); S.patch.material.depthWrite = false; S.patch.renderOrder = 3; mg.add(S.patch);
  const gw = P.wood('#4a2614'); mg.add(rbox(mw + .16, .10, .07, .03, gw, 0, 2.07, 0), rbox(mw + .16, .10, .07, .03, gw, 0, .13, 0), rbox(.10, mh + .1, .07, .03, gw, mw / 2 + .04, 1.10, 0), rbox(.10, mh + .1, .07, .03, gw, -mw / 2 - .04, 1.10, 0), box(.09, .06, .55, gw, -mw / 2, .04, 0), box(.09, .06, .55, gw, mw / 2, .04, 0), ball(.05, gw, 0, 2.15, 0));
  // door on the right wall
  S.door = at(P.door('', { c: '#6a2f22' }), 2.385, 0, .3, 0, -Math.PI / 2); S.scene.add(S.door); S.outGlow = plane(.92, 2.06, new THREE.MeshBasicMaterial({ map: dusk('#ffe7a8', '#ffc053', '#c9782a'), fog: false }), 2.396, 1.03, .3, 0, -Math.PI / 2); S.scene.add(S.outGlow); const lm = new THREE.MeshBasicMaterial({ color: '#ffd98a' }); S.dl = [plane(.03, 2.08, lm, 2.392, 1.04, -.17, 0, -Math.PI / 2), plane(.97, .03, lm, 2.392, 2.08, .3, 0, -Math.PI / 2), plane(.03, 2.08, lm, 2.392, 1.04, .77, 0, -Math.PI / 2)]; S.scene.add(...S.dl); S.shoe = at(P.shoe(), 2.24, 0, -.12, 0, .3); S.scene.add(S.shoe); S.spill = point(S, '#ffc05a', 0, [2.1, 1.2, .3], 5);
  // bulb, candle
  S.bulb = grp(cyl(.005, .005, .5, clay('#222'), 0, .30, 0), cyl(.018, .018, .05, brass(), 0, .05, 0), ball(.036, glow('#ffdf9a', 1.8), 0, 0, 0)); S.bulb.children[2].castShadow = false; S.scene.add(at(S.bulb, .25, 2.22, .25));
  S.candle = at(grp(cyl(.10, .11, .012, steel(), 0, .006, 0), cyl(.018, .02, .11, clay('#efe6cc'), 0, .066, 0), ball(.012, glow('#ffc65a', 2), 0, .145, 0, .8, 1.9, .8)), -1.30, .53, -.28); S.scene.add(S.candle);
  S.key = spot(S, '#ffc987', 25, [.25, 2.5, .3], [.25, 0, .1], 1.35, .7, { decay: 1.45 }); S.room = point(S, '#ffbe78', 4.2, [.25, 2.0, .4], 6.5); S.blue = spot(S, '#7fb0d8', 13, [-.7, 2.4, -3.0], [-.1, .7, .6], .7, .9, { shadow: false }); S.mglow = point(S, '#cfe6dc', 0, [-1.55, 1.3, 1.18], 3); S.torch = spot(S, '#fff0cf', 0, [.5, 1.0, .2], [.85, .8, 2], .42, .7, { shadow: false }); S.rake = spot(S, '#ffe2b0', 0, [-.15, 2.3, -1.35], [1.55, .95, -2.05], .85, .8, { shadow: true, near: .1, far: 5, size: 1024 }); S.cl = point(S, '#ffb04a', 0, [-.55, 1.35, .15], 5.5);
  S.bulge = (cx = 1.5, cy = 1.35, k = 0) => { const p = PG.attributes.position, sy = S.paper.scale.y; for (let i = 0; i < p.count; i++) { const x = p0[i * 3] + 1.525, y = p0[i * 3 + 1] + H / 2; p.setZ(i, k * .085 * Math.exp(-(((x - cx) / .30) ** 2 + ((y - cy) / .36) ** 2)) + k * .02 * Math.sin(x * 4 + y * 3)); } p.needsUpdate = true; PG.computeVertexNormals(); };
  S.tear = k => { S.paper.visible = k < .985; S.paper.scale.y = 1 - k; S.paper.position.y = H * (1 - k) / 2; S.paper.material.map.repeat.y = H * (1 - k) / 1.65; S.curl.visible = k > .01 && k < .985; S.curl.position.y = H * (1 - k); S.back.visible = k > .005; S.faces.visible = k > .005 && !S.state.parents && !S.state.hollow && S.state.faces !== false; };
  S.form = (k, open = 0) => { S.dl.forEach((m, i) => { const q = clamp(clamp(k / .6) * 3 - i); m.visible = k > 0 && k < .98 && q > 0; if (i === 1) { m.scale.x = q; } else { m.scale.y = q; m.position.y = 1.04 * q; } }); S.door.visible = k > .6; S.outGlow.visible = k > .97; swing(S.door, -open); S.spill.intensity = k > 0 && k < 1 ? 3 : open * 8; };
  S.crackK = k => { S.crack.material.opacity = k > 0 ? .95 : 0; S.crack.scale.setScalar(.35 + .65 * k); };
  S.ticks.push(t => {
    S.fan.userData.rotor.rotation.y = t * (S.state.slowfan ? .5 : 2.6); const sw = S.state.swing ? .22 : .015; S.bulb.rotation.z = Math.sin(t * 2.3) * sw; const f = S.state.flick ? (Math.sin(t * 33) * Math.sin(t * 9.7) > .15 ? 1 : .32) : 1; if (!S.state.child) { S.key.intensity = (S.state.dim ? 13 : 25) * f; S.room.intensity = (S.state.dim ? 2.2 : 4.2) * f; }
    S.cl.intensity = S.state.child ? 3.4 + Math.sin(t * 11) * .4 + Math.sin(t * 23) * .3 : 0; S.steam.children.forEach((s, i) => { s.position.y = .66 + ((t * .15 + i * .5) % 1) * .22; }); S.clock.userData.time(3, 7, 34 + (Math.sin(t * 19) > 0 ? .8 : 0)); if (S.state.breathe) S.bulge(1.5, 1.35, .55 + .45 * Math.sin(t * 1.7));
  });
  S.apply = o => {
    const c = !!o.child; S.mg.visible = !c; S.tbl.visible = S.phone.visible = !c; S.candle.visible = c; S.hemi.intensity = c ? .8 : o.dim ? .26 : .44; S.scene.background.set(c ? '#2a1608' : '#0a100e'); if (c) { S.key.intensity = 0; S.room.intensity = 1.6; } S.blue.intensity = c ? 0 : 13; S.bulb.visible = !c;
    S.tear(o.tear || 0); S.bulge(1.5, 1.35, o.breathe ? .6 : 0); S.parents.visible = !!o.parents; S.hollow.visible = !!o.hollow; S.writing.visible = !!o.writing; S.ripple.visible = false; if (o.wall === 'plaster') { S.tear(1); S.faces.visible = o.faces !== false && !o.parents && !o.hollow; }
    S.faces.children.forEach(f => { f.visible = !o.writing || f === S.bhFace; }); S.bhFace.position.y = o.writing ? 1.38 : .60;
    S.form(o.form || 0, o.open || 0); S.shoe.visible = !!o.shoe; const m = o.mirror || 'plain'; S.mirror.visible = m === 'plain'; S.portal.visible = m !== 'plain'; S.haze.material.opacity = m === 'plain' ? 0 : .04; S.patch.visible = m === 'home'; S.crackK(m === 'crack' ? 1 : 0); S.mglow.intensity = m === 'plain' ? 0 : 1.7; S.portalOn = m !== 'plain'; S.portal.material.opacity = 1;
    S.phone.userData.rec.visible = !o.off; S.cdoors.forEach(([h, s]) => { h.rotation.y = s * (o.cup ?? 0) * 1.9; }); S.torch.intensity = o.torch ? 22 : 0; if (o.torch) { S.torch.position.set(...o.torch[0]); S.torch.target.position.set(...o.torch[1]); } S.rake.intensity = o.rake ? 24 : 0; S.below.visible = !!o.below; S.breath.material.opacity = 0; S.cup.visible = S.steam.visible = !c; S.outer.visible = !!o.outside; S.night.visible = !o.outside; S.outR.visible = !!o.outR;
  };
  return finish(S);
}

// ---- A bare stage for the cast page ---------------------------------------
export function stage() {
  const S = base('#1c1714', .05, ['#a7b4b8', '#3a2418', .8]);
  S.scene.add(cyl(1.5, 1.6, .16, P.wood('#5d3820'), 0, -.08, 0, 0, 0, 0, 64), plane(30, 30, std({ color: '#2a1d16' }), 0, -.16, 0, -Math.PI / 2), mesh(new THREE.TorusGeometry(1.52, .018, 10, 80), brass(), 0, -.005, 0, Math.PI / 2));
  const c = mesh(new THREE.PlaneGeometry(9, 5, 120, 1), cloth('#6d1c1c', { side: THREE.DoubleSide }), 0, 2.2, -2.2), p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .16 * Math.sin(p.getX(i) * 7.5) + .05 * Math.sin(p.getX(i) * 17)); c.geometry.computeVertexNormals(); S.scene.add(c);
  S.key = spot(S, '#ffe0b0', 62, [1.8, 3.6, 3.2], [0, 1, 0], .62, .8, { size: 2048 }); spot(S, '#86b2e0', 34, [-2.8, 2.8, -1.4], [0, 1.2, 0], .7, .9, { shadow: false }); point(S, '#ffcf9a', 3, [-1.6, 1.4, 2.4], 7);
  return finish(S);
}
