// Furniture and hand props, all in metres.
import * as THREE from 'three';
import { D, V, G, rng, tex, rep, label, clay, cloth, metal, steel, glow, flat, mesh, box, ball, cyl, plane, caps, tube, lathe, rbox, grp, at, woodTex, carpetTex, checkTex, FONT, HAND } from './kit.js';

export const wood = (c = '#6b4327', d) => new THREE.MeshStandardMaterial({ map: woodTex(c, d), roughness: .62 });
const brass = () => metal('#c39a4a');
export const digits = (t, w, h, o = {}) => { const m = plane(w, h, new THREE.MeshStandardMaterial({ map: label(t, { w: 256, h: Math.round(256 * h / w), size: 150 * h / w * 1.5, fg: '#fff', ...o }), transparent: true, color: o.color || '#e2b95c', metalness: .5, roughness: .35, emissive: '#5a4212', emissiveIntensity: .7 })); m.receiveShadow = false; return m; };

export function chair(c = '#5c3820') {
  const m = wood(c), g = new G();
  g.add(rbox(.42, .40, .035, .03, m, 0, .455, 0, Math.PI / 2));
  for (const x of [-.18, .18]) { g.add(cyl(.018, .014, .45, m, x, .225, .17), box(.036, .98, .032, m, x, .49, -.185, -.06)); }
  for (const y of [.62, .74, .86]) g.add(rbox(.34, .055, .02, .02, m, 0, y, -.20));
  return g;
}
export function table(w = 1.5, d = .85, c = '#5f3a22') {
  const m = wood(c), g = grp(rbox(w, d, .045, .05, m, 0, .745, 0, Math.PI / 2), box(w - .16, .09, d - .16, m, 0, .685, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(cyl(.034, .024, .70, m, x * (w / 2 - .09), .35, z * (d / 2 - .09)));
  return g;
}
export function thali(food = 1) {
  const s = steel({ roughness: .24 }), g = grp(lathe([[0, .004], [.128, .004], [.146, .012], [.150, .026], [.154, .026], [.148, .006], [.128, 0], [0, 0]].reverse(), s, 48));
  const katori = (x, z, c) => at(grp(lathe([[.026, .004], [.034, .032], [.037, .032], [.030, 0], [0, 0]].reverse(), s, 28), ball(.031, clay(c, { roughness: .35 }), 0, .022, 0, 1, .28, 1)), x, .005, z);
  if (food) {
    g.add(katori(-.072, -.062, '#c98a1f'), katori(.015, -.088, '#7a2f16'));
    for (let i = 0; i < (food > .6 ? 3 : 1); i++) g.add(cyl(.058, .060, .004, clay(['#d9b27a', '#cfa468', '#e0bd88'][i]), .055, .012 + i * .005, .030, .02 * i, i, .03));
    g.add(ball(.045, clay('#efe8d8', { bumpScale: 3 }), -.05, .014, .050, 1.15, .5, .85));
  }
  return g;
}
export const glass = () => { const s = steel({ roughness: .2 }); return grp(lathe([[.0, .003], [.025, .003], [.033, .098], [.035, .098], [.027, 0], [0, 0]].reverse(), s, 30), cyl(.031, .031, .002, clay('#8fb0b8', { roughness: .05 }), 0, .084, 0)); };
export function cup() { const s = steel({ roughness: .25 }); return grp(lathe([[0, .004], [.026, .004], [.037, .07], [.040, .072], [.030, 0], [0, 0]].reverse(), s, 30), cyl(.034, .034, .002, clay('#8a5527', { roughness: .15 }), 0, .058, 0), mesh(new THREE.TorusGeometry(.021, .004, 8, 20), s, .044, .036, 0)); }

export function receiver(c) {
  const m = clay(c, { roughness: .28, bumpScale: 0 });
  return grp(tube([[0, -.088, .012], [0, -.05, -.010], [0, .05, -.010], [0, .088, .012]], .0125, m, 20, 10), cyl(.028, .024, .030, m, 0, .092, .020, Math.PI / 2 + .25), cyl(.028, .024, .030, m, 0, -.092, .020, Math.PI / 2 - .25), ...[...Array(9)].map((_, i) => { const a = i * .785, R = i ? .013 : 0; return ball(.0028, new THREE.MeshBasicMaterial({ color: '#000' }), Math.cos(a) * R, -.0880 + Math.sin(a) * R * .969, .0352 - Math.sin(a) * R * .247); }));
}
export function rotary(c = '#141414') { // black bakelite telephone
  const m = clay(c, { roughness: .22, bumpScale: 0 }), g = new G();
  const s = new THREE.Shape(); s.moveTo(-.115, 0); s.lineTo(.115, 0); s.bezierCurveTo(.115, .05, .07, .07, .062, .115); s.lineTo(-.062, .115); s.bezierCurveTo(-.07, .07, -.115, .05, -.115, 0);
  const b = mesh(new THREE.ExtrudeGeometry(s, { depth: .15, bevelEnabled: true, bevelSize: .008, bevelThickness: .01, bevelSegments: 3, curveSegments: 14 }), m, 0, .004, -.075); g.add(b);
  const dial = grp(cyl(.060, .064, .014, m, 0, 0, 0, Math.PI / 2), cyl(.052, .052, .004, clay('#8f8a78', { roughness: .5, metalness: .3, bumpScale: 0 }), 0, 0, .009, Math.PI / 2));
  for (let i = 0; i < 10; i++) { const a = -.5 + i * .55; dial.add(cyl(.0088, .0088, .005, clay('#e9e0c8'), Math.cos(a) * .037, Math.sin(a) * .037, .0105, Math.PI / 2)); }
  dial.add(cyl(.017, .017, .006, clay('#e9e0c8'), 0, 0, .011, Math.PI / 2)); g.add(at(dial, 0, .068, .098, -.42)); g.userData.dial = dial;
  g.add(box(.014, .03, .06, m, -.05, .138, 0), box(.014, .03, .06, m, .05, .138, 0));
  const r = g.userData.rec = at(receiver(c), 0, .158, .0, 0, 0, Math.PI / 2); r.rotation.set(Math.PI / 2, 0, Math.PI / 2); g.add(r);
  return g;
}
export function key(big = 1) {
  const b = brass(), g = grp(mesh(new THREE.TorusGeometry(.015, .0042, 10, 26), b, 0, .046, 0), cyl(.0042, .0042, .064, b, 0, 0, 0), box(.016, .010, .004, b, .010, -.026, 0), box(.012, .007, .004, b, .008, -.014, 0), ball(.0066, b, 0, .030, 0));
  if (big) { const tag = grp(cyl(.030, .030, .004, b, 0, 0, 0, Math.PI / 2, 0, 0, 40)); const f = plane(.046, .026, new THREE.MeshStandardMaterial({ map: label('307', { w: 256, h: 144, size: 128, fg: '#2a1a06' }), transparent: true }), 0, -.002, .0026); const f2 = f.clone(); f2.rotation.y = Math.PI; f2.position.z = -.0026; tag.add(f, f2, mesh(new THREE.TorusGeometry(.008, .0016, 8, 18), b, 0, .036, 0)); g.add(at(tag, .026, .092, .002, 0, 0, -.35)); g.userData.tag = tag; }
  return g;
}
export function lamp(shade = '#1f5b3c') { // banker's lamp
  const b = brass(), g = grp(cyl(.075, .085, .018, b, 0, .009, 0), cyl(.008, .010, .26, b, 0, .14, 0));
  const sh = mesh(new THREE.CylinderGeometry(.052, .092, .27, 36, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshPhysicalMaterial({ color: shade, side: THREE.DoubleSide, roughness: .2, emissive: '#2f8a57', emissiveIntensity: .75, clearcoat: 1 }), 0, .275, 0, 0, 0, Math.PI / 2); sh.scale.set(1, 1, 1);
  const s2 = mesh(new THREE.CylinderGeometry(.075, .075, .27, 30, 1, true, 0, Math.PI), sh.material, 0, .262, 0, 0, 0, Math.PI / 2); g.add(s2);
  const bulb = g.userData.bulb = mesh(new THREE.CapsuleGeometry(.014, .14, 4, 10), glow('#ffd58a', 1.5), 0, .268, 0, 0, 0, Math.PI / 2); bulb.castShadow = false; g.add(bulb); g.userData.shade = s2; s2.castShadow = false;
  return g;
}
export function desklamp() { const m = clay('#8c2f22', { roughness: .4 }); const g = grp(cyl(.07, .08, .02, m, 0, .01, 0), tube([[0, .02, 0], [-.03, .16, 0], [.02, .30, 0], [.09, .34, 0]], .008, m), mesh(new THREE.ConeGeometry(.075, .10, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#8c2f22', side: THREE.DoubleSide, roughness: .4 }), .115, .315, 0, 0, 0, .5)); const b = ball(.028, glow('#ffd690', 1.7), .128, .285, 0); b.castShadow = false; g.add(b); return g; }
export function clock(h = 3, m = 7, r = .15) {
  const f = tex(256, 256, (g) => { g.fillStyle = '#e9e0c6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#231a10'; g.font = `34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; g.fillText(i, 128 + Math.sin(a) * 94, 130 - Math.cos(a) * 94); } for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30; g.fillRect(127 + Math.sin(a) * 118, 127 - Math.cos(a) * 118, 2.5, 2.5); } });
  const g = grp(mesh(new THREE.TorusGeometry(r, r * .13, 12, 48), wood('#4a2c18')), mesh(new THREE.CircleGeometry(r * .98, 48), new THREE.MeshStandardMaterial({ map: f, roughness: .5 }), 0, 0, .004));
  const hand = (l, w, z) => { const p = at(new G(), 0, 0, z); p.add(box(w, l, .002, clay('#14100c', { bumpScale: 0 }), 0, l * .42, 0)); return p; };
  const H = hand(r * .52, .011, .010), M = hand(r * .80, .007, .013), S = hand(r * .84, .003, .016); S.children[0].material = clay('#a5201f'); g.add(H, M, S, ball(.009, brass(), 0, 0, .017));
  g.userData.time = (h, m, s = 0) => { H.rotation.z = -((h % 12) + m / 60) * Math.PI / 6; M.rotation.z = -m * Math.PI / 30; S.rotation.z = -s * Math.PI / 30; }; g.userData.time(h, m, 34);
  return g;
}
export function frame(w, h, map, c = '#5a3318', o = {}) {
  const m = wood(c), b = .032, g = grp(box(w + 2 * b, b, .03, m, 0, h / 2 + b / 2, 0), box(w + 2 * b, b, .03, m, 0, -h / 2 - b / 2, 0), box(b, h, .03, m, w / 2 + b / 2, 0, 0), box(b, h, .03, m, -w / 2 - b / 2, 0, 0));
  const p = plane(w, h, new THREE.MeshStandardMaterial({ map, roughness: .35, ...o }), 0, 0, .002); g.add(p); g.userData.pic = p; return g;
}
export function door(num, { c = '#5a3520', w = .92, h = 2.06, frameC = '#3d2416' } = {}) {
  const g = new G(), m = wood(c), fm = wood(frameC), hinge = at(new G(), -w / 2, 0, 0), leaf = at(new G(), w / 2, 0, 0);
  leaf.add(box(w, h, .045, m, 0, h / 2, 0));
  for (const [y, hh] of [[h * .27, .72], [h * .73, .78]]) for (const x of [-.21, .21]) leaf.add(rbox(.31, hh, .02, .015, wood('#4e2d1a'), x, y, .026));
  leaf.add(ball(.030, brass(), w / 2 - .075, 1.0, .065), cyl(.022, .022, .035, brass(), w / 2 - .075, 1.0, .036, Math.PI / 2), rbox(.05, .15, .008, .012, brass(), w / 2 - .075, .95, .026));
  if (num) { const p = rbox(.21, .11, .012, .02, metal('#d8ad58', { emissive: '#7a5a1c', emissiveIntensity: .55 }), 0, h * .80, .036); const d = digits(String(num), .17, .085, { color: '#1c1206' }); d.material = new THREE.MeshStandardMaterial({ map: label(String(num), { w: 256, h: 128, size: 118, fg: '#1c1206' }), transparent: true }); d.position.set(0, h * .80, .0435); leaf.add(p, d); g.userData.plate = p; }
  hinge.add(leaf); g.add(hinge);
  g.add(box(.09, h + .09, .10, fm, -w / 2 - .045, (h + .09) / 2, .0), box(.09, h + .09, .10, fm, w / 2 + .045, (h + .09) / 2, 0), box(w + .18, .09, .10, fm, 0, h + .045, 0));
  g.userData.hinge = hinge; g.userData.leaf = leaf; g.userData.lock = V(w / 2 - .075, .905, .035);
  return g;
}
export function bed(w = 1.1, l = 2.0) {
  const m = wood('#5f3a20'), sh = new THREE.MeshStandardMaterial({ map: checkTex(), roughness: .95 }), g = new G();
  g.add(rbox(w, .95, .05, .06, m, 0, .52, -l / 2), rbox(w, .60, .05, .06, m, 0, .34, l / 2), box(w, .10, l, m, 0, .30, 0), rbox(w - .04, l - .06, .17, .05, sh, 0, .43, 0, -Math.PI / 2));
  g.add(at(ball(.2, cloth('#e4ddca'), 0, 0, 0, 1.55, .42, .85), 0, .56, -l / 2 + .27)); g.children.at(-1).scale.set(1.55, .42, .85);
  const drape = mesh(new THREE.PlaneGeometry(l - .1, .24, 40, 2), sh, w / 2 + .004, .39, 0, 0, Math.PI / 2); { const p = drape.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .012 * Math.sin(p.getX(i) * 22) * (.5 - p.getY(i) * 4)); drape.geometry.computeVertexNormals(); } g.add(drape);
  return g;
}
export function fan(c = '#3f7fb0') {
  const m = clay(c, { roughness: .3, bumpScale: .3 }), g = new G(), r = new G(); g.add(cyl(.012, .012, .35, m, 0, -.17, 0), at(r, 0, -.36, 0)); r.add(cyl(.075, .085, .07, m, 0, 0, 0));
  for (let i = 0; i < 3; i++) { const b = new G(); b.rotation.y = i * Math.PI * 2 / 3; b.add(rbox(.13, .48, .008, .05, m, 0, 0, .34, Math.PI / 2 + .0, 0, 0)); r.add(b); }
  g.userData.rotor = r; return g;
}
export function envelope() { const m = clay('#d8c08a', { bumpScale: .6 }); const g = grp(rbox(.22, .13, .006, .006, m), mesh(new THREE.ShapeGeometry(new THREE.Shape([[-.11, .065], [.11, .065], [0, -.012]].map(p => new THREE.Vector2(...p)))), clay('#c9ae74', { side: THREE.DoubleSide }), 0, 0, .0042)); g.add(ball(.011, clay('#7a1c1a', { roughness: .4 }), 0, -.008, .005, 1, 1, .35)); return g; }
export function papers(n = 7, seed = 4) {
  const r = rng(seed), g = new G();
  for (let i = 0; i < n; i++) {
    const t = tex(128, 176, (c, w, h) => { c.fillStyle = ['#e8dfc6', '#d9caa0', '#efe9d8'][i % 3]; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(40,40,70,.45)'; for (let y = 22; y < h - 10; y += 11) { c.beginPath(); c.moveTo(14, y); c.lineTo(14 + r(50, 96), y); c.stroke(); } if (i % 3 === 1) { c.fillStyle = '#7c6a4a'; c.fillRect(84, 14, 28, 34); } });
    const p = plane(.21, .29, new THREE.MeshStandardMaterial({ map: t, color: '#a89c84', side: THREE.DoubleSide, roughness: .9 }), r(-.42, .42), .003 + i * .0016, r(-.16, .18), -Math.PI / 2, 0, r(-.7, .7)); g.add(p);
  }
  return g;
}
export function pack(c = '#1b1d20') { const m = cloth(c); return grp(rbox(.29, .40, .15, .06, m, 0, .20, 0), rbox(.22, .18, .06, .04, m, 0, .13, -.09), mesh(new THREE.TorusGeometry(.03, .008, 8, 20, Math.PI), m, 0, .40, 0), ...[-.085, .085].map(x => tube([[x, .36, .07], [x * 1.1, .37, .22], [x * 1.4, .22, .27], [x * 1.3, .06, .08]], .012, m))); }
export const shoe = () => { const m = clay('#0f0f11', { roughness: .26 }); return grp(ball(.052, m, 0, .052, -.045, .92, .80, 1.1), ball(.050, m, 0, .038, .045, .95, .72, 1.5), box(.092, .018, .22, clay('#1a1512'), 0, .009, .01), mesh(new THREE.TorusGeometry(.038, .010, 8, 22), m, 0, .088, -.045, Math.PI / 2)); };
export function mobile() { const g = grp(rbox(.070, .145, .009, .010, clay('#101214', { roughness: .3, bumpScale: 0 }))); const s = plane(.062, .134, new THREE.MeshBasicMaterial({ color: '#fff' }), 0, 0, .0052); g.add(s); g.userData.scr = s; return g; }
export const recScreen = () => tex(256, 556, (g, w, h) => { g.fillStyle = '#0b0d10'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0342b'; g.beginPath(); g.arc(w / 2, h * .76, 40, 0, 7); g.fill(); const r = rng(6); g.fillStyle = '#e9e4d6'; for (let x = 24; x < w - 20; x += 9) { const a = 8 + r(70) * Math.sin(x / w * 3.1); g.fillRect(x, h * .42 - a, 4, a * 2); } });
export const callScreen = () => tex(256, 556, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#9fc6ff'); q.addColorStop(1, '#3a63a8'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `62px ${FONT}`; g.textAlign = 'center'; g.fillText('3:07', w / 2, 150); });

// The hotel register, drawn row by row. n = how many guests are written.
const GUESTS = ['भंडारी', 'मोहन तिवारी', 'आर. के. नेगी', 'सुधा जोशी', 'फ़रीद ख़ान', 'दयाल सिंह', 'पी. थॉमस', 'कमला बिष्ट', 'अनिल दत्त', 'हरीश रावत', 'शांति देवी', 'जगत राम', 'एस. मुखर्जी', 'नूर अहमद', 'लता पंवार', 'बी. डी. गौड़', 'इक़बाल', 'सरोज शाह', 'विनय कपूर', 'वरुण सहाय', 'तरुण सहाय', 'गिरीश सहाय'];
export function registerPage(n = 21, from = 12) {
  return tex(1024, 1400, (g, w, h) => {
    g.fillStyle = '#dfcf9f'; g.fillRect(0, 0, w, h); const r = rng(8);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(110,70,20,${r(.01, .06)})`; g.beginPath(); g.ellipse(r(w), r(h), r(20, 140), r(20, 120), 0, 0, 7); g.fill(); }
    const X = [30, 110, 480, 640, 860, 994], y0 = 150, dy = 108;
    g.fillStyle = '#3a2410'; g.font = `40px ${FONT}`; g.textBaseline = 'middle'; ['क्र.', 'मेहमान', 'कमरा', 'आने का समय', 'कितने दिन'].forEach((t, i) => g.fillText(t, X[i] + 8, 96, X[i + 1] - X[i] - 14));
    g.strokeStyle = 'rgba(70,60,120,.5)'; g.lineWidth = 2; for (let i = 0; i <= 11; i++) { g.beginPath(); g.moveTo(30, y0 + i * dy); g.lineTo(994, y0 + i * dy); g.stroke(); } g.strokeStyle = 'rgba(150,40,30,.55)'; X.forEach(x => { g.beginPath(); g.moveTo(x, 50); g.lineTo(x, y0 + 11 * dy); g.stroke(); });
    for (let i = 0; i < 11; i++) {
      const k = from + i; if (k > n) break; const y = y0 + (i + .54) * dy, nm = GUESTS[k - 1], fresh = k >= 21;
      g.fillStyle = fresh ? '#0f2f8f' : k === 20 ? '#23305e' : '#3b3a52'; g.font = `44px ${HAND}`; g.fillText(k, X[0] + 14, y); g.fillText('307', X[2] + 26, y);
      g.font = `${fresh || k === 20 ? 58 : 50}px ${HAND}`;
      g.save(); g.translate(X[1] + 14, y); g.transform(1, 0, k === 21 ? .32 : -.12, 1, 0, 0); g.fillText(nm, 0, 0, 340); g.restore();
      g.font = `40px ${HAND}`; g.fillText(k === 21 ? 'आज, 3:07' : k === 22 ? 'आज, 3:07' : k === 20 ? '3 साल पहले' : String(1987 + Math.round((k - 1) * 1.9)), X[3] + 10, y, 200);
      if (k === 21) { g.font = `60px ${HAND}`; g.fillText('हमेशा', X[4] + 8, y, 128); }
      if (k < 20) { g.strokeStyle = '#c21d1a'; g.lineWidth = 9; g.beginPath(); g.moveTo(X[1] - 60, y + r(-8, 8)); g.bezierCurveTo(X[1] + 120, y + r(-14, 14), X[1] + 220, y + r(-10, 10), X[3] - 20, y + r(-10, 10)); g.stroke(); }
    }
  });
}
export function register(n = 21) {
  const pg = clay('#e2d3a6', { bumpScale: .3 }), g = grp(rbox(.62, .44, .022, .012, clay('#4a1f18', { roughness: .5 }), 0, .011, 0, -Math.PI / 2));
  for (const s of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(.295, .405, 16, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getX(i) * s + .1475) / .295; p.setZ(i, .020 * Math.sin(Math.min(1, k * 1.7) * Math.PI * .55) * (1 - k * .55)); } geo.computeVertexNormals();
    const m = mesh(geo, new THREE.MeshStandardMaterial({ map: registerPage(s < 0 ? 11 : n, s < 0 ? 2 : 12), roughness: .85 }), s * .149, .024, 0, -Math.PI / 2); m.castShadow = false; g.add(m); if (s > 0) g.userData.page = m;
    g.add(box(.29, .016, .40, pg, s * .149, .022, 0));
  }
  g.userData.show = k => { const m = g.userData.page.material; if (g.userData.n === k) return; g.userData.n = k; m.map = (g.userData['m' + k] ??= registerPage(k, 12)); m.needsUpdate = true; };
  // World position of a row (12..21) and column (0..1) on the right page.
  g.userData.row = (k, c = .3) => g.localToWorld(V(.0015 + c * .295, .046, -.2025 + (150 + (k - 12 + .5) * 108) / 1400 * .405));
  return g;
}
export function fileStack(n, r) { const g = new G(); let y = 0; for (let i = 0; i < n; i++) { const h = r(.02, .06); g.add(rbox(r(.26, .32), r(.20, .25), h, .008, clay(['#a98a55', '#8f6d3d', '#b7a272', '#7c5a45', '#9a9270'][i % 5]), r(-.02, .02), y + h / 2, r(-.02, .02), -Math.PI / 2, 0, r(-.15, .15))); y += h; } return g; }
export function pine(r) {
  const geos = [], M = new THREE.Matrix4(); const N = 7;
  for (let i = 0; i < N; i++) { const t = i / N, g = new THREE.ConeGeometry(1.25 * (1 - t) + .16, 1.35 - t * .5, 13, 2); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), f = 1 + (y < 0 ? r(-.20, .24) : 0); p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); p.setY(k, y - (y < -.3 ? r(0, .22) : 0)); } g.applyMatrix4(M.makeTranslation(r(-.05, .05), 1.4 + i * .80, r(-.05, .05))); geos.push(g.toNonIndexed()); }
  const t = new THREE.CylinderGeometry(.10, .17, 2.2, 8).toNonIndexed(); t.translate(0, .8, 0);
  const all = [...geos, t], n = all.reduce((a, g) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0; const c = new THREE.Color();
  all.forEach((g, gi) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { pos.set([p.getX(i), p.getY(i), p.getZ(i)], o * 3); c.set(gi === all.length - 1 ? '#3a2a1e' : '#22392c').offsetHSL(0, 0, r(-.02, .035)); col.set([c.r, c.g, c.b], o * 3); o++; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
export function forest(spots, seed = 3) {
  const r = rng(seed), im = new THREE.InstancedMesh(pine(r), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), spots.length), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  spots.forEach(([x, z, s = 1], i) => { q.setFromAxisAngle(V(0, 1, 0), r(6)); im.setMatrixAt(i, M.compose(V(x, 0, z), q, V(s, s * r(.95, 1.25), s))); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im;
}
let puffT; const mistT = () => puffT ??= tex(256, 256, (g, w, h) => { const r = rng(17); for (let i = 0; i < 46; i++) { const x = r(50, 206), y = r(80, 176), s = r(18, 60), q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.09)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } });
export function mist(list, color = '#9fb4bd', op = .5) { // soft drifting banks of fog
  const g = new G(), m = new THREE.SpriteMaterial({ map: mistT(), color, transparent: true, opacity: op, depthWrite: false, fog: false });
  list.forEach(([x, y, z, w, h], i) => { const s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.set(w, h, 1); s.userData = { x, k: i }; g.add(s); });
  g.userData.tick = t => g.children.forEach(s => { s.position.x = s.userData.x + Math.sin(t * .09 + s.userData.k * 1.9) * 1.1; }); return g;
}
export const carpet = (rx, ry) => new THREE.MeshStandardMaterial({ map: rep(carpetTex(), rx, ry), roughness: 1 });
export function crackTex() { return tex(512, 960, (g, w, h) => { const r = rng(12), cx = w * .56, cy = h * .36; g.lineCap = 'round'; for (let i = 0; i < 17; i++) { let a = i / 17 * 6.28 + r(-.15, .15), x = cx, y = cy, W = r(2, 5); const L = r(6, 20); for (let k = 0; k < L; k++) { const nx = x + Math.cos(a) * r(18, 42), ny = y + Math.sin(a) * r(18, 42); g.strokeStyle = 'rgba(245,250,250,.95)'; g.lineWidth = W; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); g.strokeStyle = 'rgba(10,16,18,.7)'; g.lineWidth = W * .5; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(nx + 2, ny + 2); g.stroke(); x = nx; y = ny; a += r(-.35, .35); W *= .93; } } for (let q = 1; q < 4; q++) { g.strokeStyle = 'rgba(240,248,248,.7)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 17; i++) { const a = i / 17 * 6.28, R = q * 44 + r(-9, 9); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R, cy + Math.sin(a) * R); } g.stroke(); } }); }
export const scratchTex = (lines, { w = 1024, h = 512, size = 110, dark = '#1a0e07', light = '#d2a577' } = {}) => tex(w, h, g => {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${HAND}`; const r = rng(3);
  lines.forEach((t, i) => { const y = h / 2 + (i - (lines.length - 1) / 2) * size * 1.25; for (let k = 0; k < 4; k++) { g.fillStyle = k < 2 ? light : dark; g.fillText(t, w / 2 + r(-3, 3) + (k < 2 ? 3 : 0), y + r(-3, 3) + (k < 2 ? 3 : 0), w - 40); } });
});
