// 讓城裡熱鬧起來：市集、大街、聖殿外院、窄巷裡多出來的人。只算誰站哪裡、走哪一段，不碰 3D，所以 node 可以直接檢查
// 故事的主角旁邊、鏡頭和主角中間都留空；安息日和夜晚不加人
import { ALLEYS } from './alleys.js';
import { STREETS, STALLS, openOn, groundAt, lineAt, lineLen, push, rng, clamp, lerp } from './plan.js';
import { mobPlan, whereAt } from './track.js';

const PI = Math.PI, ADULT = ['man1', 'man2', 'man3', 'elder', 'woman1', 'woman2', 'traveler'], MEN = ['man1', 'man2', 'man3', 'traveler'];
const FULL = [1.95, 1.35, 1, 0.95, 1.3, 1.05, 0]; // 五旬節最擠；週一、週四鄉下人進城趕集；安息日不加
export const fullness = (day, hour) => (hour > 17.6 || hour < 5.2 ? 0 : (day === 7 ? 1.1 : day === 10 ? 0.35 : FULL[day % 7]) * (hour < 7 ? 0.35 : 1)); // 第二週星期三，門徒被趕散，街上冷清

// ---- 故事要留空的地方：[x0, z0, x1, z1, 半徑]，一段一段的膠囊 ----
export function zonesOf(sh, live = false) {
  const Z = [], add = (x, z, X, Y, r) => { if (!Z.some((q) => r <= q[4] && Math.hypot(q[0] - x, q[1] - z) < 0.3 && Math.hypot(q[2] - X, q[3] - Y) < 0.3)) Z.push([x, z, X, Y, r]); }, near = live ? 1.3 : 2.7;
  for (const segs of [...Object.values(sh.tracks), ...Object.values(sh.rides)]) for (const s of segs) if (s.base !== 'off') { add(s.x, s.z, s.x, s.z, near); if (s.P) for (let i = 1; i < s.P.length; i++) add(...s.P[i - 1], ...s.P[i], live ? 1 : 1.5); }
  for (const [n, m] of Object.entries(sh.mobs)) for (const p of m.plan ?? mobPlan(sh, n)) add(p.x, p.z, p.x, p.z, 0.85);
  if (!live) for (const [t, [who, az, el, r]] of sh.cams) { // 鏡頭離地不高的那一段，不能有人擋在前面
    const w = typeof who === 'string' ? whereAt(sh.tracks[who], t + 1.2) : null, x = w ? w.x : who[0], z = w ? w.z : who[2], k = Math.min(1, 1.9 / Math.max(0.01, r * Math.sin(el))), R = r * Math.cos(el) * k; if (r < 60) add(x, z, x + Math.sin(az) * R, z + Math.cos(az) * R, 1.5);
  }
  return Z;
}
const off = ([x0, z0, x1, z1, r], x, z) => { const dx = x1 - x0, dz = z1 - z0, t = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(x - x0 - dx * t, z - z0 - dz * t) < r; };

// ---- 可以站著聊天、歇腳的空地：[x0, x1, z0, z1, 幾群, 腳下的高度] ----
const YARDS = [
  [11, 28, 39, 65, 8], [20.5, 38, 12, 35, 4], [56, 99, -13, -4, 5],
  [102, 107, -118, -36, 5, 21], [48, 100, -118, -98, 8, 21], [48, 106, -57, -37, 14, 21], [42, 45, -118, -40, 2, 21],
];
// 另外要走的路線：[路線, 幾個人, 寬, 腳下的高度]
const COURT = [[[50, -26], [104, -26], [104, -56], [101, -97], [60, -108], [44, -92], [44, -40], [50, -26]], [[48, -56], [70, -53], [92, -56], [104, -44]], [[52, -116], [84, -100], [104, -112]]];
const CROSS = [[[8.6, 50], [18, 46.5], [29, 42]], [[12, 64], [20, 58], [29.4, 55]], [[28, 65], [21, 55.5], [13, 43]]]; // 穿過廣場
const LANES = [[[26.7, 35.4], [26.5, 24], [26.6, 13.5]], [[32.3, 35.4], [32.5, 24], [32.4, 13.5]], [[21.8, 13], [30, 17], [37.4, 12.4]]];
const RAMP = [[31, 4], [31.1, -29], [31.1, -53]], UP = [[31.1, -53], [31.1, -27.4], [45.6, -27.4], [52, -38]]; // 從街上走拱門的樓梯上聖殿

