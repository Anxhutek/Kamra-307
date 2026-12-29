// Human heads built from face measurements (millimetres): skull and jaw contours, then nose, lids, lips, ears,
// then skin colour, brows, lashes, beard shadow and strands of hair. Expressions are morph targets.
import * as THREE from 'three';
import { D, V, G, clamp, lerp, ss, rng, tex, mesh, at, tube, ball } from './kit.js';

const gs = (d, s) => Math.exp(-((d / s) ** 2));
function curve(t) { // smooth curve through [y, a, b, ...] rows, highest y first
  const T = [...t].sort((a, b) => a[0] - b[0]), n = T.length, m = T[0].length - 1, X = T.map(r => r[0]), S = [];
  for (let k = 0; k < m; k++) { const d = [], s = []; for (let i = 0; i < n - 1; i++) d.push((T[i + 1][k + 1] - T[i][k + 1]) / (X[i + 1] - X[i])); for (let i = 0; i < n; i++) s.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); S.push(s); }
  return (y, k = 0) => { if (y <= X[0]) return T[0][k + 1]; if (y >= X[n - 1]) return T[n - 1][k + 1]; let i = 0; while (y > X[i + 1]) i++; const h = X[i + 1] - X[i], q = (y - X[i]) / h, a = T[i][k + 1], b = T[i + 1][k + 1], c = S[k][i] * h, d = S[k][i + 1] * h; return a + q * (c + q * (3 * (b - a) - 2 * c - d + q * (2 * (a - b) + c + d))); };
}
// value noise for skin mottling
const NZ = (() => { const r = rng(77), a = new Float32Array(4096); for (let i = 0; i < 4096; i++) a[i] = r(-1, 1); return a; })();
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, q = (a, b) => NZ[((a & 63) << 6) | (b & 63)], s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return lerp(lerp(q(i, j), q(i + 1, j), s), lerp(q(i, j + 1), q(i + 1, j + 1), s), t); };

export const MORPHS = ['up', 'inner', 'smile', 'frown', 'jaw', 'wide', 'close', 'open', 'low'];
const JAW = 17 * D;

// The bare shape: contour tables and features. Everything later asks this for its place on the face.
export function sculpt(o) {
  const fem = o.woman ? 1 : 0, old = o.old || 0, kid = o.kid || 0, ck = o.cheek ?? 1, W = (o.w || 1) * (fem ? .955 : 1), jw = 1 - ((o.jaw ?? .3) - .3) * .7 - .05 * fem, nw = (o.nose?.[0] ?? 1) * (fem ? .86 : 1) * (kid ? .8 : 1), np = (o.nose?.[1] ?? 1) * (fem ? .86 : 1) * (kid ? .62 : 1), lip = (o.lips ?? 1) * (fem ? 1.12 : 1);
  const T = curve([[40, 92.5, 75.5, 99, 2.15], [22, 94, 75, 98.5, 2.2], [8, 90.5, 73.5, 97, 2.25], [0, 88, 72, 95, 2.3], [-12, 87, 70.5, 92, 2.35], [-25, 87.5, 68, 87, 2.3], [-42, 90, 63.5, 79, 2.2], [-55, 91.5, 60 * jw, 71, 2.12], [-64, 91.5, 57.5 * jw, 67, 2.08], [-75, 90, 54.5 * jw, 63, 2.05], [-85, 88, 51 * jw, 60, 2.05], [-97, 87.5, 46 * jw, 58, 2.1], [-107, 85, 39 * jw, 56, 2.15], [-113, 78, 33 * jw, 55, 2.1], [-119, 64, 28, 55, 2], [-126, 48, 24, 55, 2]]);
  const nk = fem ? .85 : kid ? .82 : .95, N = curve([[-40, 44, 47, 70], [-70, 40, 48, 64], [-100, 34, 48.5, 58], [-114, 33, 49, 57], [-126, 36, 49.5, 58], [-139, 42.5 - 4.5 * fem - 4 * kid, 50.5, 59], [-156, 41, 52.5, 61], [-176, 41, 54, 62], [-205, 26, 40, 40]]);
  const JL = curve([[0, -111], [20, -110], [40, -103], [58, -89], [75, -71], [90, -56], [104, -50], [130, -56], [180, -66]]);
  const NP = curve([[14, 0], [7, 1.8], [0, 4.6], [-10, 9.6], [-20, 14.4], [-27, 17.6], [-33, 19.4], [-37, 18], [-40.5, 13], [-43.5, 6], [-46, 2], [-49, .4], [-53, 0]]), NW = curve([[14, 10], [4, 7.4], [-6, 7.4], [-18, 8.4], [-28, 9.4], [-35, 10], [-44, 9.5]]);
  const se = (a, b, n) => 1 / Math.pow(Math.pow(a, n) + Math.pow(b, n), 1 / n);
  const front = (y) => { let F, B, K, n; if (y > 40) { const s = clamp((y - 40) / 76), c = Math.pow(Math.max(0, 1 - s * s), .47); F = 92.5 * c; B = 75.5 * c; K = 99 * c; n = 2.15; } else { F = T(y, 0); B = T(y, 1); K = T(y, 2); n = T(y, 3); } return [F - 2 * fem * ss(-70, -110, y), B * W, K, n]; };
  const two = (x, y, cx, cy, sx, sy) => gs(y - cy, sy) * (gs(x - cx, sx) + gs(x + cx, sx));
  const one = (x, y, cx, cy, sx, sy) => gs(y - cy, sy) * gs(x - cx, sx);
  const EX = 31.2 * W * (kid ? 1.02 : 1), ER = 12 * (fem ? 1.03 : 1) * (kid ? 1.12 : 1), EY = kid ? -4 : 0;
  // forward displacement of the face at (x, y)
  const relief = (x, y) => {
    const a = Math.abs(x); let d = 0;
    d += (3.6 - 2.6 * fem - 2.8 * kid) * two(x, y, 24, 19, 19, 8) + (1.6 - fem) * one(x, y, 0, 16, 14, 8);           // brow ridge
    d -= 9.5 * two(x, y, EX, EY + 1, 17, 11.5) + 3.5 * two(x, y, 15, 3, 7, 9);                                         // sockets, inner corners
    d += np * NP(y) * Math.exp(-Math.pow(a / (NW(y) * nw), 1.9));                                                    // nose
    d += np * (5.2 * one(x, y, 0, -33.5, 7.2 * nw, 6.2) + 1.1 * two(x, y, 4.2 * nw, -34, 4 * nw, 5) + 9.6 * Math.exp(-Math.pow(Math.hypot((a - 13.2 * nw) / (5.6 * nw), (y + 37.4) / 5.6), 2.8)) - 1.3 * two(x, y, 11 * nw, -29.5, 3, 3) - 1.8 * two(x, y, 20.4 * nw, -36, 2.4, 6) - 9 * Math.exp(-Math.pow(Math.hypot((a - 7.2 * nw) / (3.7 * nw), (y + 43.4) / 2.4), 3)) + 1.4 * one(x, y, 0, -43.5, 2.6, 3));
    d += (3.4 * ck + 1) * two(x, y, 47, -14, 19, 13) - (2.6 - 2.2 * clamp(ck, 0, 1.4) + 2 * old) * two(x, y, 44, -46, 15, 14); // cheekbone, hollow
    d += 3.6 * one(x, y, 0, -58, 27, 19);                                                                             // mouth muzzle
    const nl = 18 + (-36 - y) * .52; d -= (.7 + 2.3 * old + .5 * (1 - kid)) * gs(a - nl, 3.0) * ss(-30, -38, y) * (1 - ss(-60, -74, y)); d += (.5 + 1.8 * old + .5 * ck) * gs(a - nl - 7, 6) * ss(-26, -38, y) * (1 - ss(-56, -72, y)); // fold beside the mouth
    d += -1.5 * one(x, y, 0, -49, 2.6, 6) + .9 * two(x, y, 4.6, -49, 2.2, 6);                                        // philtrum
    d += -4.4 * one(x, y, 0, -82, 20, 5.5) + (5.2 - 1.5 * fem) * one(x, y, 0, -98, 16, 11) - .8 * one(x, y, 0, -99, 2.5, 6) * (1 - fem); // chin
    d -= 2.2 * two(x, y, 62, 24, 14, 16);                                                                             // temples
    d -= old * (1.1 * (gs(y - 48 - .004 * x * x, 1.5) + gs(y - 58 - .003 * x * x, 1.5) + .8 * gs(y - 68, 1.6)) * (1 - ss(32, 50, a)) + 1.3 * two(x, y, 3.8, 20, 1.3, 6));  // forehead lines
    d -= old * 1.6 * gs(a - (20 + (-68 - y) * .22), 3) * ss(-66, -74, y) * (1 - ss(-88, -100, y));                   // marionette lines
    d += (1.2 * (o.tired || 0) + 1.5 * old) * two(x, y, EX, EY - 15, 13, 4) - (1.0 * (o.tired || 0) + 1.3 * old) * two(x, y, EX - 1, EY - 20.5, 14, 2.4); // eye bags
    d += .35 * noise(x * .12 + 9, y * .12) + .22 * noise(x * .31, y * .31 + 4);
    return d;
  };
  const S = { o, EX, EY, ER, W, fem, old, kid, lip, relief, two, one };
  S.radius = (th, y) => { // distance from the head's axis; th in radians, 0 = straight ahead
    const c = Math.cos(th), s = Math.abs(Math.sin(th)), [F, B, K, n] = front(y), face = se(s / Math.max(1e-3, B), Math.abs(c) / Math.max(1e-3, c > 0 ? F : K), c > 0 ? n : lerp(n, 2.1, .7)); if (y > -30) return face;
    const deg = Math.abs(th) / D, j = JL(deg), w = lerp(6, 26, ss(84, 118, deg)), k = ss(j - w, j + w * .7, y); if (k > .999) return face; const nr = se(s / (N(y, 1) * nk), Math.abs(c) / ((c > 0 ? N(y, 0) : N(y, 2)) * nk), 2); return lerp(nr, face, k);
  };
  S.point = (th, y, out) => { const r = S.radius(th, y), x = r * Math.sin(th), z = r * Math.cos(th), c = Math.cos(th); out[0] = x; out[1] = y; out[2] = z + (c > .02 && y > -112 ? relief(x, y) * ss(.02, .34, c) * ss(-112, -104, y) : 0); return out; };
  S.z = (x, y) => { const [F, B, , n] = front(y); return F * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / B), n)), 1 / n) + relief(x, y); };
  S.EZ = (() => { const [F, B, , n] = front(EY); return F * Math.pow(1 - Math.pow(EX / B, n), 1 / n) - 13.4 - 1.2 * old; })();
  return S;
}

