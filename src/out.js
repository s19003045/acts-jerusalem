// 城外的兩個地方：撒馬利亞的城門口、往迦薩的路。還有衣索匹亞太監的車
// 地形、房子的位置、能站的範圍寫在 plan.js 的 SITES、TRACKS、POND、BLOCKS；這裡只管長什麼樣子
import * as THREE from 'three';
import { B, V, PI, TAU, INK, clamp, seed, rnd, pick, sheet, dark } from './kit.js';
import { HOUSES, POND, SITES, SOLID, TRACKS, around, land, rng, toLine } from './plan.js';
import { STONE, WOOD, WOOD2, awning, basket, crown, door, house, jar, mat, torch } from './city.js';
import { TREE, plant, strip } from './land.js';
import { waterMat } from './home.js';
import { whereAt } from './track.js';

// ---- 馬 ----
function horse(c, mane) {
  const g = new THREE.Group(), b = B(), belly = dark(c, 0.92); g.userData.legs = [];
  b.ball(0.3, c, 0, 0.98, 0, { seg: 18, scale: [0.86, 0.96, 1.72] }).ball(0.25, belly, 0, 0.9, 0.02, { seg: 14, scale: [0.86, 0.86, 1.7] }).ball(0.25, c, 0, 1.02, -0.34, { seg: 14, scale: [0.92, 1, 0.92] });
  b.tube([[0, 1.08, 0.36], [0, 1.32, 0.56], [0, 1.52, 0.66]], 0.135, c, { seg: 8, tube: 10 }); for (let i = 0; i < 7; i++) b.ball(0.06, mane, 0, 1.2 + i * 0.068, 0.36 + i * 0.044, { seg: 7, scale: [0.6, 1.1, 1.1] });
  b.tube([[0, 1.12, -0.52], [0, 1.04, -0.68], [0, 0.7, -0.72], [0, 0.5, -0.68]], 0.055, mane, { seg: 7, tube: 7 });
  b.line(0.5).ring(0.3, 0.024, '#7a3f2a', 0, 0.98, 0.16, { seg: 22, tube: 5, scale: [0.9, 1, 1] }).box(0.36, 0.03, 0.3, '#c98a2e', 0, 1.25, -0.04, { r: 0.012 }).line(1); g.add(b.build({ live: true }));
  const h = B(); h.ball(0.125, c, 0, 0.04, 0.02, { seg: 14, scale: [0.82, 1, 1.15] }).ball(0.098, c, 0, -0.05, 0.17, { seg: 12, scale: [0.82, 0.86, 1.5] }).ball(0.07, dark(c, 0.76), 0, -0.08, 0.28, { seg: 10, scale: [0.95, 0.9, 0.9] }); for (const s of [-1, 1]) { h.cyl(0.004, 0.036, 0.12, c, s * 0.06, 0.12, -0.03, { seg: 6, rz: -s * 0.18 }); h.line(0).ball(0.026, '#fff8ee', s * 0.086, 0.06, 0.1, { seg: 8, scale: [0.4, 1, 1] }).ball(0.02, '#2b1a12', s * 0.094, 0.06, 0.106, { seg: 7, scale: [0.4, 1, 1] }).ball(0.012, INK, s * 0.034, -0.07, 0.335, { seg: 5 }).line(1); }
  h.ball(0.055, mane, 0, 0.14, 0.05, { seg: 8, scale: [0.7, 0.8, 1.3] }).line(0.5).ring(0.09, 0.01, '#7a3f2a', 0, -0.04, 0.19, { seg: 14, tube: 5 }); const H = h.build({ live: true }); H.position.set(0, 1.56, 0.7); g.add(H); g.userData.head = H;
  for (const [x, z] of [[0.13, 0.36], [-0.13, 0.36], [0.13, -0.4], [-0.13, -0.4]]) { const l = B(); l.cyl(0.075, 0.05, 0.4, c, 0, -0.4, 0, { seg: 8 }).cyl(0.047, 0.042, 0.34, dark(c, 0.86), 0, -0.72, 0, { seg: 8 }).cyl(0.05, 0.062, 0.08, '#4a382e', 0, -0.8, 0, { seg: 8 }); const m = l.build({ live: true }); m.position.set(x, 0.8, z); g.add(m); g.userData.legs.push(m); }
  return g;
}
// 有篷的四輪車：車頭朝 +z。後座的椅面離地 1.04，車伕的椅面離地 1.0
export const CART = { floor: 0.62, back: -0.42, front: 0.98 };
function cart() {
  const G = new THREE.Group(), b = B(), RED = '#a03f34', GOLD = '#d9a440', TEAL = '#3f7f84', F = CART.floor;
  b.box(1.24, 0.08, 2.5, WOOD2, 0, F - 0.08, 0.1, { r: 0.02 }); for (const s of [-1, 1]) { b.box(0.06, 0.34, 1.7, RED, s * 0.6, F, -0.24, { r: 0.015 }).line(0).box(0.012, 0.05, 1.6, GOLD, s * 0.634, F + 0.24, -0.24); for (let i = 0; i < 5; i++) b.add(new THREE.OctahedronGeometry(0.055), i % 2 ? TEAL : GOLD, s * 0.634, F + 0.13, -0.88 + i * 0.32, { scale: [0.2, 1, 1] }); b.line(1); }
  b.box(1.24, 0.62, 0.06, RED, 0, F, -1.1, { r: 0.015 }); b.box(1.12, 0.34, 0.42, WOOD, 0, F, CART.back - 0.14, { r: 0.02 }).box(1.1, 0.08, 0.44, TEAL, 0, F + 0.34, CART.back - 0.14, { r: 0.03 }).box(1.1, 0.42, 0.1, TEAL, 0, F + 0.4, CART.back - 0.42, { r: 0.04 }); b.box(1.0, 0.34, 0.3, WOOD, 0, F, CART.front - 0.1, { r: 0.02 }).box(1.02, 0.05, 0.34, '#8f5a3a', 0, F + 0.34, CART.front - 0.1, { r: 0.02 }); b.box(1.2, 0.3, 0.05, RED, 0, F - 0.04, 1.33, { r: 0.012, rx: -0.3 });
  for (const s of [-1, 1]) for (const z of [-1.04, 0.62]) b.cyl(0.028, 0.032, 1.5, GOLD, s * 0.56, F, z, { seg: 7 }); b.use('cloth').line(0.8); sheet(b, (u, v) => { const a = (u - 0.5) * 2; return [a * 0.7, F + 1.62 - a * a * 0.2 - Math.abs(Math.sin(v * PI * 3)) * 0.03, -1.22 + v * 2.02]; }, 10, 8, '#efe2c4', 0.02); for (const s of [-1, 1]) sheet(b, (u, v) => [s * (0.7 + 0.02 * Math.sin(u * 26)), F + 1.43 - v * (0.2 + 0.045 * Math.cos(u * PI * 14)), -1.22 + u * 2.02], 28, 3, RED, 0.012); b.use('toon').line(1);
  b.box(0.08, 0.08, 1.9, WOOD2, 0, 0.62, 2.1, { r: 0.02 }).box(1.36, 0.07, 0.08, WOOD2, 0, 0.98, 3.0, { r: 0.02 }); for (const s of [-1, 1]) b.line(0.4).tube([[s * 0.34, 1.02, 3.0], [s * 0.4, 1.0, 2.1], [s * 0.3, 0.8, 1.35]], 0.014, '#6a4028', { seg: 8, tube: 5 }); b.line(1);
  for (const [z, r] of [[-0.72, 0.47], [0.86, 0.4]]) b.cyl(0.045, 0.045, 1.46, WOOD2, 0, r - 0.73, z, { seg: 7, rz: PI / 2 }); const body = b.build({ live: true }); G.add(body); const wheels = [];
  for (const [z, r] of [[-0.72, 0.47], [0.86, 0.4]]) for (const s of [-1, 1]) { const w = B(); w.ring(r - 0.04, 0.045, WOOD2, 0, 0, 0, { seg: 26, tube: 6, ry: PI / 2 }).cyl(0.085, 0.085, 0.16, GOLD, 0, -0.08, 0, { seg: 10, rz: PI / 2 }); for (let i = 0; i < 4; i++) w.box(0.045, (r - 0.05) * 2, 0.05, WOOD, 0, 0.05 - r, 0, { rx: (i * PI) / 4 }); const m = w.build({ live: true }); m.position.set(s * 0.72, r, z); m.userData.r = r; G.add(m); wheels.push(m); }
  const team = [[-0.42, '#8a5a3c', '#3a2620'], [0.42, '#b98a5e', '#6a4632']].map(([x, c, m]) => { const h = horse(c, m); h.position.set(x, 0, 2.55); G.add(h); return h; });
  G.userData = { live: true }; G.visible = false; return { G, wheels, team };
}

