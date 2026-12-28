// 舞台：照著時間軸擺好每一個人、每一樣手上的東西、每一個群眾
import * as THREE from 'three';
import { V, clamp, ease, PI, TAU } from './kit.js';
import { MOOD, pose } from './acts.js';
import { dress } from './cast.js';
import { LOOK } from './looks.js';
import { makeProp } from './props.js';
import { HALF } from './music.js'; // 領唱唱多久，大家才接著唱
import { whereAt, last, mobPlan, mobAt, ang } from './track.js';

const BUSY = new Set(['point', 'reach', 'grab', 'knead', 'carve', 'hug', 'break', 'scroll', 'blow']), REST = new Set(['pray', 'sad', 'cry', 'grief']), tmp = V(), T2 = V(), E = new THREE.Euler(), tint = (h) => new THREE.Color().setHSL(h[0], h[1], h[2]);
const CLOTH = ['#e8dcc0', '#d9c39a', '#b98a62', '#a8604a', '#94504a', '#8f9a70', '#6a857e', '#7a93a2', '#8f8198', '#cfae74', '#c2a08c', '#8a7a68', '#f0e6d0', '#a4b4a6'].map((c) => new THREE.Color(c));

export class Stage {
  constructor(scene, crowd) { this.scene = scene; this.crowd = crowd; this.fig = {}; this.props = new Map(); this.show = null; this.t = 0; this.on = false; this.line = null; this.talkers = {}; this.gaze = null; this.items = []; this.mobs = []; this.lamps = []; this.frustum = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.ball = new THREE.Sphere(V(), 1.1); this.me = null; }
  person(id) { let f = this.fig[id]; if (!f) { f = this.fig[id] = dress(id, LOOK[id]); f.lean = LOOK[id].lean; f.root.visible = false; f.on = false; this.scene.add(f.root); } return f; }
  prop(name, kind) { const k = `${name}|${kind}`; let m = this.props.get(k); if (!m) { m = makeProp(kind); m.visible = false; this.scene.add(m); this.props.set(k, m); } return m; }
  // 換一幕。show 是 compile() 的結果；live 是沒在演故事時的日常
  load(show, t = 0) {
    this.show = show; this.t = t; this.snap = true; this.line = null; for (const f of Object.values(this.fig)) { f.on = false; f.root.visible = false; } for (const m of this.props.values()) m.visible = false; this.crowd.clear('mob');
    for (const id in show.tracks) this.person(id); this.items = Object.entries(show.items).map(([n, it]) => ({ n, tr: it.tr, m: this.prop(n, it.kind), kind: it.kind, i: -1, mix: 1, from: V(), p: V() }));
    this.mobs = Object.entries(show.mobs).map(([n, m]) => ({ m, list: (m.plan ?? mobPlan(show, n)).map((p) => ({ p, a: this.crowd.add({ tag: 'mob', manual: true, off: true, type: p.type, x: p.x, z: p.z, yaw: p.yaw, ref: m.ref, h: p.h, clip: 'stand', phase: p.r, tint: CLOTH[Math.floor(p.late * CLOTH.length)] }) })) }));
  }
  seek(t) { this.t = clamp(t, 0, this.show.len); this.snap = true; for (const g of this.mobs) for (const o of g.list) o.a.y = undefined; }
  at(id, t = this.t) { const s = this.show?.tracks[id]; return s ? whereAt(s, t) : null; }
  // 走路的人遇到你會往旁邊讓一步
  pass(f, w, dt) { const M = this.me, sx = Math.sin(w.yaw), cz = Math.cos(w.yaw), dx = w.x - M.x, dz = w.z - M.z, far = Math.abs(dx * sx + dz * cz), lat = dx * cz - dz * sx; let want = 0; if (w.moving && far < 2.2 && Math.abs(lat) < 0.95) { f.side ||= lat >= 0 ? 1 : -1; want = f.side * (0.95 - f.side * lat) * (1 - ease((far - 0.6) / 1.6)); } else f.side = 0; f.dodge = (f.dodge ?? 0) + (want - (f.dodge ?? 0)) * (1 - Math.exp(-dt * 5)); w.x += cz * f.dodge; w.z -= sx * f.dodge; }
  beat(t = this.t) { let r = null; for (const b of this.show?.beats ?? []) if (b.t <= t) r = b; return r; }
  update(dt, now, cam) {
    const S = this.show; if (!S) return; const t = this.t, snap = this.snap; this.snap = false; const b = this.beat(), live = b && b.text && t < b.t1 && b.who && b.who !== 'v' ? b : null; this.line = live; const sg = S.fx.find((f) => f[2] === 'song' && t >= f[0] && t < f[0] + f[1]), song = sg && t - sg[0]; const m0 = live ? (t - live.t) / Math.max(0.5, live.t1 - live.t - 0.4) : 1;
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.lamps.length = 0; const say = this.say; // 走進去時，單獨跟你說話的人
    const spk = live ? S.sc.voices?.[live.who] ?? live.who : null, sf = spk && this.fig[spk]?.on ? this.fig[spk] : null;
    for (const id in S.tracks) {
      const f = this.fig[id], w = whereAt(S.tracks[id], t); f.on = !w.off; if (w.off) { f.root.visible = false; f.fresh = true; continue; }
      const s = w.s, o = s.o, P = f.root.position, talk = (live && (spk === id || (live.who === 'all' && !REST.has(o.mood)))) || say?.id === id, face = say?.id === id; const base = w.moving ? o.base ?? 'walk' : s.base === 'go' ? o.then ?? 'stand' : s.base; let yaw = w.yaw;
      // 舞台劇的老規矩：說話的人側過來一點，讓觀眾看得到臉。站著的先轉身體，再轉頭；坐著的只轉頭
      let out = null; if (this.front && spk === id && !w.moving && !REST.has(o.mood) && base !== 'pray') { const a = ang(Math.atan2(cam.position.x - w.x, cam.position.z - w.z) - yaw), n = Math.abs(a); if (n < 2.6) { const turn = base === 'stand' && !BUSY.has(o.R) ? clamp(n - 0.72, 0, 0.5) : 0; yaw += Math.sign(a) * turn; out = Math.sign(a) * (n - turn); } }
      if ((face || this.gaze === id) && !w.moving && (base === 'stand' || base === 'dance') && !BUSY.has(o.R)) yaw += clamp(ang(Math.atan2(cam.position.x - w.x, cam.position.z - w.z) - yaw), -1.7, 1.7); if (this.me) this.pass(f, w, dt);
      const first = snap || f.fresh || Math.hypot(P.x - w.x, P.z - w.z) > 1.6; f.fresh = false; const gy = w.y + (o.y ?? 0), R = f.root.rotation; if (first) { P.set(w.x, gy, w.z); R.y = yaw; } else { const q = 1 - Math.exp(-dt * (w.moving ? 24 : 8)); P.x += (w.x - P.x) * q; P.z += (w.z - P.z) * q; P.y += (gy - P.y) * (1 - Math.exp(-dt * 13)); R.y += ang(yaw - R.y) * (1 - Math.exp(-dt * 7)); }
      this.ball.center.set(P.x, P.y + 0.75, P.z); f.near = cam.position.distanceTo(this.ball.center); f.hid = !!(this.hide && f.near < 9 && spk !== id && this.star !== id && this.hide(this.ball.center)); f.root.visible = this.frustum.intersectsSphere(this.ball) && f.near < 200 && !f.hid; f.mesh.castShadow = f.near < 60; if (f.root.visible) f.lod(f.near); f.mesh.userData.d = f.near; f.line.visible = f.near < 26; if (!f.root.visible && !first && f.near > 26) continue; f.root.updateMatrixWorld(true);
      const inv = this.m.copy(f.root.matrixWorld).invert(), c = { T: now, song: o.sing === 'lead' || (o.sing && (song >= HALF || sg?.[1] < HALF * 2)) ? song : undefined, t: t - s.t - (s.base === 'go' && !w.moving ? s.arrive - s.t : 0), d: w.d, run: o.run, world: (x, y, z) => V(x, y, z).applyMatrix4(inv).toArray() }; if (typeof o.p === 'string' && this.fig[o.p]) { const g = this.fig[o.p], q = g.bones[o.part ?? 'chest']; const to = q.getWorldPosition(tmp).add(T2.set(...(o.off ?? [0, 0, 0]))).applyMatrix4(inv).toArray(); /* 現在就算好：等一下看人的時候，tmp 會被換掉 */ c.world = () => to; o.pt ??= 1; }
      // 看哪裡：指定的人 → 正在說話的人 → 前方
      let L = null; const tgt = o.look; if (face || this.gaze === id) L = cam.position; else if (typeof tgt === 'string') { if (this.fig[tgt]?.on) L = this.fig[tgt].eye(tmp); } else if (tgt) L = tmp.set(...tgt); else if (tgt === undefined && sf && sf !== f && !w.moving && !REST.has(o.mood) && f.near < 40) { const g = sf.root.position; if (Math.hypot(g.x - P.x, g.z - P.z) < 11 && Math.abs(g.y - P.y) < 3) { L = sf.eye(tmp); if (Math.abs(ang(Math.atan2(g.x - P.x, g.z - P.z) - R.y)) > 1.9) L = null; } }
      let ly = 0, lp = 0; if (L) { T2.copy(L).applyMatrix4(inv); const ey = (f.hy ?? 0.64) + 0.59 * f.s; ly = clamp(Math.atan2(T2.x, T2.z), -1.35, 1.35); lp = clamp(-Math.atan2(T2.y - ey, Math.hypot(T2.x, T2.z)), -0.6, 0.75); } if (out !== null) ly = clamp(clamp(ly, out - 0.8, out + 0.8), -1.1, 1.1); /* 看著對方，但臉不離觀眾太遠 */ const k = 1 - Math.exp(-dt * 6); f.ly = first ? ly : (f.ly ?? 0) + (ly - (f.ly ?? 0)) * k; f.lp = first ? lp : (f.lp ?? 0) + (lp - (f.lp ?? 0)) * k;
      const mood = (talk && (say?.id === id ? say.mood : live?.mood)) || o.mood || 'smile'; c.shut = c.chew = false; pose(f, base, talk && live?.g ? { ...o, g: live.g } : o, c, { mood: MOOD[mood] ? mood : 'smile', talk: !!talk, ly: f.ly, lp: f.lp, m: say?.id === id ? say.m : m0 });
      f.settle(first ? 1 : 1 - Math.exp(-dt * (w.moving || base === 'jump' ? 18 : 9)), dt, now); if (f.root.visible) f.root.updateMatrixWorld(true); else f.bones.hip.updateMatrixWorld(true);
    }
    // ---- 手上的東西 ----
    for (const it of this.items) {
      let i = it.tr.length - 1; while (i > 0 && it.tr[i][0] > t) i--; const [, how, who] = it.tr[i], m = it.m, f = typeof who === 'string' ? this.fig[who] : null; if (how === 'off' || t < it.tr[0][0] || (f && !f.on)) { m.visible = false; it.i = i; continue; } if (it.i !== i) { it.mix = it.i < 0 || !m.visible || snap ? 1 : 0; it.from.copy(m.position); it.i = i; } it.mix = Math.min(1, it.mix + dt * 3.4); m.visible = true; const H = m.userData.hold; E.set(0, 0, 0);
      if (how === 'at') { it.p.set(who[0], who[1] + (this.jump ? Math.abs(Math.sin(now * 17 + who[0] * 5)) * 0.07 * this.jump : 0), who[2]); E.y = who[3] ?? 0; } else { const ry = f.root.rotation.y; E.y = ry; if (how === 'head') { it.p.set(0, 0.3, 0).applyMatrix4(f.bones.head.matrixWorld); } else { if (how === 'two') f.palm('L', it.p).add(f.palm('R', tmp)).multiplyScalar(0.5); else f.palm(how, it.p); const h = H === 'head' ? [0, -0.1, 0.05] : H; tmp.set((how === 'two' ? 0 : how === 'L' ? -1 : 1) * h[0], h[1], h[2] * (how === 'two' ? 1 : 0.7)).multiplyScalar(f.s); E.x = -(f.tip ?? 0); it.p.add(tmp.applyEuler(E)); } m.scale.setScalar(1); if (!f.root.visible && (f.hid || f.near > 26)) m.visible = false; }
      m.rotation.copy(E); it.mix < 1 ? m.position.lerpVectors(it.from, it.p, ease(it.mix)) : m.position.copy(it.p); if (m.userData.flame && m.visible) this.lamps.push([m.position.clone().add(V(0, 0.09, 0.075).applyEuler(E)), 0.09, 1, it.p.x]);
    }
    // ---- 群眾 ----
    for (const { m, list } of this.mobs) for (const { p, a } of list) { const q = mobAt(m, p, t); a.off = !q; if (!q) { a.y = undefined; continue; } const far = a.x === undefined || snap || Math.hypot(a.x - q.x, a.z - q.z) > 2; a.x = q.x; a.z = q.z; a.yaw = q.yaw; if (far) { a.vy = q.yaw; a.y = undefined; } a.clip = q.clip; if (q.v) a.v = q.v; }
  }
}
export { last, PI, TAU, tint };