// How a point moves for one expression. jw: how much of the jaw's swing it takes.
function move(S, x, y, z, e, k, jw) {
  const s = Math.sign(x) || 1, a = Math.abs(x), g = (cx, cy, sx, sy) => gs(a - cx, sx) * gs(y - cy, sy); let X = 0, Y = 0, Z = 0;
  if (e === 'up') { Y = 5.5 * g(28, 24, 24, 13); Z = .4 * g(28, 24, 24, 13); }
  else if (e === 'inner') { const i = g(11, 24, 11, 12); Y = 5 * i - 3.2 * g(42, 20, 13, 11); X = -s * 2.0 * i; Z = 1.2 * g(7, 22, 6, 8); }
  else if (e === 'smile') { const c = g(25, -63, 15, 13), h = g(36, -36, 17, 15); X = s * (5.2 * c + 1.5 * h); Y = 5.4 * c + 3.4 * h + 1.2 * g(31, -14, 15, 6); Z = -2.2 * c + 2.6 * h; }
  else if (e === 'frown') { const c = g(25, -65, 12, 12); Y = -5.4 * c + 1.6 * g(0, -90, 16, 9); X = -s * .8 * c; Z = .8 * g(0, -94, 15, 10); }
  else if (e === 'wide') { const c = g(24, -64, 17, 13); X = s * 5 * c; Z = -1.4 * c; }
  else if (e === 'jaw') { const w = jw ?? ss(-60, -75, y) * ss(8, 46, z) * (1 - ss(-113, -150, -Math.abs(y) < -113 ? y : -113)); if (w > 0) { const py = y + 8, pz = z - 10; Y = (py * Math.cos(JAW) - pz * Math.sin(JAW) - py) * w; Z = (py * Math.sin(JAW) + pz * Math.cos(JAW) - pz) * w; } X = -s * 1.6 * g(26, -62, 14, 14); }
  return [X * k, Y * k, Z * k];
}

