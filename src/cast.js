// 每個人從頭到腳的造型：臉、頭髮、鬍子、頭巾、短袍、外袍、腰帶、涼鞋。誰穿什麼寫在 looks.js
// 衣服依第一世紀的樣子：一件直筒短袍（多半有兩條直紋）、繫腰帶，外面再披一塊長方形的外袍，四個角有繸子
import * as THREE from 'three';
import { V, PI, TAU, rnd, pick, clamp, lerp, ease, dark, mixc, sheet, ang } from './kit.js';
import { Tailor, Figure, THIGH, SHIN, NECK, UA, FA, HEAD, R } from './figure.js';

// ---- 頭骨、髮際線、髮束 ----
const skull = (k = 1, jaw = 0.16, seg = 26, f) => {
  const rows = Math.round(seg * 0.75), g = new THREE.SphereGeometry(R, seg, rows), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = y / R, s = f ? f(x / R, u, z / R) * (k - 0.88) + 0.88 : k; if (u < 0) { const n = 1 - jaw * u * u * 1.5; x *= n; if (z > 0) z *= 1 - jaw * 0.35 * u * u; y *= 1.02; } else x *= 1 - 0.03 * u; p.setXYZ(i, x * 1.02 * s, y * 0.98 * s, z * 0.95 * s); }
  g.computeVertexNormals(); const n = g.attributes.normal, a = V(), b = V(); for (let r = 0; r <= rows; r++) { const i = r * (seg + 1), j = i + seg; a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, j)).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(j, a.x, a.y, a.z); } return g;
};
const patch = (k, jaw, f) => skull(k, jaw, 38, (x, y, z) => ease((f(x, y, z) + 0.12) / 0.2)); // f 大於 0 的地方浮出頭皮，交界就是髮際線
const line = (front, side, back, peak = 0) => (x, y, z) => { const a = Math.atan2(Math.abs(x), z), t = ease((a - 0.72) / 0.5), u = ease((a - 1.5) / 0.55); return y - (((front - peak * Math.max(0, 0.35 - Math.abs(x))) * (1 - t) + side * t) * (1 - u) + back * u); };
const strand = (b, pts, r0, r1, c, seg = 7) => { const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), g = new THREE.TubeGeometry(cv, seg, 1, 5), p = g.attributes.position, q = V(); for (let i = 0; i <= seg; i++) { cv.getPointAt(i / seg, q); const t = i / seg, r = (r0 + (r1 - r0) * t) * (0.22 + 0.78 * ease(t * 3.4)); for (let j = 0; j <= 5; j++) { const k = i * 6 + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r); } } b.add(g, c).ball(r1 * 0.98, c, ...pts.at(-1), { seg: 5 }); };
const curls = (b, n, c, f, r = 0.036) => { for (let i = 0; i < n; i++) { const [x, y, z, k = 1] = f(i, n); b.ball(r * k * rnd(0.85, 1.2), typeof c === 'function' ? c() : c, x, y, z, { seg: 6, scale: [1, rnd(0.8, 1), 1] }); } };
const onSkull = (a, h, k = 1.06) => { const w = Math.sqrt(Math.max(0, 1 - h * h)); return [Math.sin(a) * w * R * k * 1.02, h * R * k * 0.98, Math.cos(a) * w * R * k * 0.95]; }; // a：0 是正前方
const tones = (c, hi = '#a8643c') => () => pick([c, c, dark(c, 0.86), mixc(c, hi, 0.18)]);

const HAIR = {
  // 短捲髮
  curly(b, c, L) { b.add(patch(1.06, L.jaw, line(0.62, 0.0, -0.74, -0.1)), dark(c, 0.92)); curls(b, L.few ? 52 : 92, tones(c), (i, n) => { const a = (i * 2.399) % TAU, back = Math.abs(ang(a)), h = 0.98 - (i / n) * (back > 1.7 ? 1.74 : back > 0.95 ? 1.42 : 0.42); return onSkull(a, clamp(h, -0.74, 0.98), 1.1); }, L.few ? 0.046 : 0.037); },
  // 往後撥、蓋到脖子的波浪髮
  wavy(b, c, L) { const H = !!L.hat, f0 = line(0.6, -0.1, -0.7, -0.15); b.add(patch(1.06, L.jaw, H ? (x, y, z) => Math.min(f0(x, y, z), 0.3 - y) : f0), dark(c, 0.93)); const T = tones(c); for (let i = 0; i < 26; i++) { const a = PI + ((i + 0.5) / 26 - 0.5) * 4.3, p = [], s = Math.sign(Math.sin(a)) || 1; for (let j = 0; j <= 6; j++) { const t = j / 6, h = (H ? 0.34 : 0.9) - t * (H ? 1.2 : 1.75), q = onSkull(a - s * 0.12 * Math.sin(t * 3), clamp(h, -0.92, 0.95), 1.08 + 0.03 * Math.sin(t * 9 + i)); if (h < -0.35) { q[0] *= 1 + (-h - 0.35) * 0.9; q[2] = lerp(q[2], q[2] * 1.5, clamp((-h - 0.35) * 1.4)); } p.push(q); } strand(b, p, 0.031, 0.014, T(), 9); } if (!H) for (let i = -3; i <= 3; i++) strand(b, [[i * 0.034, 0.165 - Math.abs(i) * 0.008, 0.108], [i * 0.042 + 0.008, 0.216 - Math.abs(i) * 0.01, 0.04], [i * 0.046 + 0.01, 0.19 - Math.abs(i) * 0.01, -0.06]], 0.028, 0.013, T(), 7); },
  // 頭頂禿了，後面一圈
  crown(b, c, L) { b.add(patch(1.05, L.jaw, (x, y, z) => Math.min(line(1.4, 0.0, -0.42)(x, y, z), 0.52 - y - Math.max(0, z) * 0.6)), c); curls(b, 50, () => pick([c, dark(c, 0.92), mixc(c, '#ffffff', 0.25)]), (i, n) => { const a = PI + ((i / (n - 1)) * 2 - 1) * 1.95, h = 0.44 - ((i * 7) % 5) * 0.17 + rnd(-0.06, 0.06); return onSkull(a + rnd(-0.06, 0.06), h, rnd(1.06, 1.12)); }, 0.038); },
  // 男孩：頭頂翹起來幾根
  boy(b, c, L) { b.add(patch(1.075, L.jaw, line(0.5, -0.05, -0.72)), c); for (let i = 0; i < 11; i++) { const a = -0.95 + i * 0.19; strand(b, [[Math.sin(a) * 0.06, 0.224, 0.02], [Math.sin(a) * 0.16, 0.185, Math.cos(a) * 0.145], [Math.sin(a + 0.12) * 0.198, 0.092 + (i % 3) * 0.012, Math.cos(a + 0.12) * 0.186]], 0.034, 0.01, i % 2 ? c : dark(c, 0.9)); } curls(b, 52, tones(c), (i, n) => { const r = Math.floor(i / 18); return onSkull(PI + ((i % 18) / 17 - 0.5) * (3.9 - r * 0.5), 0.55 - r * 0.45 + rnd(-0.1, 0.1), 1.08); }, 0.036); for (const [x, z, l] of [[0.02, -0.03, 0.05], [-0.02, -0.05, 0.04], [0.045, -0.055, 0.034]]) strand(b, [[x, 0.21, z], [x * 1.6, 0.225 + l, z - 0.012], [x * 2.6, 0.22 + l, z - 0.03]], 0.014, 0.004, c, 5); },
  // 女孩：中分、兩條辮子
  braids(b, c, L) { b.add(patch(1.065, L.jaw, line(0.6, -0.12, -0.56, -0.2)), c); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) strand(b, [[s * 0.012, 0.206 - i * 0.004, 0.092 - i * 0.05], [s * (0.115 + i * 0.006), 0.155 - i * 0.006, 0.12 - i * 0.05], [s * 0.196, 0.04 - i * 0.01, 0.05 - i * 0.036], [s * 0.186, -0.045, -0.02]], 0.029, 0.018, i % 2 ? c : dark(c, 0.92), 8); for (let i = 0; i < 6; i++) b.ball(0.034 - i * 0.0024, i % 2 ? c : dark(c, 0.92), s * (0.192 + 0.006 * Math.sin(i * 2)), -0.06 - i * 0.041, 0.012 + i * 0.006, { seg: 7, scale: [1, 0.86, 0.9] }); b.ring(0.02, 0.008, L.band ?? '#c0553a', s * 0.194, -0.296, 0.044, { rx: PI / 2, seg: 10, tube: 5 }).ball(0.02, c, s * 0.194, -0.32, 0.046, { seg: 6, scale: [0.9, 1.3, 0.9] }); } if (L.band) b.lathe([[0.214, 0], [0.219, 0.012], [0.214, 0.026]], L.band, 0, 0.082, -0.01, { seg: 24, scale: [1, 1, 0.95], rx: -0.16 }); },
  // 頭巾底下露出來的中分頭髮
  parted(b, c, L) { b.add(patch(1.045, L.jaw, line(0.6, -0.15, -0.5, -0.2)), c); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) strand(b, [[s * 0.006, 0.196 - i * 0.004, 0.105 - i * 0.03], [s * (0.09 + i * 0.008), 0.158 - i * 0.004, 0.136 - i * 0.03], [s * 0.178, 0.065 - i * 0.01, 0.098 - i * 0.024], [s * 0.19, -0.03, 0.055]], 0.027, 0.016, i % 2 ? c : dark(c, 0.92), 8); },
  // 剃短
  shaved(b, c, L) { const f = line(0.58, -0.12, -0.62); b.add(patch(1.022, L.jaw, L.hat ? (x, y, z) => Math.min(f(x, y, z), 0.4 - y) : f), c); },
  // 羅馬式往前梳的短髮
  roman(b, c, L) { b.add(patch(1.05, L.jaw, line(0.56, 0.0, -0.46)), dark(c, 0.95)); const T = tones(c); for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) { const a = ((i + (r % 2) * 0.5) / 10.5 - 0.5) * 2.3, y = 0.62 + r * 0.12, p = onSkull(a, Math.min(0.97, y + 0.22), 1.04), q = onSkull(a * 1.02, y, 1.09); strand(b, [p, [(p[0] + q[0]) / 2 * 1.04, (p[1] + q[1]) / 2 + 0.012, (p[2] + q[2]) / 2 * 1.04], q], 0.027, 0.01, T(), 4); } curls(b, 40, T, (i, n) => onSkull(PI + ((i % 14) / 13 - 0.5) * 3.7, 0.62 - Math.floor(i / 14) * 0.38, 1.05), 0.032); },
  none() {},
};

