// 在房子之間找出走得通的窄巷，寫進 src/alleys.js。動過 plan.js 的房子或街道之後，跑一次 node scripts/alleys.mjs
import fs from 'fs';
import { HOUSES, STREETS, WALLS, land, push, rng, toLine } from '../src/plan.js';
const S = 0.5, X0 = -126, Z0 = -164, W = 488, H = 600, WANT = 40, R = rng(7741), at = (k) => [X0 + (k % W) * S, Z0 + Math.floor(k / W) * S];
// 家、廣場、水池、市集、公會、外監、聖殿另外安排，不走巷子
const KEEP = [[-23.5, 10.5, 28.6, 64], [8.6, 28, 35, 66], [5, 29, 66, 90], [16, 42.5, 9, 37], [-24, 7, -98, -65], [-33, -7.5, -63, -39.5], [52, 101, -20, -1.5], [38.5, 117.5, -144, -19]];
const free = (x, z, r = 0.34) => { const [a, b] = push(x, z, land(x, z), r); return Math.hypot(a - x, b - z) < 0.01; }, flat = (x, z) => { const y = land(x, z); return Math.abs(land(x + S, z) - y) < 0.42 && Math.abs(land(x, z + S) - y) < 0.42; };
const cost = new Float32Array(W * H); // 0 是不能走；巷子便宜、大街貴，路線才會鑽進巷子
for (let k = 0; k < W * H; k++) { const [x, z] = at(k); if (KEEP.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) || !HOUSES.some((h) => Math.abs(h.x - x) < 7 && Math.abs(h.z - z) < 7) || WALLS.some((w) => toLine(w, x, z) < 2.2) || !free(x, z) || !flat(x, z)) continue; cost[k] = Object.values(STREETS).some((s) => toLine(s.p, x, z) < s.w / 2 + 0.3) ? 4 : free(x, z, 0.55) ? 1 : 1.7; }
const lanes = []; for (let k = 0; k < W * H; k++) if (cost[k] && cost[k] < 2) lanes.push(k);
const seen = new Uint8Array(W * H), NB = [[1, 1], [-1, 1], [W, 1], [-W, 1], [W + 1, 1.42], [W - 1, 1.42], [-W + 1, 1.42], [-W - 1, 1.42]];
function route(a, b) { // 最省力的走法
  const g = new Map([[a, 0]]), from = new Map(), [bx, bz] = at(b), heap = [[0, a]], done = new Set();
  const up = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  while (heap.length) { const [, k] = pop(); if (k === b) { const P = [b]; let q = b; while (q !== a) P.push((q = from.get(q))); return P.reverse(); } if (done.has(k) || done.size > 9000) continue; done.add(k); for (const [d, l] of NB) { const n = k + d; if (!cost[n] || (l > 1 && (!cost[k + (d > 0 ? W : -W)] || !cost[k + d - (d > 0 ? W : -W)]))) continue; const c = g.get(k) + l * S * cost[n] * (seen[n] ? 1.8 : 1); if (c < (g.get(n) ?? 1e9)) { g.set(n, c); from.set(n, k); const [x, z] = at(n); up([c + Math.hypot(x - bx, z - bz), n]); } } } return null;
}
const clear = ([x0, z0], [x1, z1]) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 0.2); for (let i = 0; i <= n; i++) if (!free(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 0.3)) return false; return true; }, out = [];
for (let tries = 0; tries < 9000 && out.length < WANT; tries++) {
  const a = lanes[Math.floor(R() * lanes.length)], b = lanes[Math.floor(R() * lanes.length)], [ax, az] = at(a), [bx, bz] = at(b), D = Math.hypot(ax - bx, az - bz); if (seen[a] || D < 12 || D > 34) continue;
  const P = route(a, b); if (!P || P.length * S > D * 2.3) continue; const lane = P.filter((k) => cost[k] < 2).length / P.length, fresh = P.filter((k) => !seen[k]).length / P.length; if (lane < 0.7 || fresh < 0.7) continue;
  const Q = P.map(at), L = [Q[0]]; for (let i = 0; i < Q.length - 1; ) { let j = i + 1; for (let k = Math.min(Q.length - 1, i + 40); k > i; k--) if (clear(Q[i], Q[k])) { j = k; break; } L.push(Q[j]); i = j; } out.push(L); for (const k of P) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) seen[k + i + j * W] = 1;
}
fs.writeFileSync(new URL('../src/alleys.js', import.meta.url), `// 房子之間走得通的窄巷：[x, z] 的折線。由 scripts/alleys.mjs 算出來，不要手改\nexport const ALLEYS = [\n${out.map((L) => `  [${L.map(([x, z]) => `[${x}, ${z}]`).join(', ')}],`).join('\n')}\n];\n`);
const len = out.map((L) => L.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0)); console.log(`${out.length} 條巷子，共 ${len.reduce((a, b) => a + b, 0).toFixed(0)} 公尺`);