const col = c => new THREE.Color(c);
export function headGeometry(o, { plain = false } = {}) {
  const S = sculpt(o), { EX, EY, ER, EZ, fem, old, kid } = S, pos = [], cl = [], uv = [], ix = [], tag = [], mv = []; // mv: [fn(e) -> delta]
  const skin = col(o.skin), red = col('#8e3524'), dark = col('#22120c'), brown = col('#4e2a1c'), lipc = col(o.skin).lerp(col(fem ? '#8f3a34' : '#7a3a30'), fem ? .52 : .40), hairc = col(o.hair), t = new THREE.Color(), pale = col('#d9b08c');
  const shade = (x, y, z, side = 0) => { // skin colour at a place on the face
    t.copy(skin); const f = ss(0, 30, z), a = Math.abs(x);
    t.lerp(red, f * (.17 * S.one(x, y, 0, -34, 15, 9) + .13 * S.two(x, y, 42, -22, 18, 15) + .06 * S.one(x, y, 0, -95, 18, 12)) + side * .14);
    t.lerp(brown, f * (.26 * S.two(x, y, EX, EY + 5, 16, 9) + (.12 + .5 * (o.tired || 0) + .1 * old) * S.two(x, y, EX - 2, EY - 11, 13, 5.5) + .22 * S.two(x, y, 18, EY - 1, 5, 6)) + .05 * f * ss(20, 60, y));
    t.lerp(pale, f * .07 * (S.one(x, y, 0, 45, 34, 18) + S.one(x, y, 0, -20, 5, 14)));
    if (z > 40 && y < -38 && y > -50) t.lerp(dark, .92 * Math.exp(-(Math.hypot((a - 7) / 3.2, (y + 43.8) / 2.1) ** 3)));
    if (o.stubble) { const m = beard(a, y, z); t.lerp(hairc, .34 * o.stubble * 2.4 * m * (.8 + .4 * noise(x * 1.1, y * 1.1))); }
    t.lerp(dark, .40 * ss(-108, -122, y) * (1 - ss(-128, -160, y)) * ss(-20, 40, z)); const m = 1 + .055 * noise(x * .09 + 3, y * .09 + z * .05) + .05 * noise(x * .35, y * .35 + z * .3) + .035 * noise(x * 1.3, y * 1.3 + z); t.multiplyScalar(m); return t;
  };
  const beard = (a, y, z) => ss(-34, -46, y - (a > 26 ? (a - 26) * .55 : 0)) * ss(-122, -108, y) * ss(5, 30, z) * (1 - .9 * gs(a, 15) * gs(y + 66, 11));
  const add = (x, y, z, c, u, v, f, g = 0) => { pos.push(x, y, z); cl.push(c.r, c.g, c.b); uv.push(u, v); mv.push(f); tag.push(g); return pos.length / 3 - 1; };
  // --- the skull, face and neck as one grid
  const TH = []; { let th = 0; while (th < 180) { TH.push(th); th += (th < 22 ? 1.5 : th < 50 ? 2.2 : th < 80 ? 3.8 : 6.4) * (plain ? 1.9 : 1); } } const cols = [...TH.slice(1).map(q => -q).reverse(), ...TH], Ys = []; for (let y = plain ? -127 : -205; y < -128; y += 7) Ys.push(y); for (let y = plain ? -113 : -126; y < 32; y += (y > -50 && y < -26 ? 1.7 : 2.8) * (plain ? 1.8 : 1)) Ys.push(y); for (let p = 0; p <= 1; p += plain ? .11 : .059) Ys.push(34 + (115.4 - 34) * Math.sin(p * Math.PI / 2)); Ys.push(115.98);
  const q = [0, 0, 0], NC = cols.length, eyeIn = (x, y) => ((Math.abs(x) - EX) / 21) ** 2 + ((y - EY - 1) / 14.4) ** 2 < 1, MW = 25 * Math.min(1, S.W * 1.02) * (fem ? .95 : 1) * (kid ? .84 : 1) * (o.mouth ?? 1), MY = -64, mouthIn = (x, y) => (x / 34) ** 2 + ((y - MY) / 20) ** 2 < 1;
  const inside = [];
  Ys.forEach((y, r) => cols.forEach((d, c) => { const th = d * D; S.point(th, y, q); const [x, , z] = q, k = shade(x, y, z); if (!plain) k.lerp(hairc, .86 * hairMask(o, th, y)); const zz = z, X = x; inside.push(z > 20 && (eyeIn(x, y) || mouthIn(x, y))); add(x, y, z, k, th * 4.2, y / 21, e => move(S, X, y, zz, e, 1), hairMask(o, th, y)); }));
  for (let r = 0; r < Ys.length - 1; r++) for (let c = 0; c < NC; c++) { const a = r * NC + c, b = r * NC + (c + 1) % NC, e = a + NC, f = b + NC; if (!(inside[a] && inside[b] && inside[e])) ix.push(a, b, e); if (!(inside[b] && inside[f] && inside[e])) ix.push(b, f, e); }
  // --- eyelids: rings from the lid's edge out to the brow and cheek
  const lidY = (u, up, E) => { const base = EY + 1.4 * u - .4, hu = (kid ? 6.2 : fem ? 5.7 : 5.0) - .9 * old, hl = 5.1 + (kid ? .6 : 0); const U = base + hu * (1 + .42 * (E.open || 0)) * Math.pow(1 - Math.pow(Math.abs(u - .06) / (u > .06 ? .94 : 1.06), 2.2), .82), L = base - (hl - 2.6 * (E.low || 0)) * Math.pow(1 - Math.pow(Math.abs(u), 2.1), .86); return up ? lerp(U, L + .35, E.close || 0) : L - .25 * (E.close || 0); };
  const NP = plain ? 26 : 44, NR = 13, lash = [];
  for (const s of [1, -1]) {
    const start = pos.length / 3, ring = (ph, j, E) => {
      const u = Math.cos(ph), up = Math.sin(ph) >= 0, tt = j < 2 ? 0 : (j - 1) / (NR - 1), mx = 14.2 * u * (kid ? 1.06 : 1), my = lidY(u, up, E), ox = 22.2 * Math.cos(ph), oy = 1 + 15.4 * Math.sin(ph) + EY, k = Math.pow(tt, 1.15), x = lerp(mx, ox, k), y = lerp(my, oy, k), lx = s * (EX + x), sp = R => { const w = R * R - x * x - (y - EY) ** 2; return w > 0 ? EZ + Math.sqrt(w) : EZ - Math.sqrt(-w) * 1.4; };
      let z; if (j === 0) z = sp(ER + .15); else { const A = sp(ER + (j === 1 ? 1.15 : 1.9)), Bz = S.z(lx, y), h = 2.4, m = clamp(.5 + .5 * (A - Bz) / h); z = j === 1 ? Math.max(A, EZ) : lerp(Bz, A, m) + h * m * (1 - m); if (up) z += -1.5 * gs(tt - .40 + .06 * u, .055) * Math.sqrt(Math.sin(ph)) + (.9 + 1.5 * old) * gs(tt - .56, .12) * Math.sin(ph); else z += -.45 * gs(tt - .30, .05) * -Math.sin(ph); if (j === NR) z = Bz + .06; }
      return [lx, y, z, tt];
    };
    for (let j = 0; j <= NR; j++) for (let i = 0; i < NP; i++) {
      const ph = i / NP * 2 * Math.PI, b = ring(ph, j, {}), [x, y, z, tt] = b, c = shade(x, y, z); if (j < 2) c.lerp(red, .35).lerp(dark, .12); else c.lerp(brown, .22 * (1 - ss(0, .7, tt))); if (Math.sin(ph) > 0) c.lerp(dark, .30 * gs(tt - .40, .07)); if (Math.cos(ph) < -.93 && j < 3) c.lerp(red, .5);
      add(x, y, z, c, x / 15, y / 21, e => { if (e === 'close' || e === 'open' || e === 'low') { const n = ring(ph, j, { [e]: 1 }); return [n[0] - x, n[1] - y, n[2] - z]; } const m = move(S, x, y, z, e, 1), w = ss(.05, .9, tt); return m.map(v => v * w); });
    }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NP; i++) { const a = start + j * NP + i, b = start + j * NP + (i + 1) % NP, c = a + NP, d = b + NP; s > 0 ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
    if (!plain) { const r = rng(3 + s); for (let i = 0; i < 64; i++) { const up = i < 44, ph = up ? lerp(.22, 2.9, (i + r()) / 44) : -lerp(.5, 2.5, (i - 44 + r()) / 20), L = (up ? 5.2 + 2.6 * fem : 2.6) * r(.75, 1.1), b = ring(ph, 1, {}), out = Math.cos(ph) * .55; lash.push({ ph, ring, b, d: [s * out * L * .7, up ? L * .42 : -L * .5, L * .82], s }); } }
  }
  // --- lips: rings from where they meet out to the skin, plus the dark inside of the mouth
  const MP = plain ? 36 : 56, MR = 17, ms = pos.length / 3, lipAt = (ph, j) => {
    const u = Math.cos(ph), up = Math.sin(ph) >= 0, sg = up ? 1 : -1, a = Math.abs(u), yc = MY - 1.0 * gs(u, .2) + .5 * gs(a - .4, .25) + .5 * a ** 4, tt = j / (MR - 1), tau = clamp(tt / .55), k = clamp((tt - .55) / .45), hv = up ? 7.4 * S.lip * Math.pow(1 - a ** 1.9, .85) * (1 - .17 * gs(u * MW, 2.6)) : 10 * S.lip * Math.pow(1 - a ** 2.1, .85), ed = 1 - a ** 3;
    let x = MW * u, y = yc + sg * hv * (up ? tau : Math.pow(tau, .92)); if (k > 0) { x = lerp(x, 36 * Math.cos(ph), k ** 1.15); y = lerp(y, MY + 22 * Math.sin(ph), k ** 1.15); }
    const pr = up ? lerp(-3.4, 2.9, ss(0, .22, tau)) + 1.6 * gs(tau - .55, .3) - 1.6 * ss(.7, 1, tau) : lerp(-3.4, 3.9, ss(0, .24, tau)) + 1.9 * gs(tau - .5, .3) - 4.6 * ss(.62, 1, tau), z = S.z(x, y) + (k > 0 ? 1.2 * (1 - k) ** 2 * ed * (up ? 1 : .2) + (j === MR - 1 ? .06 : 0) : pr * ed * S.lip - .6 * (1 - ed)); return [x, y, z, tt, tau, u, up];
  }, lipJ = (x, y, z, tt, u, up) => { const w = up ? .02 : 1 - .55 * a4(u); const f = ss(-60, -75, y) * ss(8, 46, z); return lerp(w, f, ss(.35, 1, tt)); }, a4 = u => u ** 4;
  for (let j = -3; j < MR; j++) for (let i = 0; i < MP; i++) { const ph = (i + .5) / MP * 2 * Math.PI, [x, y, z, tt, tau, u, up] = lipAt(ph, Math.max(0, j)), Zz = j < 0 ? z + [0, -20, -13, -5][-j === 3 ? 1 : -j === 2 ? 2 : 3] : z, X = j === -3 ? x * .5 : x, c = shade(x, y, z); if (j < 0) c.copy(dark).multiplyScalar(j === -1 ? 1.2 : .25); else { const m = 1 - ss(.50, .62, tt); c.lerp(lipc, .92 * m * (1 - .4 * a4(u))); c.multiplyScalar(1 + m * .10 * noise(x * 1.7, tau * 2)); c.lerp(dark, .55 * (1 - ss(0, .07, tt))); } const w = lipJ(x, y, z, Math.max(0, tt), u, up); add(X, y, Zz, c, x / 15, y / 21, e => { const m = move(S, x, y, z, e, 1, e === 'jaw' ? w : undefined); if (e === 'smile' && !plain) m[1] -= 1.2 * (1 - Math.abs(u)) * (tt < .5 ? 1 : 0); return m; }); }
  for (let j = 0; j < MR + 2; j++) for (let i = 0; i < MP; i++) { const a = ms + j * MP + i, b = ms + j * MP + (i + 1) % MP, c = a + MP, d = b + MP; ix.push(a, c, b, b, c, d); }
  // --- hairs drawn as thin blades that ride on the skin
  const r = rng(o.seed || 21), hx = (x, y, z, dx, dy, dz, w, c, f) => { const L = Math.hypot(dx, dy) || 1, nx = -dy / L * w, ny = dx / L * w, a = add(x - nx, y - ny, z, c, 0, 0, f, -1); add(x + nx, y + ny, z, c, 0, 0, f, -1); add(x + dx * .6 + nx * .6, y + dy * .6 + ny * .6, z + dz * .8, c, 0, 0, f, -1); add(x + dx, y + dy, z + dz, c, 0, 0, f, -1); ix.push(a, a + 1, a + 2, a, a + 2, a + 1, a, a + 2, a + 3, a, a + 3, a + 2); };
  if (!plain) {
    for (const l of lash) { const { ph, ring, b, d } = l; hx(b[0], b[1], b[2] + .1, ...d, .16, col('#0a0605'), e => { if (e === 'close' || e === 'open' || e === 'low') { const n = ring(ph, 1, { [e]: 1 }); return [n[0] - b[0], n[1] - b[1], n[2] - b[2]]; } return [0, 0, 0]; }); }
    const bw = (o.brow ?? 1) * .82, nb = Math.round(250 * bw + 90); for (const s of [1, -1]) for (let i = 0; i < nb; i++) { const u = r(); if (o.scar === 'brow' && s > 0 && u > .44 && u < .56) continue; const th = (4.6 * bw + 1.2) * (1 - .55 * u) * (u < .08 ? .6 : 1), x = s * (EX - 20 + 40 * u), y = EY + 15.8 + 5.4 * Math.sin(u * 2.5) - 3.4 * u * u + r(-.5, .5) * th * (fem ? .7 : 1), z = S.z(x, y) + .3, an = lerp(.95, .05, ss(0, .4, u)) - .35 * ss(.5, 1, u) + r(-.22, .22), L = r(4, 7.4) * (.75 + .25 * bw) * (u < .12 ? .8 : 1), c = col(o.browc || o.hair).lerp(dark, r(.1, .5)); const zz = z; hx(x, y, z, s * Math.cos(an) * L, Math.sin(an) * L, r(.2, 1.1) - .10 * L * u, .20, c, e => move(S, x, y, zz, e, 1)); }
    const m = o.moustache; if (m) for (let i = 0; i < (m === 'thick' ? 900 : 260); i++) { const s = r() > .5 ? 1 : -1, u = r() ** .9, x = s * (1.5 + u * (m === 'thick' ? 30 : 25)), y = -(m === 'thick' ? 47.5 : 53.2) - u * u * 7 - r(m === 'thick' ? 6 : 1.6) * (1 - .4 * u), z = S.z(x, y) + .8, L = r(6, 10) * (m === 'thick' ? 1.05 : .6), c = col(m === 'thick' ? '#6d675f' : o.hair).lerp(r() > .5 ? dark : col('#b9b4aa'), r(0, .5)); hx(x, y, z, s * L * (.35 + .6 * u), -L * (.75 - .35 * u), r(1.2, 2.6), .24, c, e => move(S, x, y, z, e, 1, e === 'jaw' ? 0 : undefined)); }
    if (o.stubble) for (let i = 0, n = 0; n < 1500 * o.stubble * 2.6 && i < 30000; i++) { const x = r(-58, 58), y = r(-112, -40), z = S.z(x, y); if (!(z > 5) || r() > beard(Math.abs(x), y, z) || mouthLip(x, y)) continue; n++; hx(x, y, z + .05, r(-.6, .6), -r(.7, 1.6), r(.3, .7), .11, col(o.hair).lerp(skin, r(.1, .35)), e => move(S, x, y, z, e, 1)); }
  }
  function mouthLip(x, y) { return Math.abs(x) < MW + 2 && y < MY + 9 && y > MY - 10.5; }
  // --- pack it up in metres
  const n = pos.length / 3, P = new Float32Array(pos.length), g = new THREE.BufferGeometry(); for (let i = 0; i < pos.length; i++) P[i] = pos[i] / 1000; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  // where a ring sits on the grid, borrow the smooth surface's own normal so no seam shows
  const nn = g.attributes.normal, fixN = i => { const x = pos[i * 3], y = pos[i * 3 + 1], h = .6, a = -(S.z(x + h, y) - S.z(x - h, y)) / (2 * h), b = -(S.z(x, y + h) - S.z(x, y - h)) / (2 * h), l = Math.hypot(a, b, 1); nn.setXYZ(i, a / l, b / l, 1 / l); }; const e0 = Ys.length * NC; for (const k of [0, 1]) for (let i = 0; i < NP; i++) fixN(e0 + k * (NR + 1) * NP + NR * NP + i); for (let i = 0; i < MP; i++) fixN(ms + (MR + 2) * MP + i); inside.forEach((q, i) => { if (q) fixN(i); });
  for (let i = 0; i < n; i++) if (tag[i] === -1) fixN(i);
  g.morphAttributes.position = MORPHS.map(e => { const A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const m = mv[i](e); if (m[0] || m[1] || m[2]) { A[i * 3] = m[0] / 1000; A[i * 3 + 1] = m[1] / 1000; A[i * 3 + 2] = m[2] / 1000; } } return new THREE.BufferAttribute(A, 3); }); g.morphTargetsRelative = true;
  g.userData = { S, NC, rows: Ys.length, hair: tag.slice(0, e0), z: (x, y) => S.z(x * 1000, y * 1000) / 1000 }; return g;
}