// ---- 頭上戴的 ----
const cloth = (b, S, a0, a1, na, nv, c, th = 0.006, o) => sheet(b, (u, v) => S(lerp(a0, a1, u), 1 - v), na, nv, c, th, o);
const hood = (len, open, puff = 1.13, lift = 0) => (a, v) => { const q = Math.abs(ang(a)), end = lerp(0.125 + lift, len, ease((q - open) / 0.62)), top = R * puff * 0.98, y = lerp(top, end, v), h = clamp(y / (R * puff), -0.2, 0.999), w = Math.sqrt(1 - Math.max(0, h) ** 2), low = clamp(-y / 0.24), r = R * puff * w * (1 + (0.05 * Math.sin(q * 5 + v * 4) + 0.16 * low) * ease(-y / 0.1)) * (1 - 0.1 * ease(-y / 0.06) * (1 - low)); return [Math.sin(a) * r * 1.03, y, Math.cos(a) * r * 0.99 - 0.012 - 0.02 * low]; };
const HAT = {
  // 婦女的頭巾：蓋住頭髮，垂到肩膀
  veil(T, L, c, trim, len = -0.31) { const S = hood(len, 0.72); T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => { b.line(0.8); cloth(b, (a, v) => { const k = v * 13; if (k >= 1) return S(a, (k - 1) / 12); const p = S(a, 0); return [p[0] * k, lerp(R * 1.13, p[1], k), lerp(-0.012, p[2], k)]; /* 第一圈收到頭頂，不留洞 */ }, -PI, PI, 34, 13, c, 0.007, { tint: 1 }); b.line(0); if (trim) for (const [v0, v1] of [[0.9, 0.965]]) sheet(b, (u, v) => { const p = S(lerp(-PI, PI, u), lerp(v1, v0, v)); return [p[0] * 1.022, p[1] + 0.001, p[2] * 1.022 + 0.002]; }, 34, 1, trim, 0.002); }), (x, y) => { const t = ease((-0.06 + HEAD - y) / 0.2) * 0.75; return [['head', 1 - t], ['chest', t]]; }); },
  // 男人的頭巾，用繩子綁住
  keff(T, L, c, cord = '#6f472c', trim) { HAT.veil(T, L, c, trim, -0.24); T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => { b.line(0.5); for (const y of [0.088, 0.106]) b.ring(0.219, 0.0095, cord, 0, y, -0.012, { rx: PI / 2 - 0.12, seg: 26, tube: 5, scale: [1.02, 0.99, 1] }); })); },
  // 纏頭布
  turban(T, L, c, c2 = dark(c, 0.9)) { T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => { b.line(0.7).ball(0.2, c, 0, 0.09, -0.012, { seg: 20, scale: [1.06, 0.78, 1.02] }); for (let i = 0; i < 5; i++) { const t = i / 4; b.ring(0.196 - t * 0.075, 0.036 - t * 0.007, i % 2 ? c2 : c, 0, 0.078 + t * 0.115, -0.012, { rx: PI / 2 + (i % 2 ? 0.17 : -0.14), ry: (i % 2 ? 0.12 : -0.1), seg: 24, tube: 7 }); } strand(b, [[0.09, 0.1, 0.18], [0.02, 0.15, 0.19], [-0.08, 0.19, 0.14]], 0.03, 0.018, c, 7); })); },
  // 祭司的白頭巾
  mitre(T, L, c = '#fbf7ec', gold) { HAT.turban(T, L, c, '#efe8d6'); if (gold) T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => b.line(0.4).box(0.13, 0.036, 0.008, '#e0b04a', 0, 0.092, 0.216, { r: 0.004, rx: -0.2 }))); },
  // 弗里吉亞帽：尖端往前垂
  phrygian(T, L, c) { T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => { b.line(0.7).lathe([[0.216, 0.05], [0.224, 0.07], [0.212, 0.14], [0.172, 0.21], [0.11, 0.262], [0.05, 0.285], [0, 0.288]], c, 0, 0, -0.012, { seg: 24, scale: [1, 1, 0.97] }).lathe([[0.218, 0.04], [0.232, 0.05], [0.23, 0.082], [0.216, 0.09]], mixc(c, '#f0dcb0', 0.5), 0, 0, -0.012, { seg: 24, scale: [1, 1, 0.97] }); strand(b, [[0, 0.24, -0.03], [0, 0.31, 0.0], [0.01, 0.325, 0.07], [0.012, 0.28, 0.12]], 0.075, 0.045, c, 9); for (const s of [-1, 1]) sheet(b, (u, v) => [s * (0.203 - v * 0.006), 0.05 - v * 0.17, 0.05 - u * 0.09 + v * 0.01], 3, 5, c, 0.006); })); },
  // 帕提亞人的高帽和束帶
  parthian(T, L, c, band = '#e0b04a') { T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => { b.line(0.7).lathe([[0.212, 0.03], [0.222, 0.06], [0.214, 0.15], [0.19, 0.24], [0.13, 0.3], [0.05, 0.322], [0, 0.324]], c, 0, 0, -0.014, { seg: 22, scale: [1, 1, 0.97] }).ring(0.222, 0.012, band, 0, 0.082, -0.014, { rx: PI / 2 - 0.08, seg: 24, tube: 6, scale: [1, 0.97, 1] }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.ball(0.012, band, Math.sin(a) * 0.207, 0.19, Math.cos(a) * 0.2 - 0.014, { seg: 6 }); } for (const s of [-1, 1]) sheet(b, (u, v) => [s * (0.02 + u * 0.03 + v * 0.02), 0.07 - v * 0.2, -0.235 - v * 0.02], 2, 5, band, 0.004); })); },
  // 寬邊的旅人帽
  petasos(T, L, c) { T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => b.line(0.7).lathe([[0.33, 0.066], [0.334, 0.074], [0.25, 0.1], [0.212, 0.108], [0.196, 0.17], [0.14, 0.222], [0.05, 0.24], [0, 0.241]], c, 0, 0.01, -0.015, { seg: 26 }).lathe([[0.2, 0.092], [0.33, 0.066]], dark(c, 0.8), 0, 0.01, -0.015, { seg: 26 }).ring(0.213, 0.009, '#7a4a30', 0, 0.128, -0.015, { rx: PI / 2, seg: 24, tube: 5 }))); },
  // 皮帽：聖殿的守衛
  cap(T, L, c, c2 = '#c9a25a') { T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => { b.line(0.7).lathe([[0.214, 0.02], [0.224, 0.05], [0.216, 0.12], [0.18, 0.19], [0.1, 0.236], [0, 0.246]], c, 0, 0, -0.014, { seg: 24, scale: [1, 1, 0.97] }).ring(0.222, 0.012, c2, 0, 0.055, -0.014, { rx: PI / 2 - 0.05, seg: 24, tube: 5, scale: [1, 0.97, 1] }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4; b.tube([[0, 0.246, -0.014], [Math.sin(a) * 0.15, 0.2, Math.cos(a) * 0.145 - 0.014], [Math.sin(a) * 0.222, 0.06, Math.cos(a) * 0.215 - 0.014]], 0.006, dark(c, 0.7), { seg: 6, tube: 4 }); } })); },
  // 羅馬輔助兵的頭盔：沒有羽冠，有護頸和護頰
  helmet(T, L) { const c = '#c49a5a', d = '#8f6a38'; T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => { b.line(0.8).lathe([[0.222, 0.05], [0.226, 0.08], [0.212, 0.15], [0.17, 0.21], [0.09, 0.252], [0.03, 0.262], [0.022, 0.285], [0, 0.292]], c, 0, 0, -0.012, { seg: 24, scale: [1, 1, 1] }).ring(0.226, 0.011, d, 0, 0.062, -0.012, { rx: PI / 2, seg: 26, tube: 5 }); sheet(b, (u, v) => { const a = PI + (u - 0.5) * 2.5, r = 0.225 + v * 0.075; return [Math.sin(a) * r, 0.055 - v * 0.07, Math.cos(a) * r - 0.012]; }, 14, 3, c, 0.008); b.ring(0.222, 0.012, mixc(c, '#fff0c0', 0.3), 0, 0.098, -0.008, { arc: PI * 0.8, rx: PI / 2 - 0.1, rz: PI * 0.1, seg: 16, tube: 5 }); for (const s of [-1, 1]) sheet(b, (u, v) => { const a = s * (1.0 + (u - 0.5) * 0.62 * (1 - v * 0.35) - v * 0.2), r = 0.222 - v * v * 0.03; return [Math.sin(a) * r, 0.06 - v * 0.2, Math.cos(a) * r * 0.97 - 0.01]; }, 5, 6, c, 0.008); })); },
};