export function buildOut(scene) {
  seed(8128); const groups = {}, spin = { d: 0 };
  const site = (key, f) => { const g = new THREE.Group(), b = B(); f(b, g); g.add(b.build({ cell: 26 })); scene.add(g); groups[key] = g; };
  const wild = (key, n, R, ok) => { const { fine: f } = SITES[key], out = []; for (let i = 0; i < n; i++) { const x = f[0] + R() * (f[1] - f[0]), z = f[2] + R() * (f[3] - f[2]), s = R(), r = R(), t = R(); if (!ok(x, z) || toLine(TRACKS[key].p, x, z) < 3.4 || around(x, z).some((o) => Math.hypot(o.cx - x, o.cz - z) < Math.hypot(o.hw, o.hd) + 1.6)) continue; out.push([x, land(x, z) - 0.05, z, 0.8 + s * 0.5, r * TAU, 0.86 + t * 0.2]); } return out; };
  const boxed = (key, m) => { const [a, b, c, d] = SITES[key].box; return (x, z) => x > a - m && x < b + m && z > c - m && z < d + m; };

  // ---- 撒馬利亞的城門口 ----
  site('samaria', (b, g) => {
    b.line(0).use('slab'); strip(b, TRACKS.samaria.p, TRACKS.samaria.w, '#dccaa6', 0.05); b.use('toon').line(1); for (const h of HOUSES) if (h.zone === 'samaria') house(b, h);
    const Y = 23; for (const [x0, x1] of [[-49, -36.2], [-27.8, -15]]) { b.use('ashlar').box(x1 - x0, 3.4, 1.1, '#dccaa4', (x0 + x1) / 2, Y - 1, -480.4); b.use('toon').box(x1 - x0 + 0.1, 0.14, 1.26, '#e9dcc0', (x0 + x1) / 2, Y + 2.4, -480.4); }
    for (const x of [-35.2, -28.8]) { b.use('ashlar').box(2, 6, 2.4, '#e2d0aa', x, Y - 1, -480.4); crown(b, 2.2, 2.6, Y + 5, x, -480.4); } b.use('ashlar').box(4.6, 1.2, 1.7, '#e2d0aa', -32, Y + 3.3, -480.4); crown(b, 4.4, 1.9, Y + 4.5, -32, -480.4, '#e9dbbc'); b.use('toon'); b.box(4.5, 0.18, 0.4, WOOD2, -32, Y + 3.14, -479.6);
    for (const s of [-1, 1]) b.at(-32 + s * 2.12, Y, -480.9, s * 1.32, (b) => door(b, 0, 0, 0, 0, 1.9, 3, '#7a5236')); torch(b, -34.6, Y, -478.6, 1.9); torch(b, -29.4, Y, -478.6, 1.9);
    // 井
    b.use('stone').line(1).cyl(0.95, 1.02, 0.72, '#ddcaa4', -22.6, Y, -470.4, { seg: 18, open: true }).cyl(0.72, 0.72, 0.7, '#c9b48c', -22.6, Y, -470.4, { seg: 16, open: true }).ring(0.84, 0.12, '#e9dcc0', -22.6, Y + 0.72, -470.4, { rx: PI / 2, seg: 22, tube: 6 }); b.use('toon').line(0).cyl(0.72, 0.72, 0.02, '#4f7d78', -22.6, Y + 0.3, -470.4, { seg: 16 }).line(1); for (const s of [-1, 1]) b.cyl(0.05, 0.06, 1.7, WOOD, -22.6 + s * 0.86, Y + 0.5, -470.4, { seg: 7 }); b.cyl(0.05, 0.05, 2, WOOD2, -22.6, Y + 1.14, -470.4, { seg: 7, rz: PI / 2 }).line(0.4).tube([[-22.6, Y + 2.1, -470.4], [-22.6, Y + 1.1, -470.35]], 0.014, '#c9b080', { seg: 3, tube: 5 }).line(1).cyl(0.13, 0.1, 0.2, WOOD, -22.6, Y + 0.92, -470.35, { seg: 10 });
    // 樹、樹下的石凳、門邊的攤子
    b.at(-44.6, Y, -466.4, 0.6, (b) => TREE.fig(b)); b.use('stone'); b.box(2.2, 0.42, 0.6, '#e2d2ae', -43.4, Y, -464.6, { r: 0.05, ry: 0.4 }); awning(b, 3, 2, 2.3, '#8a9a5a', '#ead9b4', -46.6, Y, -476.2, 0.1); b.use('toon').box(2.4, 0.08, 0.8, WOOD, -46.6, Y + 0.72, -475.9).box(2.2, 0.7, 0.08, WOOD2, -46.6, Y, -476.1); basket(b, -47.2, Y + 0.8, -475.9, 1.2, ['#8a9a3a', '#7a8a34'], 14); basket(b, -46.2, Y + 0.8, -475.9, 1.2, ['#6b4a6a', '#7a5470'], 14);
    for (const [x, z, k] of [[-19.8, -478.6, 1.5], [-19.1, -478.2, 1.2], [-20.5, -478.3, 1.1], [-21.2, -471.6, 1.1], [-41, -479, 1.4]]) jar(b, x, Y, z, k); mat(b, -24.6, Y, -477.6, 1.6, 1, '#d2b37a', '#5f7080', 0.2);
    const R = rng(4711), rim = boxed('samaria', -4); plant(g, (b) => TREE.olive(b, 1, 0), wild('samaria', 190, R, (x, z) => !rim(x, z))); plant(g, (b) => TREE.cypress(b), wild('samaria', 46, R, (x, z) => z < -482)); plant(g, (b) => TREE.bush(b), wild('samaria', 40, R, (x, z) => !boxed('samaria', -9)(x, z)), false);
  });

  // ---- 往迦薩的路：曠野，路邊有一池水 ----
  site('road', (b, g) => {
    b.line(0); strip(b, TRACKS.road.p, TRACKS.road.w, '#d8c398', 0.03); for (const s of [-1, 1]) strip(b, TRACKS.road.p.map(([x, z]) => [x, z + s * 0.72]), 0.2, '#c6af84', 0.042); b.use('toon').line(1); const Y = 12.6;
    b.use('stone').ball(0.95, '#cdb992', -327.6, Y + 0.28, 50.4, { seg: 9, scale: [1, 0.8, 0.86] }).ball(0.5, '#d8c6a0', -326.5, Y + 0.14, 51.2, { seg: 8, scale: [1, 0.7, 1] }).ball(0.42, '#c4b088', -328.6, Y + 0.1, 51.5, { seg: 8, scale: [1.1, 0.7, 0.9] }); b.use('toon'); b.at(-333.4, Y, 47.6, 0, (b) => TREE.olive(b, 1.1)); b.at(-350.6, Y, 47.4, 1, (b) => TREE.palm(b)); b.at(-339.8, Y, 56.6, 2.4, (b) => TREE.palm(b), 0.86);
    // 水邊的蘆葦和石頭
    b.use('leaf').line(0); for (let i = 0; i < 74; i++) { const a = (i / 74) * TAU + rnd(-0.05, 0.05); if (Math.sin(a) > 0.3 && Math.cos(a) < -0.1) continue; if (Math.cos(a) < -0.62) continue; const r = POND.r * rnd(0.82, 1.02), x = POND.x + Math.sin(a) * r, z = POND.z + Math.cos(a) * r; for (let j = 0; j < 4; j++) b.add(new THREE.ConeGeometry(0.03, rnd(0.6, 1.2), 4), pick(['#7f9a4e', '#93a85c', '#6b8a44', '#a8b468']), x + rnd(-0.16, 0.16), land(x, z) + 0.42, z + rnd(-0.16, 0.16), { rx: rnd(-0.22, 0.22), rz: rnd(-0.22, 0.22) }); }
    b.use('stone').line(0.6); for (let i = 0; i < 16; i++) { const a = rnd(TAU), r = POND.r * rnd(0.94, 1.12), x = POND.x + Math.sin(a) * r, z = POND.z + Math.cos(a) * r; if (Math.cos(a) < -0.5) continue; b.ball(rnd(0.14, 0.3), pick(STONE), x, land(x, z) + 0.04, z, { seg: 7, scale: [1.2, 0.6, 1] }); } b.use('toon').line(1);
    const P = [0, 0, 0], I = [], n = 40; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, r = 4.35 + 0.16 * Math.sin(a * 3) + 0.1 * Math.sin(a * 5 + 1); P.push(Math.sin(a) * r, 0, Math.cos(a) * r); if (i < n) I.push(0, i + 1, i + 2); } const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); w.setIndex(I); w.computeVertexNormals(); const m = new THREE.Mesh(w, waterMat); m.position.set(POND.x, Y - 0.17, POND.z); g.add(m);
    const R = rng(90210), rim = boxed('road', -6); plant(g, (b) => b.use('stone').ball(0.7, '#cbb78f', 0, 0.2, 0, { seg: 8, scale: [1.2, 0.8, 1] }).ball(0.4, '#d8c7a2', 0.8, 0.08, 0.3, { seg: 7, scale: [1, 0.7, 1] }), wild('road', 90, R, (x, z) => !rim(x, z) || z > 60), true); plant(g, (b) => { b.use('leaf'); for (let i = 0; i < 9; i++) b.add(new THREE.ConeGeometry(0.045, rnd(0.3, 0.6), 4), pick(['#b3a35c', '#a29a55', '#8f9a56']), rnd(-0.24, 0.24), 0.2, rnd(-0.24, 0.24), { rx: rnd(-0.5, 0.5), rz: rnd(-0.5, 0.5) }); }, wild('road', 260, R, (x, z) => Math.hypot(x - POND.x, z - POND.z) > 6), false); plant(g, (b) => TREE.olive(b, 0.9, 0), wild('road', 26, R, (x, z) => !rim(x, z) && z < 26));
  });

  const C = cart(); scene.add(C.G); let was = null; const box = { cx: 0, cz: 0, hw: 0.8, hd: 1.4, c: 1, s: 0, y0: 0, y1: 99 };
  return {
    groups, cart: C,
    update(dt, cam, show, t) {
      for (const [k, g] of Object.entries(groups)) g.visible = Math.hypot(cam.position.x - SITES[k].x, cam.position.z - SITES[k].z) < 190;
      const seg = show?.rides?.cart, w = seg && whereAt(seg, t); if (!w || w.off) { C.G.visible = false; SOLID.extra = []; was = null; return; }
      C.G.visible = groups.road.visible; C.G.position.set(w.x, w.y, w.z); C.G.rotation.y = w.yaw; if (was !== w.i) { was = w.i; } spin.d = w.moving ? w.d : (w.s.L ?? 0); C.wheels.forEach((m) => (m.rotation.x = spin.d / m.userData.r));
      C.team.forEach((h, i) => { const u = h.userData; u.legs.forEach((l, j) => (l.rotation.x = w.moving ? Math.sin(w.d * 3.6 + i * 0.7 + (j === 0 || j === 3 ? 0 : PI)) * 0.42 : l.rotation.x * Math.exp(-dt * 6))); u.head.rotation.x = 0.42 + (w.moving ? Math.sin(w.d * 3.6 + i) * 0.07 : Math.sin(t * 0.7 + i * 2) * 0.12); u.head.rotation.y = Math.sin(t * 0.4 + i * 3) * 0.16; });
      Object.assign(box, { cx: w.x, cz: w.z, c: Math.cos(w.yaw), s: Math.sin(w.yaw) }); SOLID.extra = [box];
    },
  };
}
export { V, clamp };
