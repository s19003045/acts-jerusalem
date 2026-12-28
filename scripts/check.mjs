// 檢查劇本：經文一個字都不能錯、每個人都在場、走路不穿牆、兩個人不疊在一起、鏡頭沒有被房子擋住
import fs from 'node:fs';
import { SCENES, DAYS } from '../src/script.js';
import { compile, whereAt, mobPlan, mobAt } from '../src/track.js';
import { TALES } from '../src/tales.js';
import { daily } from '../src/daily.js';
import { PLACES, push, groundAt, blocked, land, lineAt, lineLen } from '../src/plan.js';
import { ALLEYS } from '../src/alleys.js';
import { busy, zonesOf } from '../src/busy.js';
import { SONGS, HYMN } from '../src/music.js';
import { RANGE, midi } from '../src/instruments.js';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), V = JSON.parse(read('scripts/verses.json')), acts = read('src/acts.js'), names = (src, a, b) => new Set([...src.slice(src.indexOf(a), src.indexOf(b)).matchAll(/^ {2}([a-zA-Z0-9]+)(?:\(|:)/gm)].map((m) => m[1]));
const BASE = names(acts, 'export const BASE', 'const lift'), ARM = names(acts, 'export const ARM', 'export const MOOD'), MOOD = new Set([...acts.match(/export const MOOD = \{(.*)\};/)[1].matchAll(/([a-z]+): \{/g)].map((m) => m[1])), PROP = names(read('src/props.js'), 'const M = {', 'export const PROP'), looks = read('src/looks.js'), who = (t) => new Set([...t.matchAll(/(?:^ {2}|\), )([a-zA-Z0-9]+): (?:man|woman|guard|soldier|priest|greek|\{)/gm)].map((m) => m[1])), LOOK = who(looks.split('export const CROWD')[0]), TYPE = who(looks.split('export const CROWD')[1]), CLIP = new Set([...read('src/crowd.js').match(/const F = 40, CLIPS = \{[\s\S]*?\n\};/)[0].matchAll(/([a-z]+): \['/g)].map((m) => m[1]));
const people = fs.existsSync(new URL('../src/people.js', import.meta.url)) ? await import('../src/people.js') : null;
let bad = 0, warn = 0; const err = (id, m) => { bad++; console.log(`✗ ${id} ${m}`); }, note = (id, m) => { warn++; console.log(`  ${id} ${m}`); };
const clean = (s) => s.replace(/（[^）]*）/g, '').replace(/[\s　「」『』，。；：！？、─…]/g, ''); let verses = 0, lines = 0, total = 0, tales = 0;
// 經文的原文：徒的鍵是「章:節」，別卷書前面加書名
const REF = /^([\u4e00-\u9fff]{1,2}) (\d+):(\d+)(?:–(\d+))?$/, text = (ref) => { const m = ref?.match(REF); if (!m) return null; let t = ''; for (let v = +m[3]; v <= +(m[4] ?? m[3]); v++) t += V[`${m[1] === '徒' ? '' : `${m[1]} `}${m[2]}:${v}`] ?? ''; return t; };
const verbose = process.argv.includes('-v'), more = [];

const LIVE = DAYS.map((_, d) => d).flatMap((d) => [daily(d, false), daily(d, true)]);
for (const sc of [...SCENES, ...TALES, ...LIVE]) {
  let c; try { c = compile(sc); } catch (e) { err(sc.id, e.message); continue; } if (sc.tale) tales += c.len; else if (!sc.live) total += c.len; if (sc.live) c.len = 1; const kinds = new Set(Object.values(c.items).map((i) => i.kind));
  for (const id of Object.keys(c.tracks)) { if (!LOOK.has(id)) err(sc.id, `沒有這個人的造型：${id}`); if (people && !people.PEOPLE[id]) err(sc.id, `people.js 沒有介紹：${id}`); }
  for (const k of kinds) if (!PROP.has(k)) err(sc.id, `沒有這樣東西：${k}`);
  for (const [n, segs] of Object.entries(c.tracks)) for (const s of segs) { if (!['go', 'off'].includes(s.base) && !BASE.has(s.base)) err(sc.id, `${n} 沒有這個姿勢：${s.base}`); if (s.o.base && !BASE.has(s.o.base)) err(sc.id, `${n} 沒有這個走法：${s.o.base}`); for (const k of ['L', 'R']) if (s.o[k] && !ARM.has(s.o[k])) err(sc.id, `${n} 沒有這個手勢：${s.o[k]}`); if (s.o.mood && !MOOD.has(s.o.mood)) err(sc.id, `${n} 沒有這個表情：${s.o.mood}`); for (const k of ['p', 'look']) if (typeof s.o[k] === 'string' && !c.tracks[s.o[k]]) err(sc.id, `${n} 的 ${k} 指向不在場的 ${s.o[k]}`); if (['reach', 'grab', 'point'].some((a) => s.o.L === a || s.o.R === a) && !s.o.p) err(sc.id, `${n} 伸手但沒有目標`); }
  // ---- 台詞 ----
  for (const b of c.beats) { if (!b.text) continue; lines++; const o = sc.beats[b.i][2] ?? {}; if (b.who && b.who !== 'v' && b.who !== 'all' && b.who !== 'crowd') { if (!c.tracks[b.who]) err(sc.id, `第 ${b.i + 1} 拍：說話的 ${b.who} 不在場`); else if (whereAt(c.tracks[b.who], b.t + 0.6).off) err(sc.id, `第 ${b.i + 1} 拍：${b.who} 說話時還沒上場`); } if ((b.who === 'all' || b.who === 'crowd') && !o.at) err(sc.id, `第 ${b.i + 1} 拍：群眾的對話框沒有位置`); if (o.g && !ARM.has(o.g)) err(sc.id, `第 ${b.i + 1} 拍：沒有手勢 ${o.g}`); if (o.mood && !MOOD.has(o.mood)) err(sc.id, `第 ${b.i + 1} 拍：沒有表情 ${o.mood}`);
    if (b.kind === 'verse') { verses++; const t = text(b.ref); if (t === null) { err(sc.id, `第 ${b.i + 1} 拍：經文沒有出處`); continue; } if (!clean(t).includes(clean(b.text))) err(sc.id, `${b.ref} 和經文不一樣：\n    劇本：${b.text}\n    經文：${t}`); } if (b.text.length > 46) note(sc.id, `第 ${b.i + 1} 拍有 ${b.text.length} 個字，有點長`); }
  // ---- 走位 ----
  for (const [n, segs] of Object.entries(c.tracks)) for (const s of segs) { if (s.base === 'off') continue; const P = s.P ?? [[s.x, s.z]], Y = s.Y ?? [s.y]; let hit = null, step = 0; P.forEach(([x, z], i) => { const q = push(x, z, Y[i], 0.16), d = Math.hypot(q[0] - x, q[1] - z); if (d > 0.09 && !hit) hit = [x, z, d]; if (i) step = Math.max(step, Math.abs(Y[i] - Y[i - 1])); }); if (hit) err(sc.id, `${n} 在 ${s.t.toFixed(1)} 秒碰到牆（${hit[0].toFixed(1)}, ${hit[1].toFixed(1)}）深 ${hit[2].toFixed(2)}`); if (step > 0.62) err(sc.id, `${n} 在 ${s.t.toFixed(1)} 秒的路上跳了 ${step.toFixed(2)} 公尺`); }
  // ---- 有沒有人疊在一起 ----
  const ids = Object.keys(c.tracks), seen = new Set(); for (let t = 0; t < c.len; t += 0.2) { const w = ids.map((n) => whereAt(c.tracks[n], t)); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { if (w[i].off || w[j].off) continue; const d = Math.hypot(w[i].x - w[j].x, w[i].z - w[j].z), dy = Math.abs(w[i].y + (w[i].s.o.y ?? 0) - w[j].y - (w[j].s.o.y ?? 0)), k = `${ids[i]}|${ids[j]}`; if (dy < 1 && d < (w[i].moving || w[j].moving ? 0.3 : 0.42) && !seen.has(k)) { seen.add(k); err(sc.id, `${ids[i]} 和 ${ids[j]} 在 ${t.toFixed(1)} 秒太近（${d.toFixed(2)}）`); } } }
  // ---- 群眾 ----
  for (const [n, m] of Object.entries(c.mobs)) { const plan = mobPlan(c, n), want = m.spots ? m.spots.length : m.n; if (plan.length < want * 0.8) note(sc.id, `群眾 ${n} 只排得下 ${plan.length}／${want} 人`); for (const T of m.types) if (!TYPE.has(T)) err(sc.id, `沒有這種路人：${T}`); for (const e of m.tr) for (const q of [e[1]].flat()) if (!CLIP.has(q)) err(sc.id, `群眾 ${n} 沒有動作 ${q}`); let inWall = 0; for (const p of plan) { const y = p.h ?? groundAt(p.x, p.z, m.ref ?? 99), q = push(p.x, p.z, y, 0.16); if (Math.hypot(q[0] - p.x, q[1] - p.z) > 0.1) inWall++; } if (inWall) err(sc.id, `群眾 ${n} 有 ${inWall} 人站在牆裡`); mobAt(m, plan[0], 1); }
  // ---- 鏡頭 ----
  c.cams.forEach(([t, [at, az, el, r]], i) => { const w = typeof at === 'string' ? (c.tracks[at] ? whereAt(c.tracks[at], t + 1.5) : null) : { x: at[0], y: at[1] - 0.95, z: at[2] }; if (!w) return err(sc.id, `鏡頭 ${i} 看的 ${at} 不在場`); const a = [w.x, w.y + 0.95, w.z], b = [a[0] + Math.sin(az) * Math.cos(el) * r, a[1] + Math.sin(el) * r, a[2] + Math.cos(az) * Math.cos(el) * r], k = blocked(a, b, 0.4); if (k) note(sc.id, `鏡頭 ${i}（${t.toFixed(0)} 秒）被擋住：${k.toFixed(2)}，看 ${typeof at === 'string' ? at : at.map((v) => v.toFixed(1))}`); if (b[1] < land(b[0], b[2]) + 0.2) note(sc.id, `鏡頭 ${i} 在地底下`); });
  // ---- 多出來的路人：不站在牆裡、不靠近主角；安息日和晚上沒有 ----
  { const hour = sc.hour ?? (sc.night ? 20.2 : 9 + (sc.day % 3) * 0.6), L = busy(sc.day, hour, { quiet: sc.quiet, clear: sc.clear, skip: sc.skip, zones: zonesOf(c, sc.live) }), us = Object.values(c.tracks).flatMap((s) => s.filter((q) => q.base !== 'off')), far = sc.live ? 1.2 : 2.6; let wall = 0, close = 0; if (L.length && (sc.day % 7 === 6 || hour > 18)) err(sc.id, `安息日和晚上不該加路人，現在有 ${L.length} 人`); if (!sc.night) more[sc.day] = Math.max(more[sc.day] ?? 0, L.length);
    for (const a of L) { if (!TYPE.has(a.type)) err(sc.id, `沒有這種路人：${a.type}`); if (!CLIP.has(a.clip)) err(sc.id, `路人沒有動作 ${a.clip}`); const P = []; if (a.line) for (let d = a.lo; d <= a.hi; d += 1) { const p = lineAt(a.line, d); P.push([p.x + Math.cos(p.yaw) * a.side, p.z - Math.sin(p.yaw) * a.side]); } else { P.push([a.x, a.z]); const q = push(a.x, a.z, groundAt(a.x, a.z, a.ref), 0.2); if (Math.hypot(q[0] - a.x, q[1] - a.z) > 0.05) wall++; } if (P.some(([x, z]) => us.some((u) => Math.hypot(u.x - x, u.z - z) < far - 0.6))) close++; }
    if (wall) err(sc.id, `有 ${wall} 個路人站在牆裡`); if (close) err(sc.id, `有 ${close} 個路人太靠近主角`); }
  if (verbose) console.log(`${sc.id} ${sc.title} ${c.len.toFixed(0)} 秒 ${c.beats.length} 拍`);
}
for (const [i, L] of ALLEYS.entries()) for (let d = 0; d < lineLen(L); d += 0.3) { const p = lineAt(L, d), q = push(p.x, p.z, land(p.x, p.z), 0.28); if (Math.hypot(q[0] - p.x, q[1] - p.z) > 0.05) { err('巷子', `第 ${i + 1} 條會撞到房子，請重跑 node scripts/alleys.mjs`); break; } }
if (more[0] !== Math.max(...more)) err('路人', '五旬節應該是最擠的一天');
for (const [i, c] of (people?.CARDS ?? []).entries()) { if (!clean(text(c.verse[1]) ?? '').includes(clean(c.verse[0]))) err('卡片', `第 ${i + 1} 天的經文 ${c.verse[1]} 不一樣`); }
// ---- 小故事：每個地方都要有一篇；掛在誰身上，誰就要有介紹；經文、想一想、真的還是想像都要寫 ----
for (const t of TALES) { if (!clean(text(t.verse?.[1]) ?? '').includes(clean(t.verse?.[0] ?? '？？'))) err(t.id, `卡片的經文 ${t.verse?.[1]} 不一樣`); if (!t.think || !t.facts?.some((f) => f[0] === 'no')) err(t.id, '沒有寫想一想，或沒有寫哪裡是想像的'); for (const id of t.who) { if (!people?.PEOPLE[id]) err(t.id, `沒有介紹：${id}`); if (!t.cast[id]) err(t.id, `${id} 不在自己的小故事裡`); } if (t.place && !PLACES[t.place]) err(t.id, `沒有這個地方：${t.place}`); }
for (const k of Object.keys(PLACES)) if (!TALES.some((t) => t.place === k)) err('小故事', `${PLACES[k].name}沒有小故事`);
// ---- 曲子：琴上沒有的弦、笛子沒有的指孔不能用；每小節拍數要對；同一個時間只有一條旋律 ----
for (const [mood, L] of Object.entries(SONGS)) for (const S of L) { const id = `曲子「${S.name}」`; for (const n of (S.low ?? '').split(' ').filter(Boolean)) if (!RANGE.nevel.includes(midi(n))) err(id, `大琴沒有 ${n} 這條弦`); if (mood === 'rest' && (S.beat || S.low || S.parts.some((p) => p.by !== 'voices'))) err(id, '安息日不奏樂器'); S.parts.forEach((P, k) => { const R = P.by === 'voices' ? null : RANGE[P.by === 'single' ? 'halil' : P.by]; if (P.m && P.by !== 'voices' && !R) err(id, `沒有這種樂器：${P.by}`); (P.m ?? []).forEach((B, i) => { const at = `第 ${k + 1} 段第 ${i + 1} 小節`, sum = B.reduce((s, n) => s + n[1], 0); if (S.n && Math.abs(sum - S.n) > 1e-6) err(id, `${at} 有 ${sum} 拍，應該是 ${S.n} 拍`); for (const [m] of B) if (m != null && ((R && !R.includes(m)) || (P.echo && !RANGE.kinnor.includes(m)))) err(id, `${at} 用了樂器上沒有的音 ${m}`); }); }); }
{ const N = [...HYMN.call, ...HYMN.answer].map((n) => n[0]).filter((m) => m != null); if (Math.max(...N) - Math.min(...N) > 12) err('大家唱的歌', '超過八度，小孩和大人唱不到一起'); }
for (const sc of [...SCENES, ...TALES]) if (sc.tune && !SONGS[sc.tune]) err(sc.id, `沒有這種配樂：${sc.tune}`);
if (people) for (const [k, p] of Object.entries(people.PEOPLE)) if (!p.name) err('people', `${k} 沒有名字`);
console.log(`${SCENES.length} 幕、${TALES.length} 篇小故事，${lines} 句，其中經文 ${verses} 句逐字比對；全部看完約 ${(total / 60).toFixed(1)} 分鐘（${DAYS.length} 天），小故事 ${(tales / 60).toFixed(1)} 分鐘`); console.log(bad ? `有 ${bad} 個錯` : warn ? `沒有錯，${warn} 個提醒` : '全部通過'); process.exit(bad ? 1 : 0);