// Where hair grows: 1 on the scalp, 0 on the face. th in radians from straight ahead.
export function hairMask(o, th, y) {
  const a = Math.abs(th) / D, wo = o.woman, top = { slick: 66, crop: 58, bun: 58, curls: 52 }[o.hairdo] ?? 55, rec = { slick: 16, crop: 12 }[o.hairdo] || 0;
  let l; if (a < 34) l = top + rec * gs(a - 24, 11) - (o.hairdo === 'curls' ? 3 * Math.sin(a * .35) : 0); else if (a < 62) l = lerp(top + rec * .45, 24, ss(34, 62, a)); else if (a < 80) l = lerp(24, wo ? -8 : -20, ss(62, 78, a)); else if (a < 104) l = lerp(wo ? -8 : -20, 22, ss(80, 87, a)) - 4; else l = lerp(18, -72 - (wo ? 12 : 0) - (o.hairdo === 'curls' ? 8 : 0), ss(104, 128, a));
  return ss(-3.5, 3.5, y - l + 1.8 * noise(a * .16, 3));
}

// ---- Skin that lets a little light through -----------------------------------
const pores = () => pores.t ??= tex(256, 256, (g, w, h) => { const r = rng(5); g.fillStyle = '#909090'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = r(w), y = r(h), s = r(.7, 2.1), k = r(.10, .38); for (const [ox, oy] of [[0, 0], [w, 0], [0, h], [-w, 0], [0, -h]]) { g.fillStyle = `rgba(20,20,20,${k})`; g.beginPath(); g.ellipse(x + ox, y + oy, s, s * r(.6, 1), r(3), 0, 7); g.fill(); } } g.strokeStyle = 'rgba(30,30,30,.16)'; g.lineWidth = 1; for (let i = 0; i < 240; i++) { const x = r(w), y = r(h), a = r(6.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke(); } }, { data: true });
export function skinMaterial(p = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', vertexColors: true, roughness: .5, bumpMap: pores(), bumpScale: .8, specularIntensity: .8, ...p });
  m.onBeforeCompile = s => { // sample colour and normal inside the triangle, or edges sparkle
    s.vertexShader = s.vertexShader.replace('#include <color_pars_vertex>', 'centroid out vec3 vColor;').replace('#include <normal_pars_vertex>', 'centroid out vec3 vNormal;').replace('varying vec3 vViewPosition;', 'centroid out vec3 vViewPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <color_pars_fragment>', 'centroid in vec3 vColor;').replace('#include <normal_pars_fragment>', 'centroid in vec3 vNormal;').replace('varying vec3 vViewPosition;', 'centroid in vec3 vViewPosition;'); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;', 'float nlRaw = dot( geometryNormal, directLight.direction ); float dotNL = saturate( nlRaw );\n\tvec3 wrapK = vec3( .15, .075, .05 );\n\tvec3 irradiance = saturate( ( vec3( nlRaw ) + wrapK ) / ( 1. + wrapK ) ) * directLight.color;').replace('reflectedLight.directSpecular += irradiance * BRDF_GGX', 'reflectedLight.directSpecular += dotNL * directLight.color * BRDF_GGX')).replace('#include <opaque_fragment>', 'outgoingLight = min( outgoingLight, vec3( 1.5 ) );\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'skin'; return m;
}

// ---- Eyes --------------------------------------------------------------------
const irisTex = c => tex(512, 512, (g, w) => { // a front view of the eyeball: white, veins, iris, pupil
  const r = rng(9), C = w / 2; let q = g.createRadialGradient(C, C, 0, C, C, C); q.addColorStop(0, '#e6ddd2'); q.addColorStop(.55, '#dcd0c4'); q.addColorStop(.8, '#c9a99a'); q.addColorStop(1, '#a8705f'); g.fillStyle = q; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 46; i++) { let a = r(6.28), d = C * r(.86, 1), x, y; g.strokeStyle = `rgba(158,44,34,${r(.12, .42)})`; g.lineWidth = r(.7, 2); g.beginPath(); g.moveTo(C + Math.cos(a) * d, C + Math.sin(a) * d); while (d > C * r(.42, .62)) { d -= r(6, 14); a += r(-.07, .07); g.lineTo(C + Math.cos(a) * d, C + Math.sin(a) * d); } g.stroke(); }
  const R = C * .345, base = new THREE.Color(c); q = g.createRadialGradient(C, C, R * .2, C, C, R * 1.08); const cs = k => '#' + base.clone().multiplyScalar(k).getHexString(); q.addColorStop(0, cs(.9)); q.addColorStop(.55, cs(1.5)); q.addColorStop(.86, cs(.7)); q.addColorStop(.95, '#120a07'); q.addColorStop(1, 'rgba(30,18,14,0)'); g.fillStyle = q; g.beginPath(); g.arc(C, C, R * 1.08, 0, 7); g.fill();
  for (let i = 0; i < 260; i++) { const a = r(6.28), k = r(); g.strokeStyle = k > .5 ? `rgba(214,160,96,${r(.05, .26)})` : `rgba(10,5,3,${r(.1, .4)})`; g.lineWidth = r(.6, 2); g.beginPath(); g.moveTo(C + Math.cos(a) * R * .36, C + Math.sin(a) * R * .36); g.lineTo(C + Math.cos(a + r(-.06, .06)) * R * r(.7, .96), C + Math.sin(a) * R * r(.7, .96)); g.stroke(); }
  g.fillStyle = '#040202'; g.beginPath(); g.arc(C, C, R * .40, 0, 7); g.fill();
});
const irisC = {};
export function eyeball(R, iris) { // R in metres; looks along +z
  const e = new G(), geo = new THREE.SphereGeometry(R, 40, 28), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R, a = Math.acos(clamp(z, -1, 1)) / (Math.PI * .5), l = Math.hypot(x, y) || 1, k = Math.min(1, a) * .5; uv.setXY(i, .5 + x / l * k, .5 + y / l * k); }
  const m = irisC[iris] ??= new THREE.MeshPhysicalMaterial({ map: irisTex(iris), roughness: .16, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2.2 }), b = mesh(geo, m); b.castShadow = false;
  e.add(b); return e;
}

