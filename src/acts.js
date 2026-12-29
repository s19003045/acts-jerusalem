// 動作庫。BASE 決定身體怎麼站坐，ARM 決定一隻手在做什麼，兩者可以任意搭配。
// 手的位置用「身體單位」：x 往外、y 從髖關節算起（肩 0.33、嘴 0.485）、z 往前
import { ease, lerp, PI, TAU } from './kit.js';
import { HIP } from './figure.js';
const { sin, cos, abs, max, min, floor } = Math, hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const U = (f, k, x, y, z, o) => f.hand(k, (k === 'L' ? x : -x) * f.s, f.hy + y * f.s, z * f.s, o);
const flat = (f, z = 0, w = 0.078) => { for (const [k, s] of [['L', 1], ['R', -1]]) f.foot(k, s * w * f.s, 0, z * f.s); };
const both = (g) => { g('L', 1); g('R', -1); };

export const BASE = {
  stand(f, c) { const w = sin(c.T * 0.42 + f.phase), b = sin(c.T * 1.7 + f.phase); f.hy = (HIP - 0.012) * f.s; f.body(f.hy + b * 0.003, { x: w * 0.014, roll: w * 0.02, side: -w * 0.03, lean: c.lean + b * 0.008 + c.nod, twist: c.twist, yaw: c.twist * 0.2 }); flat(f); },
  walk(f, c) { const S = 0.33 * f.s * (c.run ? 1.35 : c.old ? 0.75 : 1), p = (c.d / (2 * S)) * TAU, bob = abs(sin(p)) * (c.run ? 0.034 : 0.018); f.hy = (HIP - 0.02) * f.s; f.body(f.hy + bob, { roll: sin(p) * 0.045, side: -sin(p) * 0.04, yaw: sin(p) * 0.1, twist: -sin(p) * 0.16 + c.twist * 0.6, lean: c.lean + 0.03 + (c.run ? 0.12 : 0) }); for (const [k, s] of [['L', 0], ['R', PI]]) { const a = p + s, sw = cos(a) > 0; f.foot(k, (k === 'L' ? 1 : -1) * 0.062 * f.s, sw ? cos(a) * 0.07 * f.s * (c.run ? 1.5 : 1) : 0, sin(a) * S * 0.5, { out: 0.08, toe: sw ? sin(-a) * 0.35 : max(0, -sin(a)) * 0.3 }); } f.step = sin(p); },
  // 一跛一跛地走
  limp(f, c) { const S = 0.24 * f.s, p = (c.d / (2 * S)) * TAU, l = max(0, sin(p)); f.hy = (HIP - 0.03) * f.s; f.body(f.hy - l * 0.03, { roll: l * 0.1, side: -l * 0.1, lean: c.lean + 0.1, twist: c.twist * 0.6 }); for (const [k, s] of [['L', 0], ['R', PI]]) { const a = p + s, sw = cos(a) > 0; f.foot(k, (k === 'L' ? 1 : -1) * 0.07 * f.s, sw ? cos(a) * 0.05 * f.s : 0, sin(a) * S * (k === 'L' ? 0.5 : 0.34), { out: 0.12 }); } f.step = sin(p) * 0.6; },
  // 盤腿坐在墊子上；seat 是坐的高度
  sit(f, c) { f.lap = 1; const b = sin(c.T * 1.6 + f.phase); f.hy = (c.o.seat ?? 0.05) + 0.13 * f.s; f.body(f.hy, { lean: c.lean + 0.06 + b * 0.012 + c.nod, pitch: -0.04, twist: c.twist }); both((k, s) => f.foot(k, -s * 0.06 * f.s, (c.o.seat ?? 0.05) * 0.4, (0.2 + (s > 0 ? 0.03 : -0.02)) * f.s, { knee: 3.4, out: 1.2 })); },
  // 坐在長凳、台階或矮牆上
  bench(f, c) { const b = sin(c.T * 1.6 + f.phase), seat = c.o.seat ?? 0.42; f.hy = seat + 0.085 * f.s; f.body(f.hy, { z: -0.02, lean: c.lean + 0.05 + b * 0.012 + c.nod, pitch: -0.06, twist: c.twist }); const low = f.hy - 0.5 * f.s, sw = low > 0.03 ? sin(c.T * 3 + f.phase) * 0.05 : 0; both((k, s) => f.foot(k, s * 0.09 * f.s, max(0, low), (0.28 + s * (0.02 + sw)) * f.s, { knee: 0.12 })); },
  // 蹲下、單膝跪
  kneel(f, c) { f.hy = 0.36 * f.s; f.body(f.hy, { lean: c.lean + 0.14 + c.nod, twist: c.twist }); f.foot('L', 0.1 * f.s, 0, 0.17 * f.s); f.foot('R', -0.08 * f.s, 0.02, -0.2 * f.s, { toe: 0.9 }); },
  // 雙膝跪著禱告
  pray(f, c) { const b = sin(c.T * 1.2 + f.phase); f.hy = 0.335 * f.s; f.body(f.hy, { lean: c.lean + 0.12 + b * 0.02, twist: c.twist, pitch: 0.05 }); both((k, s) => f.foot(k, s * 0.075 * f.s, 0.03, -0.24 * f.s, { toe: 1.2 })); },
  // 坐在地上，兩條腿不能動
  lame(f, c) { const b = sin(c.T * 1.4); f.hy = 0.12 * f.s; f.body(f.hy, { lean: c.lean + 0.05 + b * 0.012, twist: c.twist, pitch: -0.05 }); f.foot('L', 0.1 * f.s, 0.02, 0.43 * f.s, { out: 0.5, knee: 0.8 }); f.foot('R', -0.06 * f.s, 0.02, 0.36 * f.s, { out: 0.7, knee: 1.2 }); },
  // 躺著：病人
  lie(f, c) { const b = sin(c.T * 1.1); f.hy = 0.17 * f.s; f.body(f.hy, { z: 0, pitch: -1.46, lean: 0.05 + b * 0.012 }); both((k, s) => f.leg(k, -0.04, 0.08, 0.06, 0.1)); },
  // 被拉著站起來：u 從 0（坐著）到 1（站好）
  rise(f, c) { const u = ease(Math.min(1, c.t / (c.o.dur ?? 2.2))), q = ease(Math.min(1, u * 1.25)); f.hy = lerp(0.12, HIP - 0.012, q) * f.s; f.body(f.hy, { z: lerp(0, 0.04, sin(u * PI)), lean: 0.05 + 0.4 * sin(q * PI), twist: 0 }); both((k, s) => f.foot(k, s * lerp(0.1, 0.08, u) * f.s, 0, lerp(0.38, 0, ease(Math.min(1, u * 1.7))) * f.s, { knee: lerp(1, 0.1, u) })); },
  // 跳
  jump(f, c) { const P = c.o.every ?? 0.82, u = ((c.t + (c.o.off ?? 0)) % P) / P, h = u < 0.24 || u > 0.92 ? 0 : sin(((u - 0.24) / 0.68) * PI), sq = u < 0.24 ? sin((u / 0.24) * PI) : u > 0.92 ? 0.35 : 0, H = (c.o.h ?? 0.3) * h; f.hy = (HIP - 0.02 - sq * 0.13) * f.s + H; f.body(f.hy, { lean: 0.06 + sq * 0.2 - h * 0.08, twist: sin(c.t * 2) * 0.1 }); both((k, s) => f.foot(k, s * 0.085 * f.s, H + h * 0.06 * f.s, (s * 0.05 * h - h * 0.05) * f.s, { toe: h * 0.6 })); f.air = h; },
  // 拍手踏步
  dance(f, c) { const p = c.T * PI * 1.5 + f.phase; f.hy = (HIP - 0.02) * f.s; f.body(f.hy + abs(sin(p)) * 0.03, { x: sin(p) * 0.03, roll: sin(p) * 0.06, side: -sin(p) * 0.08, lean: 0.03 }); for (const [k, s] of [['L', 0], ['R', PI]]) { const a = p + s; f.foot(k, (k === 'L' ? 1 : -1) * 0.08 * f.s, max(0, cos(a)) * 0.07, sin(a) * 0.05 * f.s, { toe: max(0, cos(a)) * 0.25 }); } },
  // 彎腰做事
  bend(f, c) { const b = sin(c.T * 1.5 + f.phase); f.hy = (HIP - 0.05) * f.s; f.body(f.hy, { lean: c.lean + 0.42 + b * 0.02, pitch: 0.24, z: -0.06, twist: c.twist }); flat(f); },
};