// ---- 臉 ----
function face(T, L) {
  const sk = L.skin, blush = mixc(sk, '#e8705a', 0.34), nose = mixc(sk, '#d9775c', 0.2), lip = L.lip ?? mixc(sk, '#a04a3a', 0.6), J = L.jaw;
  T.on('head', (b) => {
    b.cyl(0.05, 0.06, 0.09, sk, 0, -0.05, -0.008, { seg: 10 }); b.at(0, HEAD, 0, 0, (b) => {
      b.add(skull(1, J), sk); for (const s of [-1, 1]) { b.line(0.5).ball(0.04, sk, s * 0.198, -0.02, -0.012, { scale: [0.42, 1, 0.72], seg: 10, rz: -s * 0.12 }).line(0).ball(0.022, nose, s * 0.21, -0.018, -0.004, { scale: [0.36, 1, 0.7], seg: 7 }).ball(0.03, blush, s * 0.117, -0.064, 0.1395, { scale: [1.15, 0.74, 0.2], ry: s * 0.72, rx: 0.28, seg: 12 }); if (L.earring) b.line(0.3).ring(0.02, 0.0045, '#e0b04a', s * 0.212, -0.08, -0.008, { ry: PI / 2 - s * 0.2, seg: 14, tube: 5 }); }
      const n = L.nose ?? 1; b.line(0).ball(0.026 * n, nose, 0, -0.05, 0.187 + n * 0.012, { scale: [1, 0.86, 1], seg: 10 }).ball(0.02 * n, sk, 0, -0.018, 0.18 + n * 0.004, { scale: [0.62, 1.9, 0.9], seg: 10, rx: -0.2 }); for (const s of [-1, 1]) b.ball(0.013 * n, nose, s * 0.018 * n, -0.056, 0.186 + n * 0.004, { seg: 6 });
      if (L.beard) beard(b, L);
      if (L.lines) for (const s of [-1, 1]) { b.line(0).tube([[s * 0.128, -0.012, 0.146], [s * 0.142, -0.02, 0.131], [s * 0.147, -0.032, 0.124]], 0.0026, mixc(sk, '#8a4a34', 0.45), { seg: 4, tube: 4 }).tube([[s * 0.13, -0.028, 0.142], [s * 0.141, -0.04, 0.128]], 0.0024, mixc(sk, '#8a4a34', 0.4), { seg: 3, tube: 4 }); b.tube([[s * 0.026, 0.108, 0.168], [s * 0.06, 0.112, 0.156]], 0.0022, mixc(sk, '#8a4a34', 0.32), { seg: 3, tube: 4 }); if (!L.beard) b.tube([[s * 0.042, -0.072, 0.187], [s * 0.066, -0.096, 0.172], [s * 0.068, -0.12, 0.16]], 0.0026, mixc(sk, '#8a4a34', 0.4), { seg: 5, tube: 4 }); }
      b.line(0.7); b.at(0, 0, 0, 0, (b) => HAIR[L.hair[0]](b, L.hair[1], L), /^(veil|keff)$/.test(L.hat?.[0]) ? (L.tight ? 0.945 : 0.98) : 1); b.line(1); // 戴頭巾的，頭髮收緊一點才不會穿出來
    });
  });
  if (L.hat) HAT[L.hat[0]](T, L, ...L.hat.slice(1));
  // 眼睛、眉毛、嘴巴各有自己的骨頭，才能眨眼、笑、說話
  const e = L.eyeK ?? 1, iris = L.eye ?? '#5b3522';
  T.on('eyes', (b) => { b.line(0); for (const s of [-1, 1]) b.at(s * 0.073, 0, 0, s * 0.36, (b) => { b.ball(0.03 * e, '#fffaf2', 0, 0, 0.008, { scale: [1, 1.14, 0.3], seg: 14 }).ball(0.0258 * e, dark(iris, 0.62), -s * 0.002, -0.001, 0.0118, { scale: [1, 1.16, 0.3], seg: 14 }).ball(0.0222 * e, iris, -s * 0.002, -0.004, 0.0142, { scale: [1, 1.12, 0.28], seg: 12 }).ball(0.0162 * e, '#1f120d', -s * 0.002, 0.001, 0.0172, { scale: [1, 1.18, 0.25], seg: 10 }).ball(0.009 * e, '#ffffff', 0.008, 0.012, 0.0205, { seg: 6, scale: [1, 1.1, 0.4] }).ball(0.0046 * e, '#fff3e0', -0.009, -0.013, 0.02, { seg: 5, scale: [1, 1, 0.4] }); b.ring(0.0315 * e, 0.0048 * (L.lash ? 1.25 : 1), '#2b1710', 0, 0.0025, 0.0125, { arc: PI * 0.92, rz: PI * 0.04, seg: 12, tube: 5, scale: [1.02, 1.12, 1] }); if (L.lash) for (const [a, l] of [[0.3, 0.016], [0.62, 0.014]]) { const A = s > 0 ? a : PI - a; b.tube([[Math.cos(A) * 0.032, Math.sin(A) * 0.036, 0.012], [Math.cos(A) * (0.032 + l), Math.sin(A) * 0.036 + l * 0.75, 0.01]], 0.0034, '#2b1710', { seg: 3, tube: 4 }); } if (L.lines) b.ring(0.036, 0.0022, mixc(sk, '#8a4a34', 0.4), 0, -0.004, 0.008, { arc: PI * 0.6, rz: PI * 1.2, seg: 8, tube: 4 }); }); });
  T.on('happy', (b) => { b.line(0); for (const s of [-1, 1]) b.at(s * 0.073, -0.008, 0.012, s * 0.36, (b) => b.ring(0.028, 0.0058, '#2b1710', 0, 0, 0, { arc: PI * 0.86, rz: PI * 0.07, seg: 12, tube: 5 })); });
  for (const [n, s] of [['bL', 1], ['bR', -1]]) T.on(n, (b) => { b.line(0); const k = L.browK ?? 1; strand(b, [[-s * 0.028, -0.004, 0.008], [0, 0.007 * k, 0.005], [s * 0.032, -0.004, -0.013]], 0.0088 * k, 0.0038, L.brow ?? L.hair[1], 5); });
  T.on('smile', (b) => { b.line(0).ring(0.036, 0.0046, dark(lip, 0.72), 0, 0.022, 0.004, { arc: PI * 0.72, rz: PI * 1.14, seg: 12, tube: 5, rx: 0.12 }); if (L.lash) b.ball(0.0135, lip, 0, -0.0165, 0.004, { scale: [1.45, 0.5, 0.5], seg: 8 }); });
  T.on('open', (b) => { const g = new THREE.SphereGeometry(0.036, 14, 8, 0, TAU, PI / 2, PI / 2); b.line(0).add(g, '#6d2420', 0, 0.012, 0, { scale: [1.05, 1.15, 0.42] }).box(0.046, 0.009, 0.01, '#fffaf0', 0, 0.0, 0.0105).ball(0.018, '#d9655c', 0, -0.018, 0.007, { scale: [1.1, 0.5, 0.45], seg: 8 }).box(0.074, 0.006, 0.016, dark(lip, 0.8), 0, 0.009, 0.004); });
}
// 鬍子：stubble 剛長出來、short 短、full 滿、long 長到胸口
function beard(b, L) {
  const [kind, c] = L.beard, f = kind === 'stubble', J = L.jaw, T = tones(c, '#c98a5a'), low = { stubble: 0, short: 0, full: 0.03, long: 0.06 }[kind];
  b.line(f ? 0 : 0.6).add(patch(f ? 1.014 : 1.06 + low * 0.6, J, (x, y, z) => { const m = Math.hypot(x / 0.3, (y + 0.53) / 0.13) - 1, a = Math.atan2(Math.abs(x), z), top = a < 0.9 ? -0.42 + a * 0.1 : -0.33 + ease((a - 0.9) / 0.45) * 0.42; return Math.min(top - y, 1.62 - a, z > 0 ? m * 0.3 : 1); }), f ? mixc(L.skin, c, 0.3) : c); if (f) return;
  curls(b, 44, T, (i, n) => { const a = ((i / (n - 1)) * 2 - 1) * 1.45, h = -0.52 - ((i * 5) % 4) * 0.13; return onSkull(a, clamp(h, -0.97, 0), 1.05); }, 0.022);
  if (kind === 'full') for (let i = -4; i <= 4; i++) { const a = i * 0.2; strand(b, [[Math.sin(a) * 0.125, -0.13, 0.13 - Math.abs(i) * 0.012], [Math.sin(a) * 0.12, -0.185, 0.128 - Math.abs(i) * 0.012], [Math.sin(a) * 0.07, -0.222 + Math.abs(i) * 0.007, 0.112]], 0.034, 0.016, T(), 6); }
  if (kind === 'long') for (let i = -5; i <= 5; i++) { const a = i * 0.17, l = 0.36 - Math.abs(i) * 0.02; strand(b, [[Math.sin(a) * 0.14, -0.12, 0.13 - Math.abs(i) * 0.01], [Math.sin(a) * 0.13, -0.2, 0.142 - Math.abs(i) * 0.01], [Math.sin(a) * 0.1 + 0.006 * Math.sin(i * 3), -0.27, 0.15 - Math.abs(i) * 0.007], [Math.sin(a) * 0.055, -l, 0.142]], 0.036, 0.013, T(), 8); }
  for (const s of [-1, 1]) strand(b, [[s * 0.004, -0.078, 0.199], [s * 0.034, -0.083, 0.198], [s * 0.068, -0.103, 0.175], [s * 0.084, -0.13, 0.155]], 0.02, 0.01, c, 7);
}