// ---- Ears --------------------------------------------------------------------
export function ear(skin) {
  const A = 30, Rr = 15, pos = [], cl = [], ix = [], c0 = col(skin), red = col('#8a3a2c'), dark = col('#2a130c'), t = new THREE.Color();
  for (let j = 0; j <= Rr; j++) for (let i = 0; i < A; i++) { const p = i / A * 2 * Math.PI, r = j / Rr, cy = Math.sin(p), cx = Math.cos(p), w = 16.5 * (1 + .10 * cy) * (cx < 0 ? .72 : 1), h = cy > 0 ? 31 : 30 * (1 - .10 * gs(cx, .5)), x = cx * w * r * (cy < -.4 ? .82 : 1), y = cy * h * r; let z = 1 + 5 * (cx > -.2 ? 1 : .3) * r * r; const rim = ss(-.75, -.25, cy + .25 * cx) * (cx > -.55 || cy > .2 ? 1 : .2); z += 4.6 * gs(r - .93, .075) * rim - 2.6 * gs(r - .78, .08) * rim + 3.0 * gs(r - .60, .11) * ss(-.5, .1, cx + .3) * ss(-.7, -.2, cy) - 8 * gs(Math.hypot(x + 3, (y + 4) * .72), 7.5) + 5 * gs(Math.hypot(x + 9, (y + 5) * .8), 3.4); if (j === Rr) z -= 4; pos.push(x / 1000, y / 1000, z / 1000); t.copy(c0).lerp(red, .16 + .16 * r).lerp(dark, .5 * gs(Math.hypot(x + 3, (y + 4) * .72), 6) + .25 * gs(r - .78, .06) * rim); cl.push(t.r, t.g, t.b); }
  for (let j = 0; j < Rr; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A, c = a + A, d = b + A; ix.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((v, i) => i % 3 === 2 ? [] : [v * 50]), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

// ---- Hair: thousands of flat strands, combed by a small set of rules -----------
const hairMat = () => { if (hairMat.m) return hairMat.m; const m = hairMat.m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .0, side: THREE.DoubleSide, envMapIntensity: .5 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = min( outgoingLight, vec3( .16 ) + diffuseColor.rgb * 1.1 );\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'hair'; return m; }; // no white dots where the sun hits a curl
export function hairStrands(hg, o) {
  const { S, NC, rows, hair } = hg.userData, P = hg.attributes.position, N = hg.attributes.normal, st = o.hairdo, r = rng(o.seed || 12), cells = [], cum = []; let sum = 0; const A = V(), B = V(), C = V();
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < NC; i++) { const a = j * NC + i, b = j * NC + (i + 1) % NC, c = a + NC; if (hair[a] < .5 || hair[b] < .5 || hair[c] < .5) continue; A.fromBufferAttribute(P, a); B.fromBufferAttribute(P, b).sub(A); C.fromBufferAttribute(P, c).sub(A); sum += B.cross(C).length(); cells.push([a, b, c, c + (b - a)]); cum.push(sum); }
  const K = { short: { n: 2700, L: [34, 52], w: 1.5, seg: 5 }, curls: { n: 2500, L: [30, 50], w: 1.55, seg: 6 }, slick: { n: 2400, L: [60, 95], w: 1.45, seg: 5 }, crop: { n: 4600, L: [9, 16], w: .72, seg: 1 }, bun: { n: 2300, L: [90, 170], w: 1.6, seg: 8 } }[st] || { n: 5000, L: [40, 60], w: .85, seg: 7 };
  const seg = K.seg, n = K.n, pos = new Float32Array(n * (seg + 1) * 6), nor = new Float32Array(pos.length), cl = new Float32Array(pos.length), ix = new Uint32Array(n * seg * 6), base = col(o.hair), gray = col('#c4bfb4'), tc = new THREE.Color(); let vi = 0, ii = 0; const p = V(), d = V(), q = V(), nm = V(), side = V(), up = V(0, 1, 0), t = V(), root = V();
  const lid = { slick: 5, bun: 5, short: 13, crop: 20, curls: 60 }[st] ?? 13, clear = (v, k) => { const th = Math.atan2(v.x, v.z), y = v.y * 1000; if (y > 113) { v.y = Math.min(v.y, (116 + lid) / 1000); return; } const R = (S.radius(th, Math.max(-200, y)) + k) / 1000, h = Math.hypot(v.x, v.z), M = R + lid / 1000 * (1 + 2 * ss(85, 112, y)); if (h < R) { v.x *= R / h; v.z *= R / h; } else if (h > M && y > -60) { const q = lerp(1, M / h, .6); v.x *= q; v.z *= q; } };
  const bun = V(0, -.005, -.118);
  for (let s = 0; s < n; s++) {
    const w = r(sum); let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < w ? lo = m + 1 : hi = m; } const [a, b, c, e] = cells[lo], u = r(), v = r();
    A.fromBufferAttribute(P, a).lerp(B.fromBufferAttribute(P, b), u); C.fromBufferAttribute(P, c).lerp(t.fromBufferAttribute(P, e < P.count ? e : c), u); p.copy(A).lerp(C, v); root.copy(p); nm.fromBufferAttribute(N, a).lerp(B.fromBufferAttribute(N, c), v).normalize(); if (nm.dot(t.copy(p).setY(p.y - 0)) < 0) nm.negate();
    const x = p.x * 1000, y = p.y * 1000, z = p.z * 1000, topk = ss(35, 75, y), sideK = ss(45, 68, Math.abs(x)); let L = r(K.L[0], K.L[1]), lift = .35, g = .02, cr = 0, cs = 1;
    const wv = noise(x * .055 + 7, z * .055) * 1.6, cl2 = noise(x * .07 + 31, z * .07 + 5) * 1.4;
    // which way the hair is combed at a place on the head
    const comb = (v, o2) => { const X = v.x * 1000, Y = v.y * 1000, Zz = v.z * 1000, tk = ss(35, 80, Y); if (st === 'slick') return o2.set(X * .004, -.25 * (1 - tk), -1); if (st === 'bun') { const sx = x >= 0 ? 1 : -1; return Zz > -20 ? o2.set(sx * .75 * tk, -.55 * (1 - .5 * tk), -.9) : o2.copy(bun).sub(v).normalize(); } return o2.set(lerp(X * .004, -.45 + wv, tk), lerp(-1.1, -.15, tk), lerp(-.25, .85 + cl2, tk)); };
    if (st === 'curls') { d.copy(nm).multiplyScalar(.9).add(t.set(r(-.5, .5), r(-.2, .4), r(-.4, .5))); lift = 1; cr = r(3.4, 5.6); cs = r(1.3, 2.2); L *= lerp(.55, 1, topk) * (y < 0 ? .7 : 1); g = .07; }
    else if (st === 'crop') { d.copy(nm).multiplyScalar(.55).add(t.set(x * .002, -.35 * (1 - topk) + .1, topk * .5 - .2)); lift = .5; L *= lerp(.6, 1.2, topk); }
    else { comb(p, d); if (st === 'bun') { L = Math.max(60, p.distanceTo(bun) * 1150); lift = .05; } else if (st === 'slick') { L *= y < 20 ? .6 : 1; lift = .07; } else { L *= lerp(.36, 1, topk) * r(.55, 1.15); lift = lerp(.10, .5, topk) + .2 * wv * topk; } }
    d.addScaledVector(nm, -d.dot(nm)).normalize().addScaledVector(nm, lift).add(t.set(r(-.12, .12), r(-.12, .12), r(-.12, .12))).normalize(); if (st === 'curls') { side.copy(d).cross(up).normalize(); }
    const step = L / seg / 1000, f0 = r(6.28), ax = V(), bx = V(); if (cr) { ax.set(r(-1, 1), r(-1, 1), r(-1, 1)).cross(d).normalize(); bx.copy(d).cross(ax); }
    const gr = st === 'crop' ? r(.25, .85) * (r() > .35 ? 1 : .2) + (sideK ? .25 * sideK : 0) : st === 'bun' ? (r() > .93 ? .4 : .03) * (Math.abs(x) < 30 && z > 0 ? 1.4 : .5) : 0; tc.copy(base).lerp(gray, clamp(gr)).multiplyScalar(r(.65, 1.35)); const wd = K.w / 1000 * r(.7, 1.25), first = vi / 3;
    for (let k = 0; k <= seg; k++) {
      q.copy(p); if (cr) { const an = f0 + k / seg * cs * 6.28, R = cr / 1000 * ss(0, .35, k / seg); q.addScaledVector(ax, Math.cos(an) * R).addScaledVector(bx, Math.sin(an) * R); } clear(q, st === 'slick' || st === 'bun' ? 1.2 + r(1.6) : 1.6);
      side.copy(d).cross(nm).normalize().multiplyScalar(wd * (1 - .75 * (k / seg) ** 2)); t.copy(q).setY(q.y * .8).normalize().lerp(nm, .35).addScaledVector(side, r(-90, 90)).normalize(); const sh = .45 + .55 * ss(0, .5, k / seg);
      for (const m of [-1, 1]) { pos[vi] = q.x + side.x * m; pos[vi + 1] = q.y + side.y * m; pos[vi + 2] = q.z + side.z * m; nor[vi] = t.x; nor[vi + 1] = t.y; nor[vi + 2] = t.z; cl[vi] = tc.r * sh; cl[vi + 1] = tc.g * sh; cl[vi + 2] = tc.b * sh; vi += 3; }
      if (k < seg) { const i = first + k * 2; ix[ii++] = i; ix[ii++] = i + 1; ix[ii++] = i + 2; ix[ii++] = i + 1; ix[ii++] = i + 3; ix[ii++] = i + 2; }
      p.addScaledVector(d, step); if (cr) d.y -= g; else if (st !== 'crop') { const c = V(p.x, p.y - .018, p.z + .004).normalize(); comb(p, t).normalize(); if (st === 'bun' && k > seg * .55) t.copy(bun).sub(p).normalize(); t.addScaledVector(c, -t.dot(c)).normalize(); d.lerp(t, st === 'short' ? .30 : .5); d.addScaledVector(c, -(d.dot(c) + (st === 'short' ? .04 + .25 * k / seg : .05)) * .6).normalize(); if (st === 'bun' && p.distanceTo(bun) < .016) p.lerp(bun, .3); } clear(p, 1.4);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); const out = new G(), m = mesh(g, hairMat()); m.castShadow = false; m.receiveShadow = true; out.add(m); // the head itself throws the shadow
  if (st === 'bun') { const pts = [], bn = 800, bp = new Float32Array(bn * 12 * 3), bq = new Float32Array(bp.length), bc = new Float32Array(bp.length), bi = []; let k = 0; for (let s = 0; s < bn; s++) { const R = .030 * Math.sqrt(r(.5, 1)), a0 = r(6.28), tl = r(-.7, .7), th = r(-.9, .9); tc.copy(base).lerp(gray, r() > .85 ? .45 : .03).multiplyScalar(r(.6, 1.35)); for (let j = 0; j < 6; j++) { const a = a0 + j * .26, x = Math.cos(a) * R * Math.cos(tl), y = Math.sin(a) * R, z = Math.sin(tl + th * .3) * .020 + Math.cos(a) * R * .15; for (const m of [-1, 1]) { const w = m * .0007; bp[k] = bun.x + x * (1 + w * 30); bp[k + 1] = bun.y + y * (1 + w * 30); bp[k + 2] = bun.z - .008 + z * .9 + w; const l = Math.hypot(x, y, z * 1.2) || 1; bq[k] = x / l; bq[k + 1] = y / l; bq[k + 2] = z * 1.2 / l; bc[k] = tc.r; bc[k + 1] = tc.g; bc[k + 2] = tc.b; k += 3; } if (j < 5) { const i = s * 12 + j * 2; bi.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); } } } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(bp, 3)); h.setAttribute('normal', new THREE.BufferAttribute(bq, 3)); h.setAttribute('color', new THREE.BufferAttribute(bc, 3)); h.setIndex(bi); out.add(mesh(h, hairMat()), ball(.027, new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(.6), roughness: .8 }), bun.x, bun.y, bun.z - .006, 1, 1, .75)); }
  return out;
}