// 回傳要加的人。quiet、clear、skip 跟平常的街景一樣；zones 是留空的地方；taken 是已經有人站的位置
export function busy(day, hour, { quiet = [], clear, skip = [], zones = [], taken = [] } = {}) {
  const full = fullness(day, hour), out = []; if (!full) return out;
  const R = rng(5200 + day * 47), pick = (a) => a[Math.floor(R() * a.length)], some = (n) => Math.floor(n + R()), spots = taken.map((p) => [...p]), fest = day === 0;
  const shut = (x, z) => (clear && x > clear[0] && x < clear[1] && z > clear[2] && z < clear[3]) || zones.some((q) => off(q, x, z));
  const kinds = fest ? [...ADULT, 'traveler', 'traveler', 'boy', 'girl'] : day === 9 || day === 10 ? ADULT : [...ADULT, 'boy', 'girl']; // 那兩天孩子不在外面
  // 走路的人：從起點往兩頭看，走到要留空的地方就停下來，再往回走
  const walk = (p, n, w, ref, o = {}) => {
    const L = lineLen(p); for (let i = 0; i < n; i++) {
      const type = pick(o.types ?? kinds), kid = type === 'boy' || type === 'girl', old = type === 'elder', side = (R() - 0.5) * w, d = R() * L, rank = R(), free = (e) => { const q = lineAt(p, e); return !shut(q.x + Math.cos(q.yaw) * side, q.z - Math.sin(q.yaw) * side); }, u = R(), v = kid ? 1.05 : old ? 0.55 : 0.72 + R() * 0.25, dir = R() < 0.5 ? 1 : -1; if (!free(d)) continue;
      let lo = d, hi = d; while (lo > 0 && free(lo - 0.5)) lo -= 0.5; while (hi < L && free(hi + 0.5)) hi += 0.5; if (hi - lo < 5) continue;
      out.push({ tag: 'more', extra: true, rank, type, line: p, L, d, lo: Math.max(0, lo), hi: Math.min(L, hi), rest: lo > 0 || hi < L || o.rest, dir, side, v, clip: old ? 'old' : kid && u < 0.4 ? 'run' : type.startsWith('woman') && u < 0.3 ? 'jar' : u < 0.3 ? 'carry' : 'walk', ref });
    }
  };
  const street = (k, n) => { if (!quiet.includes(k)) walk(STREETS[k].p, some(n * full), STREETS[k].w - 1.2); };
  for (const [k, n] of [['main', 44], ['temple', 14], ['steps', 10], ['south', 8], ['upper', 3], ['ridge', 4], ['east', 9], ['low', 9], ['north', 7]]) street(k, n);
  for (const p of ALLEYS) walk(p, some((lineLen(p) / 10) * full), 0.34, undefined, { rest: true });
  if (!quiet.includes('main')) for (const p of LANES) walk(p, some(6 * full), 0.9);
  for (const p of CROSS) walk(p, some(3 * full), 2.6);
  for (const p of COURT) walk(p, some((lineLen(p) / 7) * full), 3.4, 21, { types: ADULT }); walk(RAMP, some(4 * full), 1.6); walk(UP, some(6 * full), 1.5, 21, { types: ADULT });
  // 站著的人：不站進牆裡，也不跟別人疊在一起
  const fits = (x, z, y, gap = 0.62) => { if (shut(x, z) || spots.some(([a, b]) => Math.hypot(a - x, b - z) < gap)) return false; const [a, b] = push(x, z, y, 0.3); return Math.hypot(a - x, b - z) < 0.01; };
  const stand = (a) => { spots.push([a.x, a.z]); out.push({ tag: 'more', extra: true, still: true, ...a }); };
  // 攤子前多幾個買東西的人
  for (const [x, z, yaw, kind, when] of STALLS) if (openOn(when, day) && !skip.includes(kind)) { const rank = R(); for (let i = some(1.5 * full); i > 0; i--) for (let t = 0; t < 8; t++) { const a = (R() - 0.5) * 2.4, r = 1.35 + R() * 0.9, px = x + Math.sin(yaw) * r + Math.cos(yaw) * a, pz = z + Math.cos(yaw) * r - Math.sin(yaw) * a; if (!fits(px, pz, groundAt(px, pz))) continue; stand({ rank, type: pick(ADULT), x: px, z: pz, yaw: yaw + PI + (R() - 0.5) * 0.7, clip: pick(['stand', 'talk', 'listen', 'ask']) }); break; } }
  // 一群一群說話、歇腳的人
  for (const [x0, x1, z0, z1, n, ref] of YARDS) for (let g = some(n * full); g > 0; g--) for (let t = 0; t < 14; t++) {
    const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()), y = groundAt(x, z, ref), m = 2 + Math.floor(R() * (fest ? 4 : 3)), r = 0.5 + m * 0.13, low = R() < (ref ? 0.35 : 0.18); if (spots.some(([a, b]) => Math.hypot(a - x, b - z) < r + 1)) continue;
    const a0 = R() * PI * 2, P = Array.from({ length: m }, (_, i) => { const a = a0 + (i / m) * PI * 2; return [x + Math.sin(a) * r, z + Math.cos(a) * r, a + PI]; }); if (!P.every(([a, b]) => Math.abs(groundAt(a, b, ref) - y) < 0.12 && fits(a, b, y))) continue;
    const rank = R(); for (const [a, b, yaw] of P) stand({ rank, type: pick(ref ? (fest ? ADULT : MEN.concat('woman1', 'elder')) : kinds), x: a, z: b, yaw, clip: low ? pick(['sit', 'sittalk']) : pick(['talk', 'listen', 'stand']), ref }); break;
  }
  return out;
}
