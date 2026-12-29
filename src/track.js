// 把劇本變成時間軸。只有數字，不碰畫面，所以 npm run check 也能用同一份算法檢查。
// 走路算成一段一段的路，任何一秒都能直接問「這時候誰在哪、在做什麼」，才能快轉、倒退、跳到下一句
import { groundAt, lerp } from './plan.js';

const PI = Math.PI, TAU = PI * 2; export const ang = (a) => ((((a + PI) % TAU) + TAU) % TAU) - PI;
export const readTime = (s) => 1.5 + s.replace(/[，。！？「」『』、：；…\s]/g, '').length * 0.185 + (s.match(/[，。！？：；…]/g)?.length ?? 0) * 0.16;
const V0 = { walk: 1.05, limp: 0.62 };

// 一條路：每 0.35 公尺記一次高度，走樓梯才會一階一階跟著上去
function road(P, y0) { const D = [0], pts = [[...P[0]]], Y = [y0]; let y = y0; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.35)); for (let j = 1; j <= n; j++) { const k = j / n, x = lerp(ax, bx, k), z = lerp(az, bz, k); y = groundAt(x, z, y); pts.push([x, z]); D.push(D.at(-1) + L / n); Y.push(y); } } return { P: pts, D, Y, L: D.at(-1) }; }