// ---- 手：放鬆、指、攤開、握 ----
function hands(T, L) {
  const c = L.skin; for (const [k, s] of [['L', 1], ['R', -1]]) {
    const p = (b) => b.ball(0.035, c, 0, -0.03, 0, { scale: [0.68, 1.12, 1], seg: 10 }), fg = (b, pts, r = 0.0118) => b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), 4, r, 5), c).ball(r, c, ...pts.at(-1), { seg: 5 });
    T.on(`${k}0`, (b) => { b.line(0.4); p(b); for (let i = 0; i < 4; i++) { const z = 0.021 - i * 0.0145, l = [0.047, 0.054, 0.05, 0.039][i]; fg(b, [[0, -0.05, z], [-s * 0.004, -0.05 - l * 0.55, z * 1.05], [-s * 0.013, -0.05 - l, z]]); } fg(b, [[0, -0.018, 0.027], [-s * 0.006, -0.04, 0.044], [-s * 0.012, -0.062, 0.043]], 0.0132); });
    T.on(`${k}1`, (b) => { b.line(0.4); p(b); fg(b, [[0, -0.05, 0.02], [0, -0.085, 0.022], [0, -0.115, 0.021]], 0.0122); for (let i = 1; i < 4; i++) { const z = 0.02 - i * 0.0145; fg(b, [[0, -0.05, z], [-s * 0.016, -0.072, z], [-s * 0.028, -0.052, z]]); } fg(b, [[0, -0.02, 0.028], [-s * 0.016, -0.044, 0.036], [-s * 0.026, -0.058, 0.02]], 0.0132); });
    T.on(`${k}2`, (b) => { b.line(0.4); p(b); for (let i = 0; i < 4; i++) { const z = 0.022 - i * 0.0152, l = [0.052, 0.06, 0.056, 0.044][i]; fg(b, [[0, -0.05, z], [0, -0.05 - l * 0.5, z * 1.15], [s * 0.003, -0.05 - l, z * 1.3]]); } fg(b, [[0, -0.02, 0.028], [0, -0.042, 0.05], [0, -0.06, 0.06]], 0.0132); });
    T.on(`${k}3`, (b) => { b.line(0.4); p(b); for (let i = 0; i < 4; i++) { const z = 0.021 - i * 0.0145; fg(b, [[0, -0.05, z], [-s * 0.018, -0.076, z], [-s * 0.037, -0.062, z]]); } fg(b, [[0, -0.018, 0.027], [-s * 0.022, -0.03, 0.036], [-s * 0.04, -0.044, 0.024]], 0.0132); });
  }
}

