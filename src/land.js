// 大地：城裡的坡、汲淪谷、橄欖山、遠山、街道和樹
import * as THREE from 'three';
import { B, V, Q, TAU, clamp, lerp, ease, seed, rnd, pick, mixc, MAT } from './kit.js';
import { FLATS, MOUNT, PADS, PIT, POND, SITES, STREETS, TRACKS, HOUSES, WALLS, land, lineAt, lineLen, kidron, smooth, toLine, blocked, around } from './plan.js';

const C = (c) => new THREE.Color(c), DUST = C('#d9c6a2'), CLAY = C('#b9a896'), PATH = C('#e4d5b8'), DRY = C('#cdb98a'), GRASS = C('#96a468'), DEEP = C('#718a5c'), ROCK = C('#cdbca0'), FAR = C('#a5a586');
const col = new THREE.Color();
function tone(x, z, y, slope) {
  const kx = kidron(z), city = x > -122 && x < 114 && z > -160 && z < 132; col.copy(city ? DUST : DRY); const n = Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.13 - x * 0.03);
  if (!city) { col.lerp(GRASS, clamp(0.34 + n * 0.5)); col.lerp(DEEP, 0.75 * Math.exp(-(((x - kx) / 12) ** 2)) * smooth(-150, -60, z)); col.lerp(FAR, smooth(180, 420, Math.hypot(x, z))); } else col.lerp(GRASS, clamp(n * 0.5 - 0.18));
  if (x < -250 && z > -30 && z < 130) col.lerp(DUST, 0.72 * smooth(-250, -290, x) * smooth(-30, 6, z) * smooth(130, 92, z)); // 往迦薩的路上是曠野，草很少
  if (x < -330) col.lerp(DEEP, 0.7 * smooth(9, 5, Math.hypot(x - POND.x, z - POND.z)));
  if (z < -400) { const w = Math.sin(x * 0.31) * Math.cos(z * 0.27) * 2.4 + Math.sin(x * 0.11 + z * 0.17) * 2; col.lerp(DRY, 0.45 * smooth(60, 30, Math.hypot(x + 32, z + 466))); col.lerp(CLAY, 0.92 * smooth(26, 13, Math.hypot((x + 32) / 1.15, z + 469) + w)); } // 撒馬利亞城門口的空地，走的人多，草長不起來
  col.lerp(ROCK, clamp(slope * 1.1 - 0.45) * 0.8); let d = 99; for (const s of Math.abs(x) > 200 || z < -300 ? Object.values(TRACKS) : Object.values(STREETS)) d = Math.min(d, toLine(s.p, x, z) - s.w / 2); col.lerp(PATH, smooth(5, 0, d) * 0.8); return col;
}
function grid(xs, zs, f, skip) {
  const nx = xs.length, nz = zs.length, P = new Float32Array(nx * nz * 3), K = new Float32Array(nx * nz * 3), I = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3, x = xs[i], z = zs[j], y = f(x, z); P[k] = x; P[k + 1] = y; P[k + 2] = z; const s = Math.hypot(land(x + 1, z) - land(x - 1, z), land(x, z + 1) - land(x, z - 1)) / 2; tone(x, z, y, s).toArray(K, k); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { if (skip?.((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue; const a = j * nx + i, d = a + nx; I.push(a, d, a + 1, a + 1, d, d + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, MAT.toon); m.receiveShadow = true; return m;
}
const range = (a, b, s, cuts = []) => { const r = new Set(cuts); for (let x = a; x <= b + 1e-6; x += s) if (!cuts.some((c) => Math.abs(c - x) < s * 0.3)) r.add(+x.toFixed(3)); return [...r].sort((p, q) => p - q); };

// 鋪在地上的石板：沿著折線走，貼著地形
// 細格子的邊要跟外面的粗格子接得剛好，才不會露出縫：邊上的點放在粗格子兩點的連線上
const BIG = 16, stitch = ([x0, x1, z0, z1]) => (x, z) => { const near = (v) => Math.floor(v / BIG) * BIG, k = (v) => (v - near(v)) / BIG; if (x === x0 || x === x1) return lerp(land(x, near(z)), land(x, near(z) + BIG), k(z)); if (z === z0 || z === z1) return lerp(land(near(x), z), land(near(x) + BIG, z), k(x)); return land(x, z); };
export function strip(b, p, w, color, up = 0.05) {
  const L = lineLen(p), n = Math.ceil(L / 1.4), rows = []; for (let i = 0; i <= n; i++) { const d = (i / n) * L, a = lineAt(p, Math.max(0, d - 1.6)), c = lineAt(p, d), e = lineAt(p, Math.min(L, d + 1.6)), yaw = Math.atan2(e.x - a.x, e.z - a.z), nx = Math.cos(yaw), nz = -Math.sin(yaw); rows.push([-1, -0.5, 0, 0.5, 1].map((k) => { const x = c.x + nx * k * w * 0.5, z = c.z + nz * k * w * 0.5; return [x, land(x, z) + up + (Math.abs(k) < 1 ? 0.02 : -0.05), z]; })); }
  const P = [], I = []; rows.forEach((r) => r.forEach((q) => P.push(...q))); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k, d = a + 5; I.push(a, d, a + 1, a + 1, d, d + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); b.add(g, color);
}
// 畫出來的地面是兩公尺一格的三角形，和算出來的坡差一點點。石板要跟畫出來的比，才知道哪裡會被蓋過去
const CELL = 2, drawn = (x, z) => { const i = Math.floor(x / CELL) * CELL, j = Math.floor(z / CELL) * CELL, u = (x - i) / CELL, v = (z - j) / CELL, a = land(i, j), b = land(i + CELL, j), c = land(i, j + CELL), d = land(i + CELL, j + CELL); return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };
function paving() {
  const P = [], K = [], D = [], I = [], k = new THREE.Color(), put = (x, y, z, c, side, g = side < 9 ? Math.min(y - drawn(x, z), side) : 9) => { k.set(c); P.push(x, y, z); K.push(k.r, k.g, k.b); tone(x, z, y, 0); D.push(col.r, col.g, col.b, g); };
  const sheet = (nu, nv, f) => { const o = P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) f(i / nu, j / nv); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, d = a + nv + 1; I.push(a, a + 1, d, a + 1, d + 1, d); } };
  return {
    road(p, w, c) { const L = lineLen(p), n = Math.ceil(L / 1), m = Math.ceil(w / 0.7); sheet(n, m, (u, v) => { const d = u * L, a = lineAt(p, Math.max(0, d - 1.6)), q = lineAt(p, d), e = lineAt(p, Math.min(L, d + 1.6)), yaw = Math.atan2(e.x - a.x, e.z - a.z), s = (v - 0.5) * w /* 正反面要朝上 */, x = q.x - Math.cos(yaw) * s, z = q.z + Math.sin(yaw) * s, side = w / 2 - Math.abs(s); put(x, drawn(x, z) + 0.02 + 0.05 * clamp(side / 0.5), z, c, 0, side * 0.2); }); },
    // 牆腳下掃得乾淨的石板路，順著坡走；靠牆那一邊（x1）不蓋沙
    foot(x0, x1, z0, z1, c) { sheet(Math.ceil((x1 - x0) / 0.7), Math.ceil(z1 - z0), (u, v) => { const x = lerp(x0, x1, u), z = lerp(z0, z1, v), e = Math.min(x - x0, z - z0, z1 - z); put(x, drawn(x, z) + 0.02 + 0.06 * clamp(e / 0.5), z, c, 0, e * 0.24); }); },
    // open：四周沒有牆，邊緣要蓋上沙子；院子和監牢裡天天有人掃，不蓋
    yard(x0, x1, z0, z1, y, c, open) { const n = Math.ceil(x1 - x0), m = Math.ceil(z1 - z0); sheet(n, m, (u, v) => { const x = lerp(x0, x1, u), z = lerp(z0, z1, v), e = Math.min(x - x0, x1 - x, z - z0, z1 - z); put(x, open && e < 0.01 ? Math.min(y, drawn(x, z) - 0.04) : y, z, c, open ? e * 0.2 : 9); }); }, // 最外面一圈往下彎，接到旁邊的地，才不會露出一條黑邊
    mesh() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('dust', new THREE.Float32BufferAttribute(D, 4)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, MAT.pave); m.receiveShadow = true; return m; },
  };
}

// ---- 樹 ----
const OLIVE = ['#7d8a56', '#8b9762', '#6d7b4a', '#98a26c', '#74845a'], FIG = ['#5d8040', '#6d9148', '#4f7238', '#7da052'], CYP = ['#3f5a34', '#4a6639', '#36502e'];
export const TREE = {
  olive(b, k = 1, det = 1) { b.tube([[0, -0.4, 0], [0.08, 0.5, 0.03], [-0.06, 1.1, 0], [0.12, 1.7, 0.05]], 0.17 * k, '#8a6f50', { seg: 6, tube: 6 }).tube([[-0.04, 0.9, 0], [-0.35, 1.4, 0.1], [-0.6, 1.8, 0.05]], 0.09 * k, '#8a6f50', { seg: 4, tube: 5 }).tube([[0.02, 1.1, 0], [0.4, 1.5, -0.15], [0.7, 1.95, -0.1]], 0.08 * k, '#8a6f50', { seg: 4, tube: 5 }); b.line(0.6).leaves(det ? 12 : 8, 0.95, 0.52, OLIVE, 0.05, 2.25, 0, [1.15, 0.62, 1.1], { det }).line(1); },
  fig(b, det = 1) { b.tube([[0, -0.4, 0], [0.05, 0.6, 0], [0, 1.3, 0.05]], 0.15, '#9a8468', { seg: 5 }).tube([[0, 0.8, 0], [0.4, 1.3, 0.1], [0.65, 1.7, 0]], 0.08, '#9a8468', { seg: 4 }).tube([[0, 0.9, 0], [-0.4, 1.4, -0.1], [-0.55, 1.8, 0]], 0.08, '#9a8468', { seg: 4 }); b.line(0.6).leaves(15, 1.0, 0.5, FIG, 0, 2.2, 0, [1.1, 0.7, 1.1], { det }).line(1); },
  cypress(b, h = 5) { b.cyl(0.1, 0.14, 0.7, '#7a5a40', 0, -0.3, 0, { seg: 6 }).use('leaf').line(0.6); for (let i = 0; i < 6; i++) { const t = i / 5; b.cyl(0.05 + 0.46 * (1 - t) ** 0.8 * 0.62, 0.1 + 0.52 * Math.sin(PIK(t)), h * 0.24, pick(CYP), 0, 0.3 + t * h * 0.76, 0, { seg: 7, ry: i }); } b.use('toon').line(1); },
  palm(b) { b.tube([[0, -0.4, 0], [0.1, 1.6, 0], [0.02, 3.2, 0.1], [0.15, 4.4, 0.05]], 0.15, '#a08058', { seg: 9 }).use('leaf').line(0.4); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, d = i % 2 ? 0.6 : 0.1, P = []; for (let k = 0; k <= 6; k++) { const t = k / 6; P.push([0.15 + Math.sin(a) * t * 1.7, 4.45 + 0.55 * Math.sin(t * 2.1) - t * t * (1 + d), 0.05 + Math.cos(a) * t * 1.7]); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => V(...p))), 8, 0.11, 4); b.add(g, pick(['#6f8a45', '#7d9850', '#5f7a3c'])); } b.use('toon').line(1); for (let i = 0; i < 7; i++) b.ball(0.07, '#b5702e', 0.15 + rnd(-0.2, 0.2), 4.2 + rnd(-0.12, 0.1), rnd(-0.2, 0.2), { seg: 6 }); },
  // 夾竹桃和石榴：九重葛是近代才從南美洲來的，不能種在這裡
  bush(b, bloom = '#d9798a') { b.line(0.5).leaves(9, 0.5, 0.32, ['#5f8044', '#6f9150', '#527339'], 0, 0.62, 0, [1.1, 0.75, 1.1]); b.line(0); for (let i = 0; i < 16; i++) { const a = rnd(TAU), h = rnd(0.35, 1.05), r = 0.62 * Math.sqrt(Math.max(0.1, 1 - (h - 0.62) ** 2 * 2.4)); b.ball(rnd(0.05, 0.085), pick([bloom, mixc(bloom, '#ffffff', 0.3), mixc(bloom, '#a02040', 0.2)]), Math.sin(a) * r, h, Math.cos(a) * r, { seg: 5 }); } b.line(1); },
};
const PIK = (t) => 0.5 + t * 2.4;
// 一種樹種在很多地方
export function plant(scene, make, spots, cast = true, far) {
  const b = B(); b.line(0); make(b); b.parts.forEach((g) => (g.userData.ol = 0)); const G = b.build(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), K = new THREE.Color(), out = new THREE.Group();
  const cells = new Map(); for (const s of spots) { const k = `${Math.floor(s[0] / 48)}|${Math.floor(s[2] / 48)}`; (cells.get(k) ?? cells.set(k, []).get(k)).push(s); }
  for (const list of cells.values()) G.children.forEach((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, list.length); im.userData = { ...m.userData, far }; list.forEach(([x, y, z, s = 1, r = 0, t = 1], i) => { im.setMatrixAt(i, M.compose(V(x, y, z), q.setFromAxisAngle(V(0, 1, 0), r), V(s, s * (0.9 + (i % 5) * 0.05), s))); im.setColorAt(i, K.setScalar(t)); }); im.castShadow = cast; im.receiveShadow = true; im.raycast = () => {}; out.add(im); }); scene.add(out); return out;
}