export function compile(sc) {
  const tr = {}, st = {}, ref = sc.y ?? 99, beats = [], cams = [], fx = [], hours = [], gates = [], mobs = {}, items = {}; let t = 0;
  for (const [id, [x, z, yaw = 0, base = 'stand', o = {}]] of Object.entries(sc.cast)) { const y = groundAt(x, z, o.ref ?? ref); st[id] = { x, y, z, yaw, free: 0 }; tr[id] = [{ t: 0, base, o, x, y, z, yaw }]; }
  for (const [n, [kind, how, who]] of Object.entries(sc.items ?? {})) items[n] = { kind, tr: [[0, how, who]] };
  for (const [n, m] of Object.entries(sc.mobs ?? {})) mobs[n] = { ...m, tr: [[0, m.clip ?? 'stand', m.hidden ? 'hide' : 'here']] };
  if (sc.cam) cams.push([0, sc.cam, 0, sc.camM]); if (sc.hour !== undefined) hours.push([0, sc.hour]);
  sc.beats.forEach((b, i) => {
    const [who, text, o = {}] = b, t0 = t; let end = t0 + (text ? readTime(text) : 0) + (o.plain ? readTime(o.plain) * (o.tell ? 0.85 : 0.5) : 0) + (o.d ?? 0); const made = [];
    for (const [id, a] of Object.entries(o.do ?? {})) {
      const list = typeof a[0] === 'string' ? [a] : a, s = st[id]; if (!s) throw new Error(`${sc.id} 第 ${i + 1} 拍：${id} 不在這一幕`); let q = Math.max(t0, s.free);
      for (const act of list) {
        const [base, p, r] = act; if (base === 'wait') { q += p; continue; } const segs = tr[id]; let seg;
        if (base === 'go') { const pts = [[s.x, s.z], ...(typeof p[0] === 'number' ? [p] : p)], g = road(pts, s.y), oo = r ?? {}, v = oo.v ?? (oo.run ? 2.1 : V0[oo.base] ?? V0.walk); const e = pts.at(-1), f = pts.at(-2); s.x = e[0]; s.z = e[1]; s.y = g.Y.at(-1); s.yaw = oo.yaw ?? Math.atan2(e[0] - f[0], e[1] - f[1]); seg = { t: q, base: 'go', o: oo, ...g, v, arrive: q + g.L / v, x: s.x, y: s.y, z: s.z, yaw: s.yaw }; q = seg.arrive; if (!oo.bg) end = Math.max(end, q); }
        else { const oo = p ?? {}; if (oo.at) { [s.x, s.z] = oo.at; s.y = groundAt(s.x, s.z, oo.ref ?? 99); if (oo.at[2] !== undefined) s.yaw = oo.at[2]; } if (oo.yaw !== undefined) s.yaw = oo.yaw; seg = { t: q, base, o: oo, x: s.x, y: s.y, z: s.z, yaw: s.yaw }; }
        segs.push(seg); made.push([id, seg]); s.free = q;
      }
    }
    for (const [id, seg] of made) if (seg.o.face) { const f = typeof seg.o.face === 'string' ? st[seg.o.face] : { x: seg.o.face[0], z: seg.o.face[1] }; seg.yaw = Math.atan2(f.x - seg.x, f.z - seg.z); st[id].yaw = seg.yaw; }
    for (const [n, h] of Object.entries(o.give ?? {})) { if (!items[n]) items[n] = { kind: h?.[2] ?? n, tr: [[0, 'off']] }; if (h?.[2]) items[n].kind = h[2]; items[n].tr.push([t0 + (o.giveAt ?? 0), ...(h ? [h[0], h[1]] : ['off'])]); }
    for (const [n, c] of Object.entries(o.mob ?? {})) mobs[n].tr.push([t0, ...(Array.isArray(c) && (c[1] === 'here' || c[1] === 'gather' || c[1] === 'hide' || c[1] === 'leave') ? c : [c, 'here'])]);
    if (o.cam) { /* 轉的角度太大，用切的，不要繞一大圈 */ const p = cams.at(-1)?.[1], a = p ? Math.abs(Math.atan2(Math.sin(p[1] - o.cam[1]), Math.cos(p[1] - o.cam[1]))) : 0; cams.push([t0, o.cam, o.cut || (a > 1.2 && !o.pan && !o.turn) ? 0 : o.pan ?? 2.4, o.camM]); } if (o.hour !== undefined) hours.push([t0, o.hour]); if (o.gate !== undefined) gates.push([t0, o.gate]); for (const f of o.fx ? (Array.isArray(o.fx[0]) ? o.fx : [o.fx]) : []) fx.push([t0 + (f[2] ?? 0), f[1] ?? 4, f[0], f[3] ?? {}]);
    const t1 = end; beats.push({ i, t: t0, t1, who, text, plain: o.plain, tell: !!o.tell, mean: !!o.mean, ref: o.ref, kind: o.kind ?? (who === 'v' ? 'verse' : o.ref ? 'near' : 'mine'), mood: o.mood, g: o.g, label: o.label, mix: o.mix, bg: o.bg, big: o.big, turn: o.turn, by: [...new Set([...(who && who !== 'v' ? [who] : []), ...(typeof o.cam?.[0] === 'string' ? [o.cam[0]] : []), ...Object.keys(o.do ?? {})])] }); t = t1 + (o.gap ?? 0.35);
  });
  for (const m of Object.values(mobs)) m.tr.sort((a, b) => a[0] - b[0]); for (const it of Object.values(items)) it.tr.sort((a, b) => a[0] - b[0]);
  const rides = {}; for (const id of Object.keys(tr)) if (id[0] === '_') { rides[id.slice(1)] = tr[id]; delete tr[id]; } // 車子另外放
  return { id: sc.id, sc, len: t + (sc.tail ?? 1.4), beats, rides, tracks: tr, cams, fx, hours, gates, mobs, items };
}

export function whereAt(segs, t) {
  let i = segs.length - 1; while (i > 0 && segs[i].t > t) i--; const s = segs[i], r = { s, i, x: s.x, y: s.y, z: s.z, yaw: s.yaw, d: 0, moving: false, off: s.base === 'off' };
  if (s.base === 'go') { const d = (t - s.t) * s.v; if (d < s.L) { let a = 0, b = s.D.length - 1; while (b - a > 1) { const m = (a + b) >> 1; s.D[m] <= d ? (a = m) : (b = m); } const k = (d - s.D[a]) / (s.D[b] - s.D[a] || 1), p = s.P[a], q = s.P[b]; r.x = lerp(p[0], q[0], k); r.z = lerp(p[1], q[1], k); r.y = lerp(s.Y[a], s.Y[b], k); r.yaw = Math.atan2(q[0] - p[0], q[1] - p[1]); r.d = d; r.moving = true; } }
  return r;
}
// 直拿手機的鏡位：劇本有另外寫就用它；只看一個人的，不用退那麼遠，人才夠大
export const tallCam = (c) => c[3] ?? (typeof c[1][0] === 'string' ? [c[1][0], c[1][1], c[1][2], c[1][3] * 0.86] : c[1]);
export const last = (list, t) => { let r = null; for (const e of list) if (e[0] <= t) r = e; return r; };