// ---- Teeth -------------------------------------------------------------------
const tooth = () => tooth.g ??= (() => { const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = (v, k) => Math.sign(v) * Math.abs(v) ** k; p.setXYZ(i, f(p.getX(i), .3), f(p.getY(i), .5), f(p.getZ(i), .7)); } g.computeVertexNormals(); return g; })();
function teeth(up) { const g = new G(), m = teeth.m ??= new THREE.MeshPhysicalMaterial({ color: '#b3a78f', roughness: .4, clearcoat: .3 }), gum = teeth.g ??= new THREE.MeshPhysicalMaterial({ color: '#7d3331', roughness: .35, clearcoat: .6 }), W = up ? [4.3, 3.4, 3.9, 3.6, 3.6] : [2.7, 3.0, 3.5, 3.5, 3.6]; for (const s of [1, -1]) { let a = 0; W.forEach((w, i) => { const R = 24, th = (a + w) / R; a += w * 2; const h = (up ? [9.5, 8.6, 9.6, 8, 7.5] : [8, 8, 8.8, 7.6, 7])[i], b = mesh(tooth(), m, s * Math.sin(th) * R / 1000, (up ? -1 : 1) * h * .3 / 1000, (Math.cos(th) * R * 1.12) / 1000, 0, s * th, 0); b.scale.set(w * 1.07 / 1000, h * .62 / 1000, 2.6 / 1000); b.castShadow = false; g.add(b); }); } const gm = mesh(new THREE.TorusGeometry(.0245, .0042, 8, 30, Math.PI * .8), gum, 0, up ? .0045 : -.0045, -.001, Math.PI / 2, 0, -Math.PI * .4 + Math.PI / 2 - Math.PI / 2); gm.rotation.set(-Math.PI / 2, 0, 0); gm.rotation.set(Math.PI / 2, 0, Math.PI * .1); gm.scale.y = 1.12; gm.castShadow = false; g.add(gm); return g; }

