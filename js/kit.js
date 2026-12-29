// Shared helpers: canvas textures, materials, small mesh builders.
import * as THREE from 'three';

// Soft shadow edges from five scattered samples. The film grain hides the scatter, and it costs a fifth of the stock version.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );', `vec2 rn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) * vec2( 1., 7. ) ) * 2. - 1.; rn = normalize( rn + .001 ) / shadowMapSize; mat2 rm = mat2( rn.x, rn.y, - rn.y, rn.x ); shadow = .2 * ( texture2DCompare( shadowMap, shadowCoord.xy + rm * vec2( 0.822, 0.000 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + rm * vec2( -1.050, 0.962 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + rm * vec2( 0.161, -1.831 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + rm * vec2( 1.324, 1.726 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + rm * vec2( -2.429, -0.430 ), shadowCoord.z ) );`);

export const D = Math.PI / 180;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const G = THREE.Group;

// A small seeded random, so every visit builds the same world.
export function rng(seed = 7) {
  let s = seed >>> 0;
  return (a = 1, b) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return b === undefined ? r * a : a + r * (b - a);
  };
}

export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
export function tex(w, h, draw, { rx = 1, ry = 1, data = false } = {}) {
  const t = new THREE.CanvasTexture(canvas(w, h, draw));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function rep(t, rx, ry) { const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; }

const cache = {};
const once = (k, f) => (cache[k] ??= f());

// Thumb-pressed clay: soft blotches plus fine grain, used as a bump map.
export const clayBump = () => once('clay', () => tex(256, 256, (g, w, h) => {
  const r = rng(3);
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const x = r(w), y = r(h), s = r(6, 34), up = r() > .5;
    for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s);
      gr.addColorStop(0, up ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.10)');
      gr.addColorStop(1, 'rgba(128,128,128,0)');
      g.fillStyle = gr; g.fillRect(x + ox - s, y + oy - s, s * 2, s * 2);
    }
  }
  const d = g.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) { const n = r(-10, 10); d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  g.putImageData(d, 0, 0);
}, { data: true, rx: 2, ry: 2 }));

export const knitBump = () => once('knit', () => tex(64, 64, (g, w, h) => {
  g.fillStyle = '#333'; g.fillRect(0, 0, w, h);
  g.lineCap = 'round'; g.lineWidth = 11;
  for (let y = -16; y < h + 16; y += 16) for (let x = 0; x < w; x += 32) {
    const gr = g.createLinearGradient(x, y, x, y + 22); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#777');
    g.strokeStyle = gr;
    g.beginPath(); g.moveTo(x + 5, y); g.lineTo(x + 14, y + 14); g.moveTo(x + 27, y); g.lineTo(x + 18, y + 14); g.stroke();
  }
}, { data: true, rx: 14, ry: 9 }));

export const weaveBump = () => once('weave', () => tex(64, 64, (g, w, h) => {
  g.fillStyle = '#777'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 64; i += 4) { g.fillStyle = i % 8 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.3)'; g.fillRect(i, 0, 2, h); g.fillRect(0, i, w, 2); }
}, { data: true, rx: 22, ry: 22 }));

export const woodTex = (base = '#5a3a24', dark = '#2c1a10') => once('wood' + base, () => tex(256, 512, (g, w, h) => {
  const r = rng(11);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.globalAlpha = .22; g.strokeStyle = dark;
  for (let i = 0; i < 90; i++) {
    const x = r(w), a = r(3, 14); g.lineWidth = r(.6, 3.4);
    g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y / 70 + i) * a, y);
    g.stroke();
  }
  g.globalAlpha = 1;
}));

