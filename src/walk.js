// 走進去：用眼睛的高度自己走。電腦用 WASD 和滑鼠拖曳，手機用左下角搖桿；點地上也會走過去
import { V, clamp, ease, PI, ang } from './kit.js';
import { WALLS, GATES, blocked, groundAt, push, siteAt, toLine } from './plan.js';

const EYE = 1.2, KEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] };
export function makeWalk(camera, dom, stick) {
  const p = V(22, 4.5, 55), v = V(), keys = new Set(), W = { on: false, p, yaw: 0, pitch: -0.05, enter: 0, stage: null, crowd: null, tap: null, moved: 0, run: false, face: null, hop: 0 }; let look = null, joy = null, dragged = 0, down = null, bob = 0, goal = null, stuck = 0, jam = 0, eye = EYE, from = null;
  // 這一步能不能走：牆、房子、太高的落差、城牆、人
  function step(dx, dz) {
    let x = p.x + dx, z = p.z + dz; [x, z] = push(x, z, p.y, 0.27);
    // 前面是牆就停在六十公分外，畫面才不會只剩一片牆；前面走得過去（窄巷、門口）就不管；點地上走過去的也不管
    if (!goal) { const L = Math.hypot(dx, dz) || 1, ax = p.x + (dx / L) * 1.1, az = p.z + (dz / L) * 1.1, [bx, bz] = push(ax, az, p.y, 0.27); if (Math.hypot(bx - ax, bz - az) > 0.12) { const [qx, qz] = push(x, z, p.y, 0.6), [rx, rz] = push(qx, qz, p.y, 0.56), m = Math.hypot(qx - x, qz - z); if (m > 1e-3 && Math.hypot(rx - qx, rz - qz) < 0.03) { const u = Math.min(1, (L + 0.02) / m); x += (qx - x) * u; z += (qz - z) * u; } } }
    const wall = (L) => toLine(L, x, z) < 1.75; if (WALLS.some(wall) && !GATES.some(([a, b]) => Math.hypot(a - x, b - z) < 3.4)) return; const y = groundAt(x, z, p.y); if (y - p.y > 0.62 || p.y - y > 1.3) { if (dx && dz) { step(dx, 0); step(0, dz); } return; } const B = siteAt(p.x, p.z)?.box ?? [-118, 190, -168, 150]; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) return;
    const near = (px, pz, py, r) => { if (Math.abs(py - p.y) > 1.2) return; const a = x - px, b = z - pz, d = Math.hypot(a, b); if (d < r && d > 1e-3) { x = px + (a / d) * r; z = pz + (b / d) * r; } }; for (const f of Object.values(W.stage.fig)) if (f.on) near(f.root.position.x, f.root.position.z, f.root.position.y, 0.46); for (const a of W.crowd.list) if (!a.off && !a.line && a.dist < 9) near(a.x, a.z, a.y, 0.42); [x, z] = push(x, z, p.y, 0.22); const g = groundAt(x, z, p.y); if (Math.abs(g - p.y) > 1.3) return; W.moved += Math.hypot(x - p.x, z - p.z); p.x = x; p.z = z;
  }
  addEventListener('keydown', (e) => { if (!W.on || W.busy?.() || e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey) return; if (KEYS[e.code]) { keys.add(e.code); goal = null; e.preventDefault(); } if (e.code === 'ShiftLeft') W.run = true; if (e.code === 'Space' && !W.hop) { W.hop = 1; e.preventDefault(); } }); addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'ShiftLeft') W.run = false; }); addEventListener('blur', () => keys.clear());
  dom.addEventListener('pointerdown', (e) => { if (!W.on || look) return; look = [e.pointerId, e.clientX, e.clientY]; down = performance.now(); dragged = 0; }); addEventListener('pointermove', (e) => { if (look?.[0] === e.pointerId) { const dx = e.clientX - look[1], dy = e.clientY - look[2]; look[1] = e.clientX; look[2] = e.clientY; dragged += Math.abs(dx) + Math.abs(dy); const k = 3.4 / Math.min(innerHeight, 900); W.yaw += dx * k * 0.9; W.pitch = clamp(W.pitch + dy * k * 0.7, -1.1, 1.1); W.face = null; } if (joy?.[0] === e.pointerId) { const dx = e.clientX - joy[1], dy = e.clientY - joy[2], d = Math.hypot(dx, dy), m = Math.min(d, 42) / (d || 1); joy[3] = (dx * m) / 42; joy[4] = (-dy * m) / 42; stick.firstElementChild.style.transform = `translate(${dx * m}px, ${dy * m}px)`; goal = null; } });
  const up = (e) => { if (look?.[0] === e.pointerId) { look = null; if (dragged < 7 && performance.now() - down < 500) W.tap?.(e.clientX, e.clientY); } if (joy?.[0] === e.pointerId) { joy = null; stick.firstElementChild.style.transform = ''; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  stick.addEventListener('pointerdown', (e) => { const r = stick.getBoundingClientRect(); joy = [e.pointerId, r.left + r.width / 2, r.top + r.height / 2, 0, 0]; e.preventDefault(); e.stopPropagation(); });
  Object.assign(W, {
    start(x, z, yaw, ref = 99) { W.on = true; from = { p: camera.position.clone(), q: camera.quaternion.clone() }; p.set(x, groundAt(x, z, ref), z); eye = EYE; W.yaw = yaw + PI; W.pitch = -0.04; W.face = null; W.enter = 0; W.stop(); keys.clear(); },
    stop() { goal = null; v.set(0, 0, 0); }, end() { W.on = false; keys.clear(); look = joy = null; stick.firstElementChild.style.transform = ''; }, goTo(x, z) { goal = [x, z]; stuck = 0; },
    // 眼睛看向某一點
    lookAt(q) { W.face = q; },
    update(dt) {
      let sx = 0, sz = 0; for (const k of keys) { sx += KEYS[k][0]; sz += KEYS[k][1]; } if (joy) { sx += joy[3]; sz += joy[4]; } const s = Math.sin(W.yaw), c = Math.cos(W.yaw); let wx = -s * sz + c * sx, wz = -c * sz - s * sx; let l = Math.hypot(wx, wz);
      if (goal && !l) { wx = goal[0] - p.x; wz = goal[1] - p.z; l = Math.hypot(wx, wz); if (l < 0.25) { goal = null; l = 0; } else { const a = Math.atan2(-wx, -wz); if (l > 1.2 && !look && !W.face) W.yaw += ang(a - W.yaw) * Math.min(1, dt * 2.4); } }
      const sp = (W.run ? 5 : 3) * Math.min(1, l || 0), k = 1 - Math.exp(-dt * 11); v.x += ((l ? (wx / l) * sp : 0) - v.x) * k; v.z += ((l ? (wz / l) * sp : 0) - v.z) * k; const n = Math.max(1, Math.ceil((Math.hypot(v.x, v.z) * dt) / 0.12)), ox = p.x, oz = p.z; if (Math.hypot(v.x, v.z) > 0.03) for (let i = 0; i < n; i++) step((v.x * dt) / n, (v.z * dt) / n);
      const went = Math.hypot(p.x - ox, p.z - oz); if (goal) { stuck = went < sp * dt * 0.25 ? stuck + dt : 0; if (stuck > 0.5) goal = null; } if (went > 0.001 && (sx || sz)) W.face = null;
      // 太貼近牆，整個畫面就只剩牆：旁邊有空位的話，輕輕退到六十公分外
      if (l && !goal) { const [qx, qz] = push(p.x, p.z, p.y, 0.6), dx = qx - p.x, dz = qz - p.z; if (Math.hypot(dx, dz) > 0.02) { const [rx, rz] = push(qx, qz, p.y, 0.56); if (Math.hypot(rx - qx, rz - qz) < 0.03) { const u = 1 - Math.exp(-dt * 7); step(dx * u, dz * u); } } }
      // 對著牆一直走：過一秒，慢慢轉向旁邊走得過去的地方
      jam = (sz > 0.5 || (joy && joy[4] > 0.5)) && went < sp * dt * 0.35 ? jam + dt : Math.max(0, jam - dt * 3); if (jam > 0.9 && !look) { const clear = (a) => !blocked([p.x, p.y + 1, p.z], [p.x - Math.sin(a) * 2.6, p.y + 1, p.z - Math.cos(a) * 2.6], 0.2); for (let i = 1; i <= 7; i++) { const d = clear(W.yaw + i * 0.4) ? 1 : clear(W.yaw - i * 0.4) ? -1 : 0; if (d) { W.yaw += d * dt * 1.3; W.face = null; break; } } } const gy = groundAt(p.x, p.z, p.y); p.y += (gy - p.y) * (1 - Math.exp(-dt * 13)); bob += went * 4.4; W.speed = went / dt;
      if (W.face) { const f = W.face, a = Math.atan2(-(f.x - p.x), -(f.z - p.z)), b = Math.atan2(f.y - p.y - eye, Math.hypot(f.x - p.x, f.z - p.z)); W.yaw += ang(a - W.yaw) * (1 - Math.exp(-dt * 5)); W.pitch += (b - W.pitch) * (1 - Math.exp(-dt * 5)); }
      let j = 0; if (W.hop) { W.hop += dt * 2; const u = clamp((W.hop - 1) / 1); j = Math.sin(u * PI) * 0.36; if (u >= 1) W.hop = 0; } const g = Math.min(1, W.speed / 2.4); camera.position.set(p.x + Math.cos(W.yaw) * Math.sin(bob) * 0.012 * g, p.y + eye + Math.abs(Math.sin(bob)) * 0.028 * g + j, p.z - Math.sin(W.yaw) * Math.sin(bob) * 0.012 * g); camera.rotation.set(W.pitch, W.yaw, 0, 'YXZ');
      if (W.enter < 1 && from) { W.enter = Math.min(1, W.enter + dt / 1.5); const u = ease(W.enter), q = camera.quaternion.clone(), t = camera.position.clone(); camera.position.lerpVectors(from.p, t, u); camera.quaternion.slerpQuaternions(from.q, q, u); }
    },
  }); /* 寫在 Object.assign 裡的 getter 只會算一次，所以另外放 */ Object.defineProperty(W, 'going', { get: () => !!goal }); return W;
}