// ---- The whole head, with a face that can act ----------------------------------
export function buildHead(o) {
  const g = new G(), hg = headGeometry(o), S = hg.userData.S, sm = skinMaterial(), H = new THREE.SkinnedMesh(hg, sm), F = { eyes: [] }, mm = v => v / 1000; H.castShadow = H.receiveShadow = true; H.morphTargetInfluences = MORPHS.map(() => 0); H.frustumCulled = false; g.add(H);
  { const n = hg.attributes.position.count, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const y = hg.attributes.position.getY(i) * 1000, k = Math.round(255 * (ss(-100, -172, y))); si[i * 4 + 1] = 1; sw[i * 4] = 255 - k; sw[i * 4 + 1] = k; } hg.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); hg.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); } // the throat stays with the collar when the head turns
  g.userData.bind = J => { let r = J.head; while (r.parent) r = r.parent; r.updateMatrixWorld(true); H.bind(new THREE.Skeleton([J.head, J.neck]), H.matrixWorld); }; Object.assign(g.userData, { hg, S });
  for (const s of [1, -1]) { const e = eyeball(mm(S.ER), o.iris); e.position.set(s * mm(S.EX), mm(S.EY), mm(S.EZ)); g.add(e); F.eyes.push(e); const er = mesh(ear(o.skin), sm); er.position.set(s * mm(S.radius(Math.PI / 2 + .12, 0) + 2), mm(-1), mm(-14)); er.rotation.set(-.10, s * (Math.PI / 2 - .38), s * -.10, 'YXZ'); er.scale.set(s, 1, 1).multiplyScalar(S.kid ? .92 : S.fem ? .9 : 1); g.add(er); }
  const tu = teeth(1), jawG = at(new G(), 0, mm(-8), mm(10)), tl = teeth(0), tz = mm(S.z(0, -64) - 36.2); tu.position.set(0, mm(-59), tz); tl.position.set(0, mm(-73.5 + 8), tz - mm(13)); jawG.add(tl); g.add(tu, jawG);
  { const throat = mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: '#260a08', roughness: .5, side: THREE.BackSide, envMapIntensity: .1 }), 0, mm(-72), tz + .002); throat.scale.set(.027, .030, .021); throat.castShadow = throat.receiveShadow = false; g.add(throat); } // the back of the mouth
  if (o.hairdo) g.add(hairStrands(hg, o));
  const zz = hg.userData.z, front = F.front = (x, y) => zz(x, y);
  if (o.mole) { const x = .037, y = -.024; g.add(ball(.0021, new THREE.MeshStandardMaterial({ color: '#1c0d08', roughness: .55 }), x, y, front(x, y) + .0002, 1, 1.05, .6)); }
  if (o.scar) { const pts = o.scar === 'head' ? [[.026, .070], [.029, .060], [.0335, .051], [.032, .041]] : [[.0255, .034], [.030, .0245], [.0335, .0145]], sc = new THREE.MeshPhysicalMaterial({ color: o.scar === 'head' ? '#6b332a' : '#c9977b', roughness: .35, clearcoat: .4 }), t = tube(pts.map(([x, y]) => V(x, y, front(x, y) + .0002)), o.scar === 'head' ? .0017 : .0019, sc, 24, 6); g.add(t); if (o.scar === 'head') for (const [x, y] of [[.0275, .066], [.031, .0555], [.0335, .046]]) { const q = tube([V(x - .005, y + .001, front(x - .005, y) + .0003), V(x, y, front(x, y) + .0013), V(x + .005, y - .001, front(x + .005, y) + .0003)], .0006, sc, 8, 5); g.add(q); } }
  if (o.bindi) g.add(ball(.0038, new THREE.MeshStandardMaterial({ color: '#7a0f1e', roughness: .4 }), 0, .0235, front(0, .0235) + .0004, 1, 1, .3));
  F.tears = new G(); const wet = new THREE.MeshPhysicalMaterial({ color: '#e8f2f5', roughness: .02, transparent: true, opacity: .16, clearcoat: 1, envMapIntensity: 1.2 }); for (const s of [1, -1]) { const pts = [-.0125, -.028, -.044, -.060, -.072].map((y, i) => { const x = s * (.031 + [0, .002, .0045, .004, .001][i]); return V(x, y, front(x, y) + .0003); }); const a = tube(pts, .0008, wet, 26, 6), b = ball(.0017, wet, pts[4].x, pts[4].y, pts[4].z, 1, 1.4, .8); a.castShadow = b.castShadow = false; F.tears.add(a, b); } g.add(F.tears);
  const I = H.morphTargetInfluences, k = Object.fromEntries(MORPHS.map((n, i) => [n, i]));
  F.apply = (f, blink = 0) => {
    const lid = f.lid * (1 - blink); I[k.close] = clamp((.72 - lid) / .72); I[k.open] = clamp((lid - .72) / .3, 0, 1.15); I[k.low] = clamp((f.low - .5) * 1.6, -.4, 1); I[k.up] = clamp(f.brow, -.9, 1.25); I[k.inner] = clamp(f.tilt, -.9, 1.1); I[k.smile] = clamp(f.c, 0, 1.6); I[k.frown] = clamp(-f.c * 1.5, 0, 1.2); I[k.jaw] = clamp(f.o, 0, 1.45); I[k.wide] = clamp((f.w - 1) * 2.4, -.7, 1.3); jawG.rotation.x = -(-JAW) * I[k.jaw]; F.tears.visible = !!f.tears;
  };
  F.apply({ brow: 0, tilt: 0, lid: .72, low: .5, c: 0, o: 0, w: 1 }); g.userData.F = F; return g;
}
