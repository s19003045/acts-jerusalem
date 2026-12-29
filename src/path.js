// 找路：從這裡走到那裡，怎麼繞過房子、走哪一道樓梯。箭頭、地上的腳印、「帶我去」都用它
// 六十公分一格的 A*；一次算太多會卡住畫面，所以寫成 generator，每一格畫面只算一點點
import { GATES, WALLS, groundAt, push, siteAt, toLine, under } from './plan.js';
const S = 0.6, DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], free = (x, z, y, r) => { const [a, b] = push(x, z, y, r); return Math.hypot(a - x, b - z) < 0.04; };
const atGate = (x, z) => GATES.some(([a, b]) => Math.hypot(a - x, b - z) < 3.4), walled = (x, z) => WALLS.some((L) => toLine(L, x, z) < 1.75) && !atGate(x, z);
// 從 (x,z,y) 走一小段過去，走得到就回傳那裡的高度
function hop(x, z, y, nx, nz, r = 0.3) { const L = Math.hypot(nx - x, nz - z), n = Math.max(1, Math.ceil(L / 0.3)); let h = y; for (let i = 1; i <= n; i++) { const a = x + ((nx - x) * i) / n, b = z + ((nz - z) * i) / n, g = groundAt(a, b, h); if (g - h > 0.6 || h - g > 1) return null; if (!free(a, b, g, r) || under(a, b, g)) return null; h = g; } return walled(nx, nz) ? null : h; }
export function* findPath(from, to, { near = 1.6, max = 120000, slice = 500 } = {}) {
  const [x0, z0, y0] = from, [x1, z1, y1] = to, B = siteAt(x0, z0)?.box ?? [-118, 190, -168, 150], id = (i, j, y) => ((i + 4000) * 8000 + j + 4000) * 128 + (Math.round(y / 0.5) & 127), seen = new Map(), heap = [], far = (x, z, y) => Math.hypot(x - x1, z - z1) + Math.abs(y - y1) * 0.8;
  const up = (n) => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, down = () => { const top = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[i].f <= heap[c].f) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
  const add = (x, z, y, g, from) => { const i = Math.round(x / S), j = Math.round(z / S), k = id(i, j, y), o = seen.get(k); if (o && o.g <= g + 1e-6) return; const n = { x, z, y, g, f: g + far(x, z, y) * 1.15, k, from }; seen.set(k, n); up(n); };
  const gx = Math.round(x0 / S) * S, gz = Math.round(z0 / S) * S; for (const [n, r] of [[1, 0.22], [2, 0.1], [4, 0]]) { /* 站在牆角或東西旁邊的時候，放寬一點找起點 */ for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = gx + i * S, b = gz + j * S, h = hop(x0, z0, y0, a, b, r); if (h !== null && free(a, b, h, 0.3)) add(a, b, h, Math.hypot(a - x0, b - z0), null); } if (heap.length) break; }
  let n = 0, end = null; while (heap.length && n < max) { const c = down(); if (seen.get(c.k) !== c || c.done) continue; c.done = true; if (Math.hypot(c.x - x1, c.z - z1) < near && Math.abs(c.y - y1) < 1.3) { end = c; break; } for (const [a, b] of DIR) { const x = c.x + a * S, z = c.z + b * S; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) continue; const o = seen.get(id(Math.round(x / S), Math.round(z / S), c.y)); if (o?.done && Math.abs(o.y - c.y) < 0.5) continue; const h = hop(c.x, c.z, c.y, x, z); if (h !== null) add(x, z, h, c.g + S * (a && b ? 1.414 : 1) * (free(x, z, h, 0.6) ? 1 : 1.5) /* 離牆遠一點比較好走 */, c); } if (++n % slice === 0) yield; }
  if (!end) return null; const P = []; for (let c = end; c; c = c.from) P.push([c.x, c.z, c.y]); P.push([x0, z0, y0]); P.reverse();
  // 拉直：走得過去就不用照格子轉彎
  const out = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 24); while (j > i + 1 && !(Math.abs(P[j][2] - P[i][2]) < 0.4 && hop(P[i][0], P[i][1], P[i][2], P[j][0], P[j][1], 0.42) !== null)) j--; out.push(P[j]); i = j; } return out;
}
// 一次算完，檢查的時候用
export function pathNow(a, b, o) { const g = findPath(a, b, o); for (;;) { const r = g.next(); if (r.done) return r.value; } }
export const pathLen = (P) => P.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