// Faded damask: one ogee motif, drawn in two tones of bottle green.
export const damaskTex = () => once('damask', () => tex(256, 384, (g, w, h) => {
  g.fillStyle = '#52695a'; g.fillRect(0, 0, w, h);
  const motif = (cx, cy, k) => {
    g.save(); g.translate(cx, cy); g.scale(k, k);
    for (const m of [1, -1]) {
      g.save(); g.scale(m, 1);
      g.beginPath(); g.moveTo(0, -86); g.bezierCurveTo(58, -58, 66, -8, 0, 22); g.bezierCurveTo(28, -8, 24, -44, 0, -60); g.fill();
      g.beginPath(); g.moveTo(4, 30); g.bezierCurveTo(44, 8, 76, 34, 52, 66); g.bezierCurveTo(56, 40, 34, 34, 4, 48); g.fill();
      g.beginPath(); g.moveTo(3, 56); g.bezierCurveTo(26, 60, 26, 84, 3, 96); g.fill();
      g.beginPath(); g.ellipse(70, -44, 8, 15, .5, 0, 7); g.fill();
      g.restore();
    }
    g.beginPath(); g.ellipse(0, -26, 8, 17, 0, 0, 7); g.fill();
    g.restore();
  };
  g.fillStyle = '#748970';
  motif(w / 2, h / 2, 1);
  for (const x of [0, w]) for (const y of [0, h]) motif(x, y, 1);
  const r = rng(5);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(48,40,20,${r(.02, .07)})`; g.beginPath(); g.ellipse(r(w), r(h), r(10, 50), r(8, 40), 0, 0, 7); g.fill(); }
}));

export const carpetTex = () => once('carpet', () => tex(256, 256, (g, w, h) => {
  g.fillStyle = '#7c1f22'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#a8492f'; g.lineWidth = 5;
  for (const [x, y] of [[64, 64], [192, 192]]) { g.strokeRect(x - 34, y - 34, 68, 68); g.beginPath(); g.moveTo(x, y - 52); g.lineTo(x + 52, y); g.lineTo(x, y + 52); g.lineTo(x - 52, y); g.closePath(); g.stroke(); }
  g.fillStyle = '#c08a45'; for (const [x, y] of [[192, 64], [64, 192]]) { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
  const r = rng(9); for (let i = 0; i < 5000; i++) { g.fillStyle = r() > .5 ? 'rgba(0,0,0,.12)' : 'rgba(255,220,180,.05)'; g.fillRect(r(w), r(h), 2, 2); }
}));

export const tileTex = (a = '#b9b09a', b = '#8d8670') => once('tile' + a, () => tex(256, 256, (g, w, h) => {
  const r = rng(21);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 128, j * 128, 128, 128); }
  for (let i = 0; i < 700; i++) { g.fillStyle = ['rgba(60,50,40,.25)', 'rgba(255,255,255,.2)', 'rgba(120,60,40,.2)'][i % 3]; g.beginPath(); g.ellipse(r(w), r(h), r(1, 4), r(1, 3), r(3), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(30,25,20,.55)'; g.lineWidth = 2; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128);
}));

export const checkTex = () => once('check', () => tex(128, 128, (g, w, h) => {
  g.fillStyle = '#c9d3da'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(38,74,122,.62)'; g.fillRect(0, 0, 40, h); g.fillRect(0, 0, w, 40);
  g.fillStyle = 'rgba(38,74,122,.4)'; g.fillRect(74, 0, 10, h); g.fillRect(0, 74, w, 10);
}, { rx: 5, ry: 8 }));

export const wallTex = (base, stain = 'rgba(40,40,20,.06)') => once('wall' + base, () => tex(512, 512, (g, w, h) => {
  const r = rng(31);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 120; i++) { g.fillStyle = i % 2 ? stain : 'rgba(255,255,255,.035)'; g.beginPath(); g.ellipse(r(w), r(h), r(10, 90), r(10, 70), r(3), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(30,30,20,.10)'; for (let i = 0; i < 7; i++) { let x = r(w), y = r(h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += r(-14, 14), y += r(6, 22)); g.stroke(); }
}));

export const soilTex = () => once('soil', () => tex(256, 256, (g, w, h) => {
  const r = rng(41); g.fillStyle = '#3d4038'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = ['rgba(0,0,0,.2)', 'rgba(170,170,140,.12)', 'rgba(90,100,70,.2)'][i % 3]; g.fillRect(r(w), r(h), r(1, 5), r(1, 4)); }
}, { rx: 14, ry: 14 }));

export const FONT = '"Rozha One", "Mukta", serif';
export const HAND = '"Kalam", "Mukta", cursive';
export function label(text, { w = 512, h = 128, size = 72, fg = '#1c120a', bg = null, font = FONT, weight = 400, y = .54 } = {}) {
  return tex(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${weight} ${size}px ${font}`;
    const L = [].concat(text); L.forEach((t, i) => g.fillText(t, w / 2, h * y + (i - (L.length - 1) / 2) * size * 1.2));
  });
}

// ---- Materials -------------------------------------------------------------
export function clay(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: .78, metalness: 0, bumpMap: clayBump(), bumpScale: .9, ...o });
}
export const cloth = (color, o = {}) => clay(color, { bumpMap: weaveBump(), bumpScale: .55, roughness: .92, ...o });
export const knit = (color, o = {}) => clay(color, { bumpMap: knitBump(), bumpScale: 3.2, roughness: .95, ...o });
export const metal = (color = '#b98f45', o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .38, metalness: .75, ...o });
export const steel = (o = {}) => metal('#b9c0c4', { roughness: .3, ...o });
export const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: k <= 1 });
export const flat = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: .9, ...o });

// ---- Mesh shorthand --------------------------------------------------------
export function mesh(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? clay(mat) : mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const box = (w, h, d, mat, x, y, z, rx, ry, rz) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
export const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 24, 18), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
export const cyl = (a, b, h, mat, x, y, z, rx, ry, rz, seg = 28) => mesh(new THREE.CylinderGeometry(a, b, h, seg), mat, x, y, z, rx, ry, rz);
export const plane = (w, h, mat, x, y, z, rx, ry, rz) => { const m = mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, rx, ry, rz); m.castShadow = false; return m; };
export const caps = (r, l, mat, x, y, z, rx, ry, rz) => mesh(new THREE.CapsuleGeometry(r, l, 6, 16), mat, x, y, z, rx, ry, rz);
export const tube = (pts, r, mat, seg = 24, rs = 8) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p))), seg, r, rs), mat);
export const lathe = (pts, mat, seg = 40) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat);
export const grp = (...kids) => { const g = new G(); kids.flat().forEach(k => k && g.add(k)); return g; };
export const at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
// A box with rounded edges, for furniture that looks hand-cut.
export function rbox(w, h, d, r, mat, x, y, z, rx, ry, rz) {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const e = Math.min(r * .7, d / 4);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -(d - 2 * e) / 2);
  return mesh(g, mat, x, y, z, rx, ry, rz);
}