export function buildLand(scene) {
  seed(77); const root = new THREE.Group(), cuts = [MOUNT.x0 + 1, MOUNT.x1 - 1, PIT[0], PIT[1], PIT[0] + 0.05, PIT[1] - 0.05], cz = [MOUNT.z0 + 1, MOUNT.z1 - 1, PIT[2], PIT[3], PIT[2] + 0.05, PIT[3] - 0.05];
  const FINE = [[-144, 176, -176, 160], ...Object.values(SITES).map((s) => s.fine)], near = grid(range(-144, 176, 2, cuts), range(-176, 160, 2, cz), stitch(FINE[0])); near.castShadow = true; root.add(near);
  const each = (c, r) => Array.from({ length: r * 2 + 1 }, (_, i) => c - r + i); for (const [k, { fine: f }] of Object.entries(SITES)) { const wet = k === 'road', g = grid(range(f[0], f[1], 2, wet ? each(POND.x, 6) : []), range(f[2], f[3], 2, wet ? each(POND.z, 6) : []), stitch(f)); g.castShadow = true; root.add(g); }
  root.add(grid(range(-640, 640, BIG), range(-640, 640, BIG), land, (x, z) => FINE.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)));
  const S = paving(); for (const [k, s] of Object.entries(STREETS)) S.road(s.p, s.w + 0.6, k === 'main' || k === 'temple' ? '#dccaa8' : '#d3c09c');
  S.road(TRACKS.samaria.p, TRACKS.samaria.w + 0.6, '#c9b795'); // 撒馬利亞的路，邊上一樣蓋著沙
  S.foot(35.6, 39.6, -92, -30, '#b5a892'); // 聖殿山西牆腳下的石板路：比牆暗、比牆灰，才看得出哪裡是地、哪裡是牆