const lift = (u, a, b, c, d) => ease((u - a) / (b - a)) * (1 - ease((u - c) / (d - c))); // 0 → 1 → 0
export const ARM = {
  rest(f, k, c) { const b = sin(c.T * 1.7 + f.phase); U(f, k, 0.205, -0.035 + b * 0.003, 0.035); },
  swing(f, k) { const s = (k === 'L' ? -1 : 1) * (f.step ?? 0); U(f, k, 0.2, -0.02 + abs(s) * 0.03, 0.03 + s * 0.12); },
  run(f, k) { const s = (k === 'L' ? -1 : 1) * (f.step ?? 0); U(f, k, 0.2, 0.12 + s * 0.08, 0.1 + s * 0.17); },
  lap(f, k) { U(f, k, 0.09, 0.055, 0.21); },
  hold(f, k, c) { f.fingers(k, 'grip'); U(f, k, 0.11, 0.17 + sin(c.T * 1.3 + f.phase) * 0.006, 0.25); },
  // 把餅送進嘴裡
  eat(f, k, c) { const P = 4.6, u = ((c.T + f.phase) % P) / P, q = c.talk ? 0 : lift(u, 0.2, 0.36, 0.6, 0.8); f.fingers(k, 'grip'); U(f, k, lerp(0.08, 0.02, q), lerp(0.17, 0.4, q), lerp(0.25, 0.24, q)); if (u > 0.5 && u < 0.95) c.chew = true; },
  sip(f, k, c) { const P = 8, u = ((c.T + f.phase * 2.3) % P) / P, q = c.talk ? 0 : lift(u, 0.52, 0.64, 0.8, 0.93); f.fingers(k, 'grip'); U(f, k, lerp(0.12, 0.012, q), lerp(0.16, 0.42, q), lerp(0.25, 0.245, q)); f.tip = q * 0.62; f.up += q * 0.16; if (q > 0.6) c.shut = true; },
  // 說話時攤開手
  open(f, k, c) { f.fingers(k, 'open'); U(f, k, 0.25, 0.2 + sin(c.T * 3.2 + f.phase) * 0.02, 0.24, { flare: 0.7 }); f.aim(k, [k === 'L' ? 0.5 : -0.5, 0.18, 1], 1.2); },
  ask(f, k, c) { f.fingers(k, 'open'); U(f, k, 0.27, 0.22 + sin(c.T * 3) * 0.01, 0.17, { flare: 1 }); f.aim(k, [k === 'L' ? 0.8 : -0.8, 0.4, 0.5], 1.4); },
  wave(f, k, c) { const w = sin(c.T * 9) * 0.05; f.fingers(k, 'open'); U(f, k, 0.25 + w, 0.5, 0.12, { flare: 1 }); f.aim(k, [(k === 'L' ? 1 : -1) * (0.1 + w * 5), 1, 0.05]); },
  hip(f, k) { U(f, k, 0.175, 0.045, 0.03, { flare: 1.6, back: -0.9 }); },
  chin(f, k) { f.fingers(k, 'grip'); U(f, k, 0.03, 0.36, 0.2, { flare: 0.3 }); },
  heart(f, k, c) { f.fingers(k, 'open'); U(f, k, -0.03, 0.24 + sin(c.T * 2) * 0.004, 0.18, { flare: 1 }); },
  // 摀住嘴、摀住臉
  gasp(f, k, c) { f.fingers(k, 'open'); U(f, k, 0.05, 0.42 + sin(c.T * 3) * 0.004, 0.23, { flare: 1 }); f.aim(k, [k === 'L' ? -0.4 : 0.4, 1, 0]); },
  // 摀住耳朵；按住頭巾，不讓風吹走
  ears(f, k, c) { f.fingers(k, 'open'); U(f, k, 0.205, 0.475 + sin(c.T * 7) * 0.004, 0.07, { flare: 1.2 }); f.aim(k, [k === 'L' ? -0.5 : 0.5, 1, -0.1]); f.up -= 0.16; },
  cap(f, k, c) { f.fingers(k, 'open'); U(f, k, 0.12, 0.66 + sin(c.T * 9) * 0.008, 0.08, { flare: 1.3 }); f.aim(k, [k === 'L' ? -0.6 : 0.6, 0.9, 0]); f.up -= 0.14; },
  weep(f, k, c) { f.fingers(k, 'open'); U(f, k, 0.055, 0.46 + sin(c.T * 5) * 0.006, 0.23, { flare: 1 }); f.aim(k, [k === 'L' ? -0.2 : 0.2, 1, -0.2]); f.up -= 0.2; },
  clap(f, k, c) { const q = abs(sin(c.T * 7.5)); f.fingers(k, 'open'); U(f, k, 0.02 + q * 0.06, 0.26, 0.27, { flare: 1.1 }); f.aim(k, [0, 0.8, 0.6]); },
  cheer(f, k, c) { f.fingers(k, 'open'); U(f, k, 0.24, 0.56 + sin(c.T * 8 + f.phase) * 0.03, 0.08); f.aim(k, [k === 'L' ? 0.3 : -0.3, 1, 0]); },
  // 兩手合著，或舉起手來禱告（第一世紀的人多半舉著手禱告）
  fold(f, k, c) { f.fingers(k, 'open'); U(f, k, 0.022, 0.25 + sin(c.T * 1.2) * 0.004, 0.2, { flare: 1.1 }); f.aim(k, [0, 1, 0.45]); f.up -= 0.22; },
  raise(f, k, c) { f.fingers(k, 'open'); U(f, k, 0.24, 0.42 + sin(c.T * 1.1 + f.phase) * 0.012, 0.16, { flare: 1.2 }); f.aim(k, [k === 'L' ? 0.35 : -0.35, 1, 0.3], 1.4); f.up += 0.1; },
  // 講道：一隻手往前伸，慢慢帶著話的節奏
  preach(f, k, c) { const n = floor((c.T + f.phase) / 2.4), r = hash(n, f.phase * 7); f.fingers(k, 'open'); if (r < 0.4) { U(f, k, 0.24, 0.36 + sin(c.T * 3) * 0.025, 0.24, { flare: 0.8 }); f.aim(k, [k === 'L' ? 0.3 : -0.3, 0.7, 1], 0.6); } else if (r < 0.72) { U(f, k, 0.3, 0.27 + sin(c.T * 2.6) * 0.02, 0.2, { flare: 0.8 }); f.aim(k, [k === 'L' ? 1 : -1, 0.25, 0.8], 1.2); } else { f.fingers(k, 'point'); U(f, k, 0.17, 0.52, 0.12, { flare: 0.9 }); f.aim(k, [0, 1, 0.12]); } },
  // 指著、伸手去碰、放在別人身上
  point(f, k, c) { const [x, y, z] = c.world(...(c.o.p ?? [0, 1, 0])), S = (k === 'L' ? 1 : -1) * 0.14 * f.s, sy = f.hy + 0.33 * f.s, d = Math.hypot(x - S, y - sy, z) || 1, q = 0.36 * f.s + sin(c.T * 5) * 0.012; f.fingers(k, 'point'); f.hand(k, S + ((x - S) / d) * q, sy + ((y - sy) / d) * q, (z / d) * q); f.aim(k, [x - S, y - sy, z]); },
  reach(f, k, c) { const [x, y, z] = c.world(...(c.o.p ?? [0, 1, 0])); f.fingers(k, 'open'); f.hand(k, x, y, z, { flare: 0.7 }); },
  grab(f, k, c) { const [x, y, z] = c.world(...(c.o.p ?? [0, 1, 0])); f.fingers(k, 'grip'); f.hand(k, x, y, z, { flare: 0.6 }); },
  give(f, k, c) { f.fingers(k, 'grip'); U(f, k, 0.09, 0.2 + sin(c.T * 1.6) * 0.008, 0.33, { flare: 0.8 }); },
  // 提著天平
  balance(f, k, c) { f.fingers(k, 'grip'); U(f, k, 0.3, 0.33 + sin(c.T * 1.1 + f.phase) * 0.006, 0.3, { flare: 0.9 }); },
  carry(f, k, c) { f.fingers(k, 'grip'); U(f, k, 0.12, 0.13 + abs(f.step ?? 0) * 0.006, 0.26, { flare: 1 }); },
  hug(f, k, c) { const q = Math.max(0, sin(c.T * 1.1 + f.phase)); /* 隔一會兒，再抱緊一點 */ U(f, k, 0.09 - q * 0.022, 0.26 + (k === 'L' ? 0.07 : 0) + q * 0.01, 0.32 - q * 0.035, { flare: 1.5 }); },
  // 扶著頭上的水罐
  head(f, k) { f.fingers(k, 'open'); U(f, k, 0.15, 0.7, 0.02, { flare: 1.3 }); f.aim(k, [k === 'L' ? -0.5 : 0.5, 1, 0]); },
  staff(f, k, c) { f.fingers(k, 'grip'); U(f, k, 0.24, 0.16 + abs(f.step ?? 0) * 0.02, 0.17, { flare: 1 }); },
  spear(f, k, c) { f.fingers(k, 'grip'); U(f, k, 0.25, 0.22, 0.1, { flare: 1 }); },
  shield(f, k, c) { f.fingers(k, 'grip'); U(f, k, 0.2, 0.09, 0.15, { flare: 1.2 }); },
  // 討錢
  beg(f, k, c) { f.fingers(k, 'open'); U(f, k, 0.12, 0.23 + sin(c.T * 2.2) * 0.012, 0.36, { flare: 0.7 }); f.aim(k, [0, 0.35, 1], 1.5); },
  // 擘餅：兩手拿著，往兩邊分開
  break(f, k, c) { const q = ease((c.t - 1.4) / 0.7); f.fingers(k, 'grip'); U(f, k, lerp(0.03, 0.15, q), lerp(0.27, 0.23, q), 0.27, { flare: 1 }); },
  knead(f, k, c) { const a = c.T * 3 + (k === 'L' ? 0 : PI); U(f, k, 0.08, 0.05 + sin(a) * 0.03, 0.3 + cos(a) * 0.04); f.up -= 0.1; },
  // 鑿石頭
  carve(f, k, c) { const a = abs(sin(c.T * 4.4)); f.fingers(k, 'grip'); if (k === 'L') U(f, k, 0.03, 0.08, 0.3); else U(f, k, 0.03 + a * 0.06, 0.16 + a * 0.12, 0.29 - a * 0.05); f.up -= 0.18; },
  scroll(f, k, c) { f.fingers(k, 'grip'); U(f, k, 0.12, 0.2 + sin(c.T * 0.9) * 0.004, 0.27, { flare: 1.1 }); f.up -= 0.1; },
  // 吹號角
  blow(f, k, c) { f.fingers(k, 'grip'); if (k === 'R') U(f, k, 0.02, 0.44, 0.3, { flare: 1 }); else U(f, k, 0.05, 0.47, 0.42, { flare: 1 }); f.up += 0.16; c.shut = true; },
  folded(f, k) { U(f, k, k === 'L' ? -0.03 : -0.05, k === 'L' ? 0.17 : 0.2, 0.19, { flare: 1.5 }); },
  back(f, k) { U(f, k, 0.05, 0.06, -0.17, { flare: 1.2, back: -1 }); },
  spin(f, k, c) { f.fingers(k, 'grip'); U(f, k, 0.05, 0.12, 0.27); f.up -= 0.25; },
  // 聊天：輪流比手勢，沒輪到自己就放鬆
  chat(f, k, c) { const n = floor((c.T + f.phase * 5) / 2.6), r = hash(n, f.phase * 10 + (k === 'L' ? 3 : 0)); if (c.talk ? r < 0.7 : r < 0.12) ARM.open(f, k, c); else if (c.talk && r < 0.85) ARM.ask(f, k, c); else if (r > 0.93 && k === 'R') ARM.chin(f, k, c); else (c.low ? ARM.lap : ARM.rest)(f, k, c); },
};
// 表情：happy 是笑彎的眼睛，brow 眉毛高低，tilt 正的是生氣、負的是擔心
export const MOOD = { smile: { smile: 1, happy: 0, brow: 0.15, tilt: 0 }, happy: { smile: 1.25, happy: 1, brow: 0.7, tilt: 0 }, laugh: { smile: 1.2, happy: 1, brow: 0.9, tilt: 0 }, calm: { smile: 0.8, happy: 0, brow: 0, tilt: -0.15 }, worry: { smile: 0.6, happy: 0, brow: 0.5, tilt: -0.9 }, wow: { smile: 0.8, happy: 0, brow: 1.1, tilt: 0 }, angry: { smile: 0.55, happy: 0, brow: -0.3, tilt: 1 }, tease: { smile: 1.1, happy: 0, brow: 0.2, tilt: 0.6 }, sad: { smile: 0.55, happy: 0, brow: 0.3, tilt: -1 }, cry: { smile: 0.8, happy: 1, brow: 0.4, tilt: -1 }, pray: { smile: 0.8, happy: 0, brow: 0.1, tilt: -0.2, sleep: 1 }, grief: { smile: -0.75, happy: 0, brow: 0.45, tilt: -1.15, sleep: 1 } }; // cry 是喜極而泣，grief 是真的很難過；smile 是負的，嘴角就往下

