// 鏡頭：三種高度，每一種都能轉一整圈、拉近拉遠、平移。演故事時由劇本帶，你一拖曳就讓給你
import * as THREE from 'three';
import { V, clamp, ease, lerp, PI, TAU, ang } from './kit.js';
import { blocked, lidded, land, siteAt } from './plan.js';

// at 看著哪裡、az 方位、el 仰角、r 多遠；els、rs 是能轉和拉的範圍；box 是能平移到多遠
export const HEIGHTS = {
  sky: { name: '高空', at: [24, 6, -20], az: -0.24, el: 0.5, r: 196, els: [0.2, 1.42], rs: [80, 270], box: [-100, 130, -140, 130] },
  street: { name: '街區', at: [20, 5, 46], az: 0.62, el: 0.5, r: 40, els: [0.14, 1.38], rs: [18, 78], box: [-90, 122, -124, 120] },
  yard: { name: '院子', at: [-3, 7, 50.4], az: 0.58, el: 0.42, r: 13.5, els: [0.03, 1.3], rs: [2.4, 19], box: [-60, 118, -124, 110] },
};
export function makeRig(camera, dom) {
  const cur = { t: V(...HEIGHTS.street.at), az: 0.4, el: 0.6, r: 60 }, goal = { t: cur.t.clone(), az: cur.az, el: cur.el, r: cur.r }, vel = { az: 0, el: 0 }; let key = 'street', move = null, lift = 0, idle = 99, on = true, held = false, fov = 38; const tmp = V(), look = V(), P = new Map(); let pinch = null, dragged = 0, down = null;
  const cb = { tap: null, touch: null }, H = () => HEIGHTS[key], wide = () => { const a = camera.aspect, k = Math.tan((fov * PI) / 360); return (Math.atan(k * clamp(1.42 / a, 1, 1.72)) * 360) / PI; };
  const bound = () => { const h = H(), b = siteAt(cur.t.x, cur.t.z)?.box ?? h.box; goal.el = clamp(goal.el, h.els[0], h.els[1]); goal.r = clamp(goal.r, h.rs[0], h.rs[1]); goal.t.x = clamp(goal.t.x, b[0], b[1]); goal.t.z = clamp(goal.t.z, b[2], b[3]); };
  const hold = () => { idle = 0; held = true; if (move) { move = null; copy(goal, cur); } cb.touch?.(); };
  const copy = (a, b) => { a.t.copy(b.t); a.az = b.az; a.el = b.el; a.r = b.r; };
  function pan(dx, dy) { const s = (2 * cur.r * Math.tan((camera.fov * PI) / 360)) / dom.clientHeight, c = Math.cos(cur.az), n = Math.sin(cur.az); goal.t.x += (-dx * c - (dy * n) / Math.max(0.35, Math.sin(cur.el))) * s; goal.t.z += (dx * n - (dy * c) / Math.max(0.35, Math.sin(cur.el))) * s; if (key !== 'sky') goal.t.y += (clamp(land(goal.t.x, goal.t.z) + 1, goal.t.y - 3, 30) - goal.t.y) * 0.02; bound(); }
  dom.addEventListener('pointerdown', (e) => { if (!on) return; P.set(e.pointerId, [e.clientX, e.clientY]); try { dom.setPointerCapture(e.pointerId); } catch { /* 有些裝置不支援 */ } dragged = 0; down = [e.clientX, e.clientY, performance.now(), e.button]; pinch = null; });
  dom.addEventListener('pointermove', (e) => { if (!on || !P.has(e.pointerId)) return; const p = P.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); dragged += Math.abs(dx) + Math.abs(dy); if (dragged < 5) return;
    if (P.size === 1) { hold(); if (down?.[3] === 2 || e.shiftKey || e.buttons === 4) return pan(dx, dy); const k = 4.4 / Math.min(dom.clientHeight, 900); goal.az -= dx * k; goal.el += dy * k * 0.8; vel.az = -dx * k; bound(); }
    else if (P.size === 2) { hold(); const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = Math.atan2(b[1] - a[1], b[0] - a[0]); if (pinch) { goal.r *= pinch.d / d; goal.az += ang(q - pinch.q); pan(m[0] - pinch.m[0], m[1] - pinch.m[1]); bound(); } pinch = { d, m, q }; } });
  const up = (e) => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); pinch = null; if (on && down && dragged < 6 && performance.now() - down[2] < 600 && down[3] !== 2) cb.tap?.(e.clientX, e.clientY); }; dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', (e) => { P.delete(e.pointerId); pinch = null; });
  dom.addEventListener('wheel', (e) => { if (!on) return; e.preventDefault(); hold(); goal.r *= Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -240, 240) * 0.0011); bound(); }, { passive: false }); dom.addEventListener('contextmenu', (e) => e.preventDefault());
  // 房子擋住時，把鏡頭抬高到看得見為止
  let probe = 0; function clear(dt) { probe -= dt; if (probe <= 0) { probe = 0.12; let need = 0; if (key !== 'sky') { const a = [cur.t.x, cur.t.y, cur.t.z]; for (; need < 1; need += 0.07) { const e = Math.min(1.45, cur.el + need), b = [a[0] + Math.sin(cur.az) * Math.cos(e) * cur.r, a[1] + Math.sin(e) * cur.r, a[2] + Math.cos(cur.az) * Math.cos(e) * cur.r]; if (!blocked(a, b, Math.min(1.2, cur.r * 0.3)) && !lidded(a, b)) break; } if (need >= 1) need = 0; } clear.goal = need; } lift += ((clear.goal ?? 0) - lift) * (1 - Math.exp(-dt * 4)); }
  const rig = {
    cur, goal, cb, get key() { return key; }, get idle() { return idle; }, get held() { return held; }, set held(v) { held = v; }, get on() { return on; }, set on(v) { on = v; P.clear(); }, get lift() { return lift; }, get moving() { return !!move; }, calm: false, shift: 0, get fov() { return wide(); }, set fov(v) { fov = v; },
    height(n) { key = n; },
    // 飛過去。to：{ at, az, el, r }；dur 0 是直接跳
    fly(to, dur = 1.8) { if (rig.calm) dur = 0; /* 系統設定了減少動態：直接切過去，不飛 */ const az = to.az ?? cur.az; if (!dur) { cur.t.copy(to.t ?? V(...to.at)); cur.az = az; cur.el = to.el ?? cur.el; cur.r = to.r ?? cur.r; copy(goal, cur); move = null; lift = 0; probe = 0; return; } move = { k: 0, dur, from: { t: cur.t.clone(), az: cur.az, el: cur.el + lift, r: cur.r }, to: { t: to.t ?? V(...to.at), az: cur.az + ang(az - cur.az), el: to.el ?? cur.el, r: to.r ?? cur.r }, up: Math.hypot((to.t?.x ?? to.at[0]) - cur.t.x, (to.t?.z ?? to.at[2]) - cur.t.z) }; lift = 0; },
    view(n, dur = 2) { const h = HEIGHTS[n]; key = n; held = false; rig.fly(h, dur); },
    update(dt) {
      idle += dt; if (move) { move.k = Math.min(1, move.k + dt / move.dur); const u = ease(move.k), a = move.from, b = move.to; cur.t.lerpVectors(a.t, b.t, u); cur.az = lerp(a.az, b.az, u); cur.r = Math.exp(lerp(Math.log(a.r), Math.log(b.r), u)) + Math.sin(u * PI) * Math.min(26, move.up * 0.16); cur.el = lerp(a.el, b.el, u) + Math.sin(u * PI) * Math.min(0.28, move.up * 0.004); copy(goal, cur); if (move.k >= 1) { move = null; } }
      else { if (!P.size && Math.abs(vel.az) > 1e-4) { goal.az += vel.az; vel.az *= Math.exp(-dt * 5); } else if (P.size) vel.az *= 0.6; const q = 1 - Math.exp(-dt * 10); cur.az += (goal.az - cur.az) * q; cur.el += (goal.el - cur.el) * q; cur.r += (goal.r - cur.r) * q; cur.t.lerp(goal.t, q); }
      clear(dt); const e = Math.min(1.5, cur.el + lift); tmp.set(Math.sin(cur.az) * Math.cos(e), Math.sin(e), Math.cos(cur.az) * Math.cos(e)).multiplyScalar(cur.r).add(cur.t); if (key !== 'sky') tmp.y = Math.max(tmp.y, land(tmp.x, tmp.z) + 0.5); camera.position.copy(tmp); camera.lookAt(look.copy(cur.t));
      const f = wide(); if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
    },
    turn(da, de) { hold(); goal.az += da; goal.el += de; bound(); }, zoom(k) { hold(); goal.r *= k; bound(); }, pan(dx, dy) { hold(); pan(dx, dy); },
  };
  return rig;
}
export { THREE, TAU };