['#dac8a5', '#d8c5a1', '#d9c7a4', '#dccaa8', '#ddd0b6', '#c9b693', '#dccdb0', '#d8c6a4'].forEach((c, i) => S.yard(...PADS[i], c, i < 2 || i > 5)); // 位置在 plan.js 的 PADS，走路的高度也看它
  root.add(S.mesh());
  // 路邊的小石頭和草叢
  const spots = [], tufts = []; for (let i = 0; i < 5200 && spots.length < 420; i++) { const x = rnd(-170, 210), z = rnd(-200, 175), out = x < -126 || x > 119 || z > 138 || z < -165; if (!out && rnd() > 0.12) continue; if (around(x, z).length && !out) continue; (rnd() < 0.5 ? spots : tufts).push([x, land(x, z) - 0.05, z, rnd(0.4, 1.5), rnd(TAU), rnd(0.85, 1.08)]); }
  root.add(plant(root, (b) => b.ball(0.5, '#d6c6a8', 0, 0.12, 0, { seg: 7, scale: [1, 0.6, 0.8] }).ball(0.25, '#cab998', 0.5, 0.05, 0.2, { seg: 6 }), spots, false, 110)); root.add(plant(root, (b) => { b.use('leaf'); for (let i = 0; i < 7; i++) b.add(new THREE.ConeGeometry(0.05, rnd(0.4, 0.7), 4), pick(['#c9b060', '#b8a552', '#9aa24f']), rnd(-0.2, 0.2), 0.25, rnd(-0.2, 0.2), { rx: rnd(-0.4, 0.4), rz: rnd(-0.4, 0.4) }); }, tufts, false, 80));

  // 樹：橄欖山、谷地、城裡的空地
  const clear = (x, z, r = 1.7) => { for (const o of around(x, z)) { const dx = x - o.cx, dz = z - o.cz, u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c; if (Math.abs(u) < o.hw + r && Math.abs(v) < o.hd + r) return false; } return !WALLS.some((W) => toLine(W, x, z) < 3) && !Object.values(STREETS).some((s) => toLine(s.p, x, z) < s.w / 2 + 1.1) && !FLATS.some(([a, c, d, e]) => x > a && x < c && z > d && z < e) && !(x > MOUNT.x0 - 2 && x < MOUNT.x1 + 2 && z > MOUNT.z0 - 18 && z < MOUNT.z1 + 2); };
  const near2 = [], far2 = [], cy = [], figs = [], palms = [], bushes = [];
  for (let i = 0; i < 1500; i++) { const x = rnd(118, 260), z = rnd(-200, 160), k = x - kidron(z); if (k < 5 || rnd() > 0.33 + 0.4 * smooth(10, 50, k)) continue; (x < 170 ? near2 : far2).push([x, land(x, z), z, rnd(0.8, 1.35), rnd(TAU), rnd(0.82, 1.1)]); }
  for (let i = 0; i < 700; i++) { const x = rnd(-250, 130), z = rnd() < 0.6 ? rnd(140, 230) : rnd(-280, -168); if (rnd() < 0.5) continue; far2.push([x, land(x, z), z, rnd(0.8, 1.4), rnd(TAU), rnd(0.8, 1.08)]); }
  for (let i = 0; i < 2600; i++) { const x = rnd(-118, 110), z = rnd(-156, 128); if (!clear(x, z)) continue; const up = x < -20 && z < 45, r = rnd(); if (up && r < 0.5) cy.push([x, land(x, z), z, rnd(0.8, 1.25), rnd(TAU), rnd(0.85, 1.1)]); else if (r < 0.62) near2.push([x, land(x, z), z, rnd(0.75, 1.05), rnd(TAU), rnd(0.9, 1.1)]); else if (r < 0.8) figs.push([x, land(x, z), z, rnd(0.7, 0.95), rnd(TAU), rnd(0.9, 1.1)]); else if (r < 0.84) palms.push([x, land(x, z), z, rnd(0.8, 1.05), rnd(TAU), 1]); else bushes.push([x, land(x, z), z, rnd(0.7, 1.1), rnd(TAU), 1]); if (cy.length + near2.length + figs.length > 620) break; }
  for (const h of HOUSES) if (h.rich) for (const [a, c] of [[-1, -1], [1, 1]]) { const x = h.x + (h.w / 2 + 1.2) * a, z = h.z + (h.d / 2 + 0.8) * c; if (clear(x, z, 0.4)) cy.push([x, land(x, z), z, rnd(0.9, 1.4), rnd(TAU), rnd(0.9, 1.1)]); }
  plant(root, (b) => TREE.olive(b, 1, 1), near2); plant(root, (b) => TREE.olive(b, 1, 0), far2, false); plant(root, (b) => TREE.cypress(b), cy); plant(root, (b) => TREE.fig(b), figs); plant(root, (b) => TREE.palm(b), palms); plant(root, (b) => TREE.bush(b), bushes.slice(0, 60)); plant(root, (b) => TREE.bush(b, '#c8452f'), bushes.slice(60, 110));
  scene.add(root); return { root, blocked };
}