// ---- 群眾演員：站哪裡、從哪裡來。用固定的亂數，每次都一樣 ----
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 3.3) * 43758.5453; return v - Math.floor(v); };
export function mobPlan(show, name) {
  const m = show.mobs[name], out = [], keep = [], seed = [...(show.id + name)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 9973; let k = 0; const R = () => hash(seed, ++k);
  for (const segs of [...Object.values(show.tracks), ...Object.values(show.rides)]) for (const s of segs) if (s.base !== 'off') { if (s.P) for (let i = 0; i < s.P.length; i += 2) keep.push(s.P[i]); keep.push([s.x, s.z]); }
  for (const [n, o] of Object.entries(show.mobs)) if (n !== name && o.plan) for (const p of o.plan) keep.push([p.x, p.z]);
  const ok = (x, z) => !keep.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.62) && !out.some((p) => Math.hypot(p.x - x, p.z - z) < (m.gap ?? 0.66)) && !(m.not ?? []).some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  if (m.spots) { m.plan = m.spots.slice(0, m.n ?? 99).map((p, i) => ({ i, type: m.types[Math.floor(R() * m.types.length)], r: R(), late: R(), from: [p.x, p.z], to: [p.x, p.z], ...p })); return m.plan; }
  for (let i = 0, tries = 0; i < m.n && tries < 4000; tries++) { let x, z; if (m.ring) { const [cx, cz, r0, r1, a0 = 0, a1 = TAU] = m.ring, r = Math.sqrt(lerp(r0 * r0, r1 * r1, (tries < 3000 ? (i + R()) / m.n : R()))), a = lerp(a0, a1, R()); x = cx + Math.sin(a) * r; z = cz + Math.cos(a) * r; } else { const [x0, x1, z0, z1] = m.rect; x = lerp(x0, x1, R()); z = lerp(z0, z1, R()); } if (!ok(x, z)) continue;
    const T = m.types, type = T[Math.floor(R() * T.length)], f = m.face, yaw = f ? Math.atan2(f[0] - x, f[1] - z) + (R() - 0.5) * 0.3 : m.yaw !== undefined ? m.yaw + (R() - 0.5) * 0.4 : R() * TAU, F = m.from ?? [[x, z]], g = F[Math.floor(R() * F.length)], E = m.to ?? F, h = E[Math.floor(R() * E.length)]; out.push({ i, x, z, yaw, type, r: R(), from: [g[0] + (R() - 0.5) * 1.6, g[1] + (R() - 0.5) * 1.6], to: [h[0] + (R() - 0.5) * 1.6, h[1] + (R() - 0.5) * 1.6], late: R() }); i++; }
  m.plan = out; return out;
}
export function mobAt(m, p, t) {
  const e = last(m.tr, t), tt = t - e[0] - p.late * (m.spread ?? 1.2), was = m.tr[m.tr.indexOf(e) - 1], one = (c) => (Array.isArray(c) ? c[Math.floor(p.r * 0.999 * c.length)] : c), v = (m.v ?? 1.1) * (0.88 + p.late * 0.3);
  if (e[2] === 'hide') return null; if (e[2] === 'here') return { x: p.x, z: p.z, yaw: p.yaw, clip: p.clip ?? one(tt < 0 && was ? was[1] : e[1]) };
  const [A, C] = e[2] === 'gather' ? [p.from, [p.x, p.z]] : [[p.x, p.z], p.to], D = Math.hypot(C[0] - A[0], C[1] - A[1]) || 0.01, d = tt * v; if (d < 0) return e[2] === 'gather' ? null : { x: p.x, z: p.z, yaw: p.yaw, clip: one(was?.[1] ?? 'stand') };
  if (d < D) return { x: lerp(A[0], C[0], d / D), z: lerp(A[1], C[1], d / D), yaw: Math.atan2(C[0] - A[0], C[1] - A[1]), clip: v > 1.7 ? 'run' : 'walk', v }; return e[2] === 'gather' ? { x: p.x, z: p.z, yaw: p.yaw, clip: one(e[1]) } : null;
}