// ---- 腳：五個腳趾，涼鞋的皮帶從腳趾中間繞到腳踝 ----
function feet(T, L) {
  const sk = L.skin, [kind, c = '#8a5a38'] = L.feet ?? ['sandal'], y = -0.085; for (const [k, s] of [['L', 1], ['R', -1]]) {
    if (L.legs?.[0] !== 'baggy') T.limb(`t${k}`, `s${k}`, THIGH, [[0.03, THIGH + SHIN - 0.004], [0.031, THIGH + SHIN - 0.04], [0.043, THIGH + 0.11], [0.041, THIGH + 0.02], [0.046, THIGH - 0.04], [0.05, THIGH - 0.1], [0, THIGH - 0.11]], sk, { seg: 9 });
    else { const p = L.legs[1]; T.limb(`t${k}`, `s${k}`, THIGH, [[0.036, THIGH + SHIN - 0.004], [0.044, THIGH + SHIN - 0.02], [0.066, THIGH + SHIN - 0.06], [0.07, THIGH + 0.1], [0.064, THIGH], [0.062, THIGH - 0.1], [0, THIGH - 0.11]], p, { seg: 12 }); }
    T.on(`a${k}`, (b) => {
      const up = kind === 'bare' ? 0 : 0.012; b.line(0.5).ball(0.05, sk, 0, y + 0.03 + up, 0.042, { scale: [0.78, 0.56, 1.25], seg: 11 }).ball(0.038, sk, 0, y + 0.036 + up, -0.02, { scale: [0.86, 0.92, 0.95], seg: 9 }); for (let i = 0; i < 5; i++) b.ball([0.0165, 0.0132, 0.0125, 0.0118, 0.0105][i], sk, s * (-0.024 + i * 0.0135), y + 0.014 + up, 0.106 - i * i * 0.0022 - (i ? 0 : 0.002), { seg: 6, scale: [0.95, 0.9, 1.25] });
      if (kind === 'bare') return; const d = dark(c, 0.72); b.line(0.6).box(0.088, 0.014, 0.19, d, 0, y, 0.034, { r: 0.006, seg: 1 }); b.line(0.35);
      const strap = (pts, r = 0.0062) => b.tube(pts, r, c, { seg: 7, tube: 4 }); strap([[-0.041, y + 0.012, 0.07], [-0.03, y + 0.045, 0.062], [0, y + 0.057, 0.056], [0.03, y + 0.045, 0.062], [0.041, y + 0.012, 0.07]], 0.0075); strap([[-0.04, y + 0.014, 0.01], [-0.024, y + 0.066, 0.028], [0, y + 0.076, 0.03], [0.024, y + 0.066, 0.028], [0.04, y + 0.014, 0.01]]); strap([[-s * 0.012, y + 0.018, 0.098], [-s * 0.006, y + 0.05, 0.08], [0, y + 0.076, 0.032]], 0.0055); b.ring(0.039, 0.0065, c, 0, y + 0.092, -0.006, { rx: PI / 2 + 0.1, seg: 14, tube: 4 });
      if (kind === 'boot') { for (let i = 0; i < 3; i++) b.ring(0.036 - i * 0.0004, 0.006, c, 0, y + 0.11 + i * 0.026, -0.004, { rx: PI / 2 + (i % 2 ? 0.2 : -0.2), seg: 12, tube: 4 }); strap([[-0.04, y + 0.014, 0.045], [0, y + 0.068, 0.045], [0.04, y + 0.014, 0.045]]); }
    });
  }
}