// 把一個人在某一刻的姿勢擺好。舞台上的人、路上的人都用這個
export function pose(f, base, o, c, { mood = 'smile', talk = false, ly = 0, lp = 0, m = 0 } = {}) {
  const F = MOOD[mood] ?? MOOD.smile, now = c.T; f.up = 0; f.tip = 0; f.lap = 0; f.grip.L = f.grip.R = 0; f.air = 0; Object.assign(c, { o, base, talk, lean: (o.lean ?? f.lean ?? 0.02), nod: talk ? sin(now * 5.2) * 0.022 : 0, twist: ly * 0.3, old: (f.lean ?? 0) > 0.1, low: base === 'sit' || base === 'bench' || base === 'lame' || base === 'kneel' }); if (mood === 'laugh') c.nod += sin(now * 14) * 0.028 - 0.05;
  (BASE[base] ?? BASE.stand)(f, c); const move = base === 'walk' || base === 'limp', def = move ? (o.run ? 'run' : 'swing') : c.low ? 'lap' : base === 'pray' ? 'fold' : base === 'jump' ? 'cheer' : base === 'dance' ? 'clap' : 'rest';
  for (const k of 'RL') { let a = o[k] ?? def; if ((a === 'swing' || a === 'run') && !move) a = 'rest'; if (talk && o.g && (k === 'R' || o.g === 'ask' || o.g === 'raise')) a = o.g; (ARM[a] ?? ARM.rest)(f, k, c); }
  const still = F.sleep || base === 'lie' ? 0.3 : 1; f.look(Math.max(-0.6, Math.min(0.8, lp - f.up + c.nod * 1.4 + sin(now * 0.7 + f.phase) * 0.02 * still - c.lean * 0.5 + (F.sleep ? 0.22 : 0) - (base === 'lie' ? 0.1 : 0))), Math.max(-0.98, Math.min(0.98, ly * 0.72)) + sin(now * 0.43 + f.phase * 2) * 0.05 * still, sin(now * 0.5 + f.phase) * 0.03 * still + (talk ? sin(now * 2.6) * 0.04 : 0) + (mood === 'laugh' ? sin(now * 14) * 0.02 : 0) + (c.song >= 0 ? sin(c.song * 1.805) * 0.07 : 0));
  Object.assign(f.face, { sleep: 0 }, F); f.face.open = talk && m < 0.92 ? 0.25 + 0.6 * abs(sin(now * 9.5) * sin(now * 4.1 + 1)) : c.song >= 0 ? 0.22 + 0.4 * abs(sin(c.song * 2.708 + 0.5)) /* 跟著歌的拍子張嘴 */ : c.chew ? 0.25 * abs(sin(now * 8)) : mood === 'laugh' ? 0.75 : mood === 'wow' ? 0.32 : 0; if (c.shut) { f.face.open = 0; f.face.smile = 0.55; }
}
export { min };