// ---- 短袍 ----
const table = (P) => (y) => { for (let i = 1; i < P.length; i++) if (y >= P[i][0]) { const [a, b] = [P[i - 1], P[i]], t = ease((a[0] - y) / (a[0] - b[0])) * 0.5 + ((a[0] - y) / (a[0] - b[0])) * 0.5; return lerp(a[1], b[1], t); } return P.at(-1)[1]; };
// 袍子的表面：a 是繞身體的角度（0 在正前方），y 從髖關節算起
export function gown(L) {
  const w = L.wide ?? 1, bl = L.belly ?? 0, h = -(L.len ?? 0.44), fl = L.flare ?? 1, r = table([[0.41, 0.052], [0.392, 0.075], [0.372, 0.104], [0.345, 0.13 * w], [0.3, 0.143 * w], [0.2, 0.141 * w + bl * 0.012], [0.085, 0.137 * w + bl * 0.03], [0.05, 0.133 * w + bl * 0.026], [0.02, 0.146 * w + bl * 0.02], [-0.06, 0.158 * w + bl * 0.008], [-0.3, 0.172 * w * fl], [-0.62, 0.188 * w * fl]]), n = L.folds ?? 8;
  const S = (a, y, off = 0) => { const k = clamp((0.03 - y) / 0.4), f = k * 0.075 * Math.sin(a * n + 0.6) + (y > 0.09 && y < 0.3 ? 0.012 * Math.sin(a * 5 + 2 + y * 14) : 0), q = r(y) * (1 + f) + off, z = lerp(0.8, 0.9, clamp(-y / 0.25)), fr = Math.cos(a) > 0 ? 1 + bl * 0.1 * Math.cos(a) * clamp(1 - Math.abs(y - 0.08) / 0.24) : 1; return [Math.sin(a) * q, y, Math.cos(a) * q * z * fr]; };
  return { S, h, r, w };
}
// 一圈布：a0..a1 角度、y0..y1 高度。單面，封閉的圈把接縫的法線併起來
function shell(b, S, a0, a1, y0, y1, na, ny, c, off = 0, o = {}) {
  const P = [], I = [], full = Math.abs(a1 - a0) > 6.2; for (let j = 0; j <= ny; j++) { const y = typeof y0 === 'function' ? null : lerp(y0, y1, j / ny); for (let i = 0; i <= na; i++) { const a = lerp(a0, a1, i / na); P.push(...S(a, y ?? lerp(y0(a), y1(a), j / ny), off)); } } for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { const q = j * (na + 1) + i, d = q + na + 1; I.push(q, q + 1, d + 1, q, d + 1, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); if (full) { const n = g.attributes.normal, p = V(), q = V(); for (let j = 0; j <= ny; j++) { const i = j * (na + 1), k = i + na; p.fromBufferAttribute(n, i).add(q.fromBufferAttribute(n, k)).normalize(); n.setXYZ(i, p.x, p.y, p.z); n.setXYZ(k, p.x, p.y, p.z); } } return b.add(g, c, 0, 0, 0, o);
}
function tunic(T, L) {
  const { c, clavi, hem, sleeve = 'half', sleeveC = c, neck, patch: rag } = L.tunic, G = gown(L), { S, h, w } = G, tint = { tint: 1 };
  T.robe((b) => {
    shell(b, S, -PI, PI, h, 0.41, 36, 15, c, 0, tint); { const P = []; for (let i = 0; i < 18; i++) { const a = S((i / 18) * TAU, h + 0.012), q = S(((i + 1) / 18) * TAU, h + 0.012); P.push(0, h + 0.03, 0, ...q, ...a); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); b.line(0).add(g, dark(c, 0.5)); }
    b.line(0); const rowA = (x0) => (a, y, off) => { const x = (a * 0.0125 + x0) * (y < 0 ? 1 + -y * 0.7 : 1), R0 = Math.hypot(...S(0, y).filter((_, i) => i !== 1)) || 0.1, q = Math.asin(clamp(x / Math.max(R0 * 1.18, 0.07), -0.98, 0.98)); return S(q, y, off); }; void rowA;
    if (clavi) for (const back of [0, PI]) for (const s of [-1, 1]) shell(b, (u, y, off) => { const x = s * 0.062 + (u - 0.5) * 0.021, rr = G.r(y); return S(back + Math.asin(clamp((x * (y < 0 ? 1 - y * 0.6 : 1)) / rr, -0.98, 0.98)), y, off); }, 0, 1, h + 0.004, 0.36, 1, 16, clavi, 0.0022);
    if (hem) shell(b, S, -PI, PI, h + 0.012, h + 0.04, 36, 1, hem, 0.002);
    if (rag) for (const [a, y, q, cc] of rag) shell(b, S, a - q / 2, a + q / 2, y, y + q * 0.17, 4, 2, cc, 0.003);
    b.line(0.4).ring(0.066, 0.0075, neck ?? dark(c, 0.8), 0, 0.399, 0.002, { rx: PI / 2 + 0.06, seg: 18, tube: 5, scale: [1, 0.86, 1] });
  });
  for (const [k] of [['L'], ['R']]) {
    const LEN = UA + FA, end = { none: 0.07, short: 0.12, half: UA + 0.03, long: LEN - 0.02 }[sleeve], wd = { none: 1.05, short: 1.25, half: 1.42, long: 1.12 }[sleeve] * (L.sleeveW ?? 1);
    T.limb(`u${k}`, `f${k}`, UA, [[0.024, LEN + 0.005], [0.027, LEN - 0.03], [0.034, UA + 0.05], [0.033, UA], [0.036, UA - 0.06], [0.036, 0.02], [0, 0.0]], L.skin, { seg: 9 });
    const cap = [[0.05 * w, 0.03], [0.046, 0.0], [0.037, -0.022], [0.02, -0.033], [0, -0.036]], pr = sleeve === 'long' ? [[0.027, end - 0.004], [0.042 * wd, end], [0.043 * wd, end - 0.06], [0.043 * wd, UA], [0.046 * wd, UA - 0.08], ...cap] : [[0.03, end - 0.012], [0.05 * wd, end], [0.05 * lerp(1, wd, 0.62), end * 0.55], [0.051, end * 0.2], ...cap];
    T.limb(`u${k}`, `f${k}`, UA, pr, sleeveC, { seg: 13 }); if (hem || clavi) { const y = end - 0.012, on = y > UA ? `f${k}` : `u${k}`, y2 = y > UA ? y - UA : y; T.on(on, (b) => b.line(0).cyl(0.0505 * wd, 0.0512 * wd, 0.015, hem ?? clavi, 0, -y2 - 0.002, 0, { seg: 13, open: true })); }
  }
  return G;
}
function belt(T, L, G) {
  const [kind, c, c2] = L.belt; const { S, r } = G; T.robe((b) => {
    if (kind === 'rope') { b.line(0.4); for (const y of [0.05, 0.064]) { const P = []; for (let i = 0; i < 16; i++) P.push(S((i / 16) * TAU, y, 0.007)); b.tube(P, 0.0075, c, { seg: 32, tube: 4, closed: true }); } const p = S(0.42, 0.055, 0.014); strand(b, [p, [p[0] + 0.006, -0.02, p[2] + 0.02], [p[0] + 0.012, -0.1, p[2] + 0.034]], 0.009, 0.008, c, 5); b.ball(0.013, c, ...p, { seg: 6 }); return; }
    const y0 = 0.035, y1 = kind === 'sash' ? 0.098 : 0.074; b.line(0.55); shell(b, S, -PI, PI, y0, y1, 28, 2, c, 0.012); b.line(0); if (kind === 'sash' && c2) for (let i = 0; i < 3; i++) shell(b, S, -PI, PI, y0 + 0.012 + i * 0.018, y0 + 0.019 + i * 0.018, 28, 1, Array.isArray(c2) ? c2[i] : c2, 0.0135); b.line(0.5);
    if (kind === 'leather') { b.box(0.036, 0.044, 0.01, '#b08a4a', 0, 0.033, r(0.055) * 0.8 + 0.012, { r: 0.003 }).box(0.016, 0.026, 0.012, c, 0, 0.042, r(0.055) * 0.8 + 0.014); return; }
    const E = [[0.3, 0.23, 0], [0.55, 0.18, 0.004]]; for (const [a, l, q] of E) sheet(b, (u, v) => S(a + (u - 0.5) * 0.21 * (1 + (1 - v) * 0.35), 0.07 - (1 - v) * l, 0.016 + q + (1 - v) * 0.008), 2, 7, c, 0.004); if (c2) { b.line(0); const q = Array.isArray(c2) ? c2 : [c2, c2, c2]; for (const [a, l, o] of E) q.forEach((cc, i) => sheet(b, (u, v) => S(a + (u - 0.5) * 0.283, 0.07 - l + 0.014 + i * 0.016 + v * 0.007, 0.0265 + o), 2, 1, cc, 0.001)); }
    b.line(0.5).ball(0.022, c, ...S(0.42, 0.066, 0.014), { seg: 7, scale: [1.2, 0.9, 0.6] });
  });
}
// ---- 外袍 ----
const tassel = (b, p) => { b.line(0.2); for (let i = 0; i < 3; i++) strand(b, [p, [p[0] + (i - 1) * 0.005, p[1] - 0.03, p[2] + 0.003], [p[0] + (i - 1) * 0.009, p[1] - 0.062, p[2]]], 0.0036, 0.0032, i === 1 ? '#4a6a9a' : '#f4ecda', 4); };
const MANTLE = {
  // 兩邊肩膀都披著，前面兩片垂下來
  both(T, L, { S }, c, stripe) { const w = L.wide ?? 1, h = L.mantleLen ?? -0.34; T.robe((b) => {
    b.line(0.8); const A = 1.62, back = (a, v) => { const y = lerp(0.372, h, v), p = S(a, y, 0.02 + 0.012 * v + 0.007 * v * Math.sin(a * 9)); return [p[0], y, p[2]]; }; sheet(b, (u, v) => back(PI - A + u * 2 * A, 1 - v), 24, 11, c, 0.007, { tint: 1 });
    for (const s of [-1, 1]) { const f = (u, v) => { const x = s * lerp(0.058, 0.142 * w, u); if (v < 0.1) { const y = lerp(0.24, 0.338, v / 0.1), p = S(PI - Math.asin(clamp(x / 0.156, -0.96, 0.96)), y, 0.012); return [p[0], y, Math.min(p[2], -0.05)]; } if (v < 0.28) { const q = ((v - 0.1) / 0.18) * PI - PI / 2; return [x, 0.338 + 0.062 * Math.cos(q), Math.sin(q) * 0.098]; } const y = lerp(0.338, h + 0.05 + (s > 0 ? 0 : 0.03), (v - 0.28) / 0.72), a = Math.asin(clamp((x * (1 + clamp(-y) * 0.6)) / ((L.wide ?? 1) * 0.152 + clamp(-y) * 0.05), -0.96, 0.96)), p = S(a, y, 0.013 + 0.006 * Math.sin(u * 9 + v * 3)); return [p[0], y, Math.max(p[2], 0.03)]; }; sheet(b, s > 0 ? (u, v) => f(u, 1 - v) : (u, v) => f(1 - u, 1 - v), 4, 17, c, 0.007, { tint: 1 }); if (stripe) { b.line(0); for (const v of [0.9, 0.94, 0.85]) sheet(b, (u, k) => { const p = f(s > 0 ? u : 1 - u, v - k * 0.018); return [p[0], p[1], p[2] + 0.003]; }, 4, 1, stripe, 0.001); b.line(0.8); } tassel(b, f(0.95, 1)); b.line(0.8); }
    if (stripe) { b.line(0); for (const v of [0.93, 0.88]) sheet(b, (u, k) => { const p = back(PI - A + u * 2 * A, v - k * 0.02); return [p[0] * 1.014, p[1], p[2] * 1.02]; }, 24, 1, stripe, 0.001); }
    if (L.tassel !== false) for (const s of [-1, 1]) tassel(b, back(PI + s * (A - 0.05), 1));
  }); },
  // 披在左肩、從右邊腋下繞過來
  left(T, L, { S }, c, stripe) { const h = L.mantleLen ?? -0.36; T.robe((b) => {
    b.line(0.8); const a0 = 0.95, a1 = -4.1, at = (u) => lerp(a0, a1, u), yT = (u) => (u < 0.42 ? lerp(0.376, 0.075, ease(u / 0.42) * 0.65 + (u / 0.42) * 0.35) : u < 0.62 ? lerp(0.075, 0.1, (u - 0.42) / 0.2) : lerp(0.1, 0.378, ease((u - 0.62) / 0.38))), yB = (u) => lerp(0.12, h, ease(u / 0.16));
    const f = (u, v) => { const a = at(u), y = lerp(yT(u), yB(u), v), fold = 0.007 * Math.sin((a * 1.6 + y * 13) * 2.2) * (1 - Math.abs(v - 0.4)), p = S(a, y, 0.023 + fold + (v < 0.12 ? 0.01 * (1 - v / 0.12) : 0)); return [p[0], y, p[2]]; }; sheet(b, (u, v) => f(1 - u, 1 - v), 40, 10, c, 0.007, { tint: 1 }); // 主體
    const F = (u, v) => { const x = lerp(0.05, 0.146, u); if (v < 0.12) { const y = lerp(0.2, 0.342, v / 0.12), p = S(PI - Math.asin(clamp(x / 0.158, -0.96, 0.96)), y, 0.03); return [p[0], y, p[2]]; } if (v < 0.3) { const q = ((v - 0.12) / 0.18) * PI - PI / 2; return [x, 0.342 + 0.062 * Math.cos(q), Math.sin(q) * 0.105]; } const y = lerp(0.342, h + 0.16, (v - 0.3) / 0.7), p = S(Math.asin(clamp(x / 0.158, -0.96, 0.96)), y, 0.03 + 0.006 * Math.sin(u * 10)); return [p[0], y, p[2]]; }; sheet(b, (u, v) => F(u, 1 - v), 5, 17, mixc(c, '#ffffff', 0.05), 0.007, { tint: 1 }); // 肩上垂下來的那一端
    if (stripe) { b.line(0); for (const v of [0.94, 0.885]) sheet(b, (u, k) => { const p = F(u, v - k * 0.026); return [p[0], p[1], p[2] + 0.0035]; }, 5, 1, stripe, 0.001); sheet(b, (u, v) => { const p = f(1 - u * 0.86 - 0.02, 0.965 - v * 0.035); return [p[0] * 1.016, p[1], p[2] * 1.018]; }, 36, 1, stripe, 0.001); }
    if (L.tassel !== false) { tassel(b, F(0.05, 1)); tassel(b, F(0.95, 1)); tassel(b, f(0.2, 1)); }
  }); },
  // 婦女的披肩：搭在肩上，前面交疊
  shawl(T, L, { S }, c, stripe) { T.trunk((b) => { b.line(0.7); const y0 = (a) => lerp(0.2, 0.12, ease((Math.cos(a) + 1) / 2)), f = (a, v) => { const y = lerp(0.386, y0(a), v), p = S(a, y, 0.016 + 0.03 * Math.sin(v * PI) * Math.abs(Math.sin(a)) + 0.004 * Math.sin(a * 8)); p[0] *= 1 + 0.16 * Math.sin(Math.min(1, v * 1.4) * PI * 0.5); return p; }; sheet(b, (u, v) => f(-PI + u * TAU, 1 - v), 32, 6, c, 0.006, { tint: 1 }); if (stripe) { b.line(0); sheet(b, (u, v) => { const p = f(-PI + u * TAU, 0.95 - v * 0.09); return [p[0] * 1.015, p[1], p[2] * 1.015]; }, 32, 1, stripe, 0.001); } }); },
};

// ---- 配件 ----
const EXTRA = {
  apron(T, L, { S }, c = '#9a6a42') { T.robe((b) => { b.line(0.6); sheet(b, (u, v) => S((u - 0.5) * 1.7, lerp(-0.27, 0.3, v), 0.016), 12, 9, c, 0.007); b.line(0.4); for (const s of [-1, 1]) b.tube([S(s * 0.7, 0.3, 0.018), [s * 0.085, 0.37, 0.06], [s * 0.07, 0.4, 0]], 0.0065, dark(c, 0.8), { seg: 6, tube: 4 }); sheet(b, (u, v) => S(0.35 + (u - 0.5) * 0.6, -0.14 + v * 0.1, 0.022), 4, 2, mixc(c, '#ffffff', 0.08), 0.003); }); },
  waist(T, L, { S }, c = '#efe3cc', c2) { T.robe((b) => { b.line(0.6); sheet(b, (u, v) => S((u - 0.5) * 2.5, lerp((L.len ? -L.len : -0.44) + 0.08, 0.036, v), 0.008 + 0.004 * Math.sin(u * 30) * (1 - v)), 18, 7, c, 0.006); if (c2) { b.line(0); for (const v of [0.05, 0.1]) sheet(b, (u, k) => S((u - 0.5) * 2.46, lerp((L.len ? -L.len : -0.44) + 0.08, 0.036, v + k * 0.02), 0.0165 + 0.004 * Math.sin(u * 30) * (1 - v)), 18, 1, c2, 0.001); } }); },
  bag(T, L, { S }, c = '#a8794c') { T.robe((b) => { b.line(0.6).box(0.1, 0.1, 0.045, c, -0.17, -0.08, 0.02, { ry: -1.25, r: 0.016 }).box(0.104, 0.05, 0.05, dark(c, 0.86), -0.172, -0.024, 0.02, { ry: -1.25, r: 0.014 }).ball(0.008, '#d9b070', -0.2, -0.03, 0.028, { seg: 6 }); b.line(0.4).tube([S(-1.1, 0.02, 0.02), S(-0.5, 0.17, 0.018), S(0.35, 0.3, 0.018), [0.092, 0.4, 0.02], [0.088, 0.38, -0.07], S(PI - 0.4, 0.26, 0.018), S(PI + 0.6, 0.1, 0.018), S(-1.5, 0.0, 0.022)], 0.0085, dark(c, 0.8), { seg: 26, tube: 4 }); }); },
  pouch(T, L, { S }, c = '#8a5a38') { T.robe((b) => { const p = S(-0.75, 0.0, 0.03); b.line(0.5).ball(0.034, c, p[0], p[1], p[2], { seg: 9, scale: [0.9, 1.1, 0.7] }).ring(0.017, 0.006, dark(c, 0.7), p[0], p[1] + 0.034, p[2], { rx: PI / 2, seg: 10, tube: 4 }); }); },
  necklace(T, L, G, c = '#c98a3e') { T.on('chest', (b) => { b.line(0.2); for (let i = 0; i < 13; i++) { const a = ((i / 12) * 2 - 1) * 1.35; b.ball(i === 6 ? 0.013 : 0.0085, i % 2 ? c : '#5f8f94', Math.sin(a) * 0.088, NECK - 0.03 - Math.cos(a) * 0.055, 0.052 + Math.cos(a) * 0.052, { seg: 6 }); } }); },
  // 鎖子甲、佩帶、短劍
  mail(T, L, { S }) { const g = '#8e9296'; T.robe((b) => { b.line(0.8); shell(b, S, -PI, PI, -0.13, 0.385, 34, 13, g, 0.012); b.line(0.6); for (const s of [-1, 1]) sheet(b, (u, v) => { const q = v * PI - PI / 2; return [s * lerp(0.05, 0.13, s > 0 ? u : 1 - u), 0.342 + 0.07 * Math.cos(q), Math.sin(q) * 0.108]; }, 3, 8, '#9a9ea2', 0.007); b.line(0); for (let r = 0; r < 13; r++) for (let i = 0; i < 26; i++) { const a = ((i + (r % 2) * 0.5) / 26) * TAU; b.ball(0.0062, r % 2 ? '#a9adb1' : '#797d82', ...S(a, -0.11 + r * 0.036, 0.0135), { seg: 4 }); } b.line(0.5); shell(b, S, -PI, PI, 0.03, 0.062, 28, 1, '#6f472c', 0.02); for (let i = 0; i < 12; i++) b.box(0.022, 0.022, 0.006, '#c9a25a', ...((p) => [p[0], p[1] - 0.011, p[2]])(S((i / 12) * TAU, 0.046, 0.022)), { ry: (i / 12) * TAU }); for (const x of [-0.045, -0.015, 0.015, 0.045]) { b.box(0.02, 0.19, 0.006, '#7a4a30', x, -0.16, 0.172, { rx: -0.03 }); for (let i = 0; i < 4; i++) b.ball(0.006, '#d9b45a', x, -0.02 - i * 0.042, 0.177, { seg: 5 }); } b.at(-0.17, -0.02, 0.01, 0, (b) => b.box(0.028, 0.24, 0.05, '#5a3a26', 0, -0.2, 0, { r: 0.008 }).cyl(0.012, 0.012, 0.07, '#e4d6b8', 0, 0.05, 0, { seg: 8 }).ball(0.02, '#8a5d3b', 0, 0.13, 0, { seg: 8 }).box(0.03, 0.016, 0.056, '#8a5d3b', 0, 0.04, 0)); }); T.on('chest', (b) => b.line(0.5).ring(0.066, 0.02, '#c8a878', 0, NECK - 0.02, 0.006, { rx: PI / 2 + 0.12, seg: 16, tube: 6 })); },
  // 聖殿守衛：交叉的皮帶
  straps(T, L, { S }, c = '#6f472c') { T.robe((b) => { b.line(0.5); for (const s of [-1, 1]) for (const k of [0, PI]) sheet(b, (u, v) => S(k + s * lerp(-0.72, 0.62, v), lerp(0.06, 0.33, v) + (u - 0.5) * 0.036, 0.011), 1, 9, c, 0.005); b.ball(0.024, '#c9a25a', ...S(0, 0.2, 0.017), { seg: 8, scale: [1, 1, 0.4] }); }); },
  // 肩上綁一段布、手臂纏的布
  toga(T, L, G, c = '#f4ecda', stripe) { MANTLE.left(T, { ...L, mantleLen: -0.42 }, G, c, stripe); T.robe((b) => { b.line(0.6); for (let i = 0; i < 4; i++) { const k = i * 0.018; b.tube([[0.1, 0.4 - k * 0.2, 0.02], G.S(0.55, 0.26 - k, 0.032), G.S(-0.1, 0.13 - k, 0.036), G.S(-0.8, 0.06 - k, 0.034)], 0.0125, i % 2 ? c : dark(c, 0.94), { seg: 12, tube: 5 }); } }); },
};

// 盤腿坐下時，袍子攤在膝蓋上的那一片。平常縮成一點，坐下才出現
export function lap(T, L) {
  const { c, hem } = L.tunic, w = L.wide ?? 1, N = 26, M = 7, at = (i, j, off = 0) => { const a = (i / N) * TAU, v = j / M, q = Math.sin(v * PI * 0.56) / Math.sin(PI * 0.5), f = 1 + 0.05 * v * Math.sin(a * 6 + 0.8), s = Math.sin(a), k = Math.cos(a); return [s * (0.325 * w * q * f + off), 0.098 - v ** 2.5 * 0.225 - 0.012 * v * Math.cos(a * 2), 0.1 + k * ((k > 0 ? 0.235 : 0.2) * q * f + off)]; };
  const net = (j0, j1, off) => { const P = [], I = []; for (let j = j0; j <= j1; j++) for (let i = 0; i <= N; i++) P.push(...at(i % N, j, off)); for (let j = 0; j < j1 - j0; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i, d = q + N + 1; I.push(q, d, d + 1, q, d + 1, q + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  T.on('extra', (b) => { b.line(0.8).add(net(0, M, 0), c, 0, 0, 0, { tint: 1 }); if (hem) b.line(0).add(net(M - 1, M, 0.004), hem); });
}
export function geometry(L) {
  L.jaw ??= 0.16; if (/^(turban|mitre|cap|helmet)$/.test(L.hat?.[0]) && /^(curly|wavy|boy)$/.test(L.hair[0])) L = { ...L, hair: ['shaved', L.hair[1]] }; const T = new Tailor(); face(T, L); hands(T, L); feet(T, L); const G = tunic(T, L); lap(T, L); if (L.belt) belt(T, L, G); if (L.mantle) MANTLE[L.mantle[0]](T, L, G, ...L.mantle.slice(1)); for (const [k, ...a] of L.extra ?? []) EXTRA[k](T, L, G, ...a); if (L.legs?.[0] === 'baggy') T.on('hip', (b) => b.ball(0.12, L.legs[1], 0, -0.02, 0, { seg: 10, scale: [1, 0.7, 0.85] })); return T.build();
}
export const dress = (id, L) => new Figure(id, geometry(L), { scale: L.scale ?? 1, sx: 0.14 * (L.wide ?? 1) });
