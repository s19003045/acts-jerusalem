// 路上的人。十種樣子，動作先烘成一張貼圖，一次就能畫上百個：近的有描邊，中間的簡單一點，遠的只剩一個小人
import * as THREE from 'three';
import { MeshDepthMaterial, RGBADepthPacking } from 'three';
import { painterly, ramp, skinInk, AIR, B, Q, V, PI, TAU, clamp, lerp, ang, dark } from './kit.js';
import { simplify, twin, setLod } from './detail.js';
import { Tailor, Figure, NAMES, HEAD } from './figure.js';
import { geometry, gown, lap } from './cast.js';
import { CROWD } from './looks.js';
import { pose } from './acts.js';
import { groundAt, push, lineAt, lineLen, rng, STREETS, STALLS, openOn, PLACES } from './plan.js';
import { busy } from './busy.js';

// ---- 動作 → 貼圖 ----
const F = 40, CLIPS = { // [底姿, 手, 表情, 一輪幾秒（walk 是走一個循環）]
  walk: ['walk', {}], old: ['walk', { R: 'staff', lean: 0.12 }], run: ['walk', { run: true }, 'happy'], carry: ['walk', { L: 'carry', R: 'carry' }], jar: ['walk', { R: 'head' }], stand: ['stand', {}], listen: ['stand', { L: 'folded', R: 'folded' }, 'calm'], talk: ['stand', { L: 'chat', R: 'chat', g: 'open' }, 'smile', true], wow: ['stand', { L: 'gasp', R: 'gasp' }, 'wow'], ask: ['stand', { L: 'ask', R: 'ask' }, 'worry', true], cheer: ['stand', { L: 'cheer', R: 'cheer' }, 'laugh'], clap: ['dance', { L: 'clap', R: 'clap' }, 'happy'], raise: ['stand', { L: 'raise', R: 'raise' }, 'pray'], sit: ['sit', { L: 'lap', R: 'lap' }], sittalk: ['sit', { L: 'lap', R: 'chat' }, 'smile', true], pray: ['pray', { L: 'fold', R: 'fold' }, 'pray'], bow: ['stand', { L: 'fold', R: 'fold', lean: 0.3 }, 'pray'], sell: ['stand', { L: 'rest', R: 'open' }, 'happy', true], work: ['bend', { L: 'knead', R: 'knead' }], bench: ['bench', {}], point: ['stand', { L: 'rest', R: 'cheer' }, 'wow', true],
};
const ROW = {}; Object.keys(CLIPS).forEach((k, i) => (ROW[k] = i));
let tex = null; const texel = { value: null }, H = Object.keys(CLIPS).length * F, W = NAMES.length * 3;
function bake(geo) {
  const f = new Figure('crowd', geo, {}), D = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat, inv = NAMES.map((_, i) => f.mesh.skeleton.boneInverses[i]), m = new THREE.Matrix4(); f.phase = 0.6; f.blink = 9; let row = 0;
  for (const [base, o, mood = 'smile', talk] of Object.values(CLIPS)) for (let i = 0; i < F; i++, row++) {
    const mv = base === 'walk', T = mv ? 2 : 1 + (i / (F - 1)) * 6, S = 0.33 * (o.run ? 1.35 : 1), c = { T, t: T, d: mv ? (i / F) * 2 * S : 0, run: o.run, world: (x, y, z) => [x, y, z] }; pose(f, base, o, c, { mood, talk }); f.settle(1, 1, 0); f.blink = 9; f.settle(1, 0, 0); f.root.updateMatrixWorld(true);
    NAMES.forEach((n, b) => { m.multiplyMatrices(f.bones[n].matrixWorld, inv[b]); const e = m.elements; for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) D[(row * W + b * 3 + r) * 4 + q] = half(e[q * 4 + r]); });
  }
  tex = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; texel.value = tex;
}
const VAT = `
  attribute vec4 skinIndex, skinWeight, aClip; attribute vec3 aTint; attribute float tn; uniform sampler2D uBones; uniform float uTime;
  mat4 vat() { float ph = fract(uTime * aClip.y + aClip.z), k = aClip.w > 0.5 ? abs(ph * 2.0 - 1.0) * ${(F - 1).toFixed(1)} : ph * ${F.toFixed(1)}; float a = floor(k), y0 = (aClip.x * ${F.toFixed(1)} + a + 0.5) / ${H.toFixed(1)}, y1 = (aClip.x * ${F.toFixed(1)} + (aClip.w > 0.5 ? min(a + 1.0, ${(F - 1).toFixed(1)}) : mod(a + 1.0, ${F.toFixed(1)})) + 0.5) / ${H.toFixed(1)}, u = fract(k); vec4 A = vec4(0.0), B = A, C = A;
    for (int i = 0; i < 4; i++) { float w = i == 0 ? skinWeight.x : i == 1 ? skinWeight.y : i == 2 ? skinWeight.z : skinWeight.w; if (w < 0.004) continue; float b = (i == 0 ? skinIndex.x : i == 1 ? skinIndex.y : i == 2 ? skinIndex.z : skinIndex.w) * 3.0; vec3 x = (vec3(b, b + 1.0, b + 2.0) + 0.5) / ${W.toFixed(1)}; float y = mix(y0, y1, step(0.5, u)); A += w * texture2D(uBones, vec2(x.x, y)); B += w * texture2D(uBones, vec2(x.y, y)); C += w * texture2D(uBones, vec2(x.z, y)); }
    return mat4(A.x, B.x, C.x, 0.0, A.y, B.y, C.y, 0.0, A.z, B.z, C.z, 0.0, A.w, B.w, C.w, 1.0); }
`;
const patchVS = (vs) => vs.replace('#include <common>', `${VAT}\n#include <common>`).replace('#include <beginnormal_vertex>', 'mat4 BM = vat(); vec3 objectNormal = mat3(BM) * vec3(normal);').replace('#include <begin_vertex>', `${vs.includes('#include <beginnormal_vertex>') ? '' : 'mat4 BM = vat();'} vec3 transformed = (BM * vec4(position, 1.0)).xyz;`).replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= mix(vec3(1.0), aTint, tn);');
function makeMats() {
  const mat = painterly(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }), { grain: 0.34, rim: true, bind: true }), pre = mat.onBeforeCompile; mat.onBeforeCompile = (sh) => { pre(sh); sh.uniforms.uBones = texel; sh.uniforms.uTime = AIR.time; sh.vertexShader = patchVS(sh.vertexShader); }; mat.customProgramCacheKey = () => 'crowd';
  const dep = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }); dep.onBeforeCompile = (sh) => { sh.uniforms.uBones = texel; sh.uniforms.uTime = AIR.time; let v = sh.vertexShader; if (v.includes('#include <beginnormal_vertex>')) v = v.replace(/#ifdef USE_DISPLACEMENTMAP[\s\S]*?#endif/, ''); sh.vertexShader = patchVS(v); }; dep.customProgramCacheKey = () => 'crowdDepth';
  const ink = skinInk.clone(); ink.uniforms.uBones = texel; ink.uniforms.uTime = AIR.time; ink.uniforms.uNear = AIR.near; ink.vertexColors = true; ink.vertexShader = skinInk.vertexShader.replace('#include <common>', `${VAT}\n#include <common>`).replace('#include <beginnormal_vertex>', 'mat4 BM = vat(); vec3 objectNormal = mat3(instanceMatrix) * mat3(BM) * vec3(normal);').replace('#include <begin_vertex>', 'vec3 transformed = (instanceMatrix * BM * vec4(position, 1.0)).xyz;').replace('#include <skinbase_vertex>', '').replace('#include <skinnormal_vertex>', '').replace('#include <skinning_vertex>', '');
  return { mat, dep, ink };
}
// 遠處的小人
function tiny() {
  const q = Q.k; Q.k = 0.5; const T = new Tailor(), S = gown({ wide: 1, folds: 0 }).S; T.on('head', (b) => b.line(0).ball(0.2, '#c08a60', 0, HEAD, 0, { seg: 14 }).ball(0.214, '#ffffff', 0, HEAD + 0.03, -0.03, { seg: 14, tint: 0.6, scale: [1, 0.95, 0.95] }));
  lap(T, { tunic: { c: '#ffffff' } }); T.robe((b) => { b.line(0); const P = []; for (const [y0, y1] of [[-0.46, -0.05], [-0.05, 0.3], [0.3, 0.41]]) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, c = ((i + 1) / 9) * TAU, A = S(a, y0), C = S(c, y0), D = S(c, y1), E = S(a, y1); P.push(...A, ...C, ...D, ...A, ...D, ...E); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); b.add(g, '#ffffff', 0, 0, 0, { tint: 1 }); });
  for (const k of 'LR') { T.limb(`u${k}`, `f${k}`, 0.19, [[0, 0.41], [0.035, 0.36], [0.05, 0.19], [0.05, 0], [0, -0.03]], '#e8dcc4', { seg: 10 }); T.on(`a${k}`, (b) => b.box(0.08, 0.05, 0.17, '#8a5a3c', 0, -0.085, 0.03)); T.on(`s${k}`, (b) => b.cyl(0.035, 0.03, 0.2, '#b98058', 0, -0.26, 0, { seg: 8 })); } Q.k = q; return T.build();
}

const DYE = ['#e8dcc0', '#d9c39a', '#b98a62', '#a8604a', '#94504a', '#8f9a70', '#6a857e', '#7a93a2', '#8f8198', '#cfae74', '#c2a08c', '#8a7a68', '#f0e6d0', '#a4b4a6'].map((c) => new THREE.Color(c));
const TYPES = Object.keys(CROWD), MAX = 46, FAR = 1200;

export function makeCrowd(scene) {
  const q0 = Q.k; Q.k = 0.72; const geo = {}; for (const t of TYPES) geo[t] = geometry({ ...CROWD[t], tight: true }); bake(geo.man1.clone()); Q.k = q0; for (const t of TYPES) simplify(geo[t], 0.9); const far = simplify(tiny(), 0.01), M = makeMats(), group = new THREE.Group(); scene.add(group);
  const inst = (g, max, mat, shadow) => { const x = twin(g); const m = new THREE.InstancedMesh(x, mat, max); m.count = 0; m.frustumCulled = false; m.raycast = () => {}; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const c = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), t = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); c.setUsage(THREE.DynamicDrawUsage); t.setUsage(THREE.DynamicDrawUsage); x.setAttribute('aClip', c); x.setAttribute('aTint', t); m.castShadow = shadow; m.receiveShadow = true; m.customDepthMaterial = M.dep; m.userData.skip = true; group.add(m); return { m, c, t, n: 0 }; };
  // 四段：貼近的畫完整、再來兩段有墨線、中段沒有墨線；畫面外的只留影子，用最簡單的一段
  const STEP = [[4.6, 1, true, 14], [10, 2, true, 24], [19, 3, true, MAX], [46, 4, false, MAX]], tiers = STEP.map(([, lod, line, max]) => Object.fromEntries(TYPES.map((t) => { const b = inst(geo[t], max, M.mat, true); b.max = max; b.m.userData.d = [0, 4.6, 10, 19][lod - 1]; setLod(b.m.geometry, lod); const G = b.m.geometry; let a0 = 0, n0 = 0; b.m.onBeforeShadow = () => { a0 = G.drawRange.start; n0 = G.drawRange.count; setLod(G, 4); }; b.m.onAfterShadow = () => G.setDrawRange(a0, n0); if (line) { const o = new THREE.InstancedMesh(b.m.geometry, M.ink, 1); o.instanceMatrix = b.m.instanceMatrix; o.frustumCulled = false; o.userData.skip = true; o.raycast = () => {}; group.add(o); b.o = o; } return [t, b]; }))); far.computeBoundingSphere(); const FARM = inst(far, FAR, M.mat, true);
  const ALL = [...tiers.flatMap((T) => Object.values(T)), FARM];
  const list = [], mx = new THREE.Matrix4(), qt = new THREE.Quaternion(), sc = V(), pv = V(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(V(), 1.2), posts = new Map(); let share = 1, fine = 1, turn = 0;
  const cell = (x, z) => Math.floor(x / 2) * 4096 + Math.floor(z / 2);
  // a：{ type, x, z, y?, yaw, clip, line, d, v, side }
  const add = (a) => { const s = CROWD[a.type].scale ?? 1; list.push({ yaw: 0, clip: 'stand', phase: Math.random(), tint: DYE[Math.floor(Math.random() * DYE.length)], s: s * (0.95 + Math.random() * 0.1), k: 0, y: undefined, ...a, vy: a.yaw ?? 0 }); return list.at(-1); };
  const put = (b, a, i) => { sc.setScalar(a.s); mx.compose(pv.set(a.x, a.y, a.z), qt.setFromAxisAngle(UP, a.vy), sc); mx.toArray(b.m.instanceMatrix.array, i * 16); const j = i * 4, C = b.c.array, mv = MOVE.has(a.clip); C[j] = ROW[a.clip] ?? ROW.stand; C[j + 1] = mv ? (a.v ?? 0.8) / (2 * 0.33 * a.s * (a.clip === 'run' ? 1.35 : 1)) : 1 / 12; C[j + 2] = a.phase; C[j + 3] = mv ? 0 : 1; const T = b.t.array; T[i * 3] = a.tint.r; T[i * 3 + 1] = a.tint.g; T[i * 3 + 2] = a.tint.b; };
  return {
    list, add, group, get share() { return share; }, set share(v) { share = v; }, set fine(v) { fine = v; }, // fine：多近才畫得細 // 多出來的人只畫幾成，跑不動的裝置少畫一點
    // 記住站著的人在哪裡，走路的人才會繞過去
    settle() { posts.clear(); for (const a of list) if (!a.line && !a.ring && !a.manual && !a.to) { const k = cell(a.x, a.z); (posts.get(k) ?? posts.set(k, []).get(k)).push(a); } },
    clear(tag) { for (let i = list.length - 1; i >= 0; i--) if (!tag || list[i].tag === tag) list.splice(i, 1); },
    // 叫一群人去做什麼；帶一點先後差
    mob(tag, clip, now) { for (const a of list) if (a.tag === tag && !a.fixed) { a.next = Array.isArray(clip) ? clip[Math.floor(Math.random() * clip.length)] : clip; a.at = now + Math.random() * 0.8; } },
    update(real, now, cam, me, hide) {
      fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const T of tiers) for (const t of TYPES) T[t].n = 0; FARM.n = 0;
      turn++; let n = 0;
      for (const a of list) {
        if (a.extra) { a.off = a.rank > share; if (a.off) continue; }
        /* 很遠或在畫面外的人，隔幾格才動一次 */ a.owe = (a.owe ?? 0) + real; const lazy = a.y !== undefined && !a.manual && !a.hush && a.dist > 46 && (turn + n++) % 4; if (!lazy) { const dt = a.owe; a.owe = 0;
        if (a.next && now > a.at) { a.clip = a.next; a.next = null; } let yaw = a.yaw;
        if (a.manual) { /* 位置由故事決定 */ } else if (a.hush && now < a.hush) { const E = me ?? cam.position; yaw = Math.atan2(E.x - a.x, E.z - a.z); if (MOVE.has(a.clip)) { a.was ??= a.clip; a.clip = 'talk'; } }
        else { if (a.was) { a.clip = a.was; a.was = null; }
          if (a.line) { const lo = a.lo ?? 0, hi = a.hi ?? a.L; if (now < (a.idle ?? 0)) { a.was ??= a.clip; a.clip = 'stand'; } else { a.d += dt * a.v * a.dir; if (a.d > hi || a.d < lo) { a.dir *= -1; a.d = clamp(a.d, lo, hi); if (a.rest) a.idle = now + 1.5 + Math.random() * 6; } } const p = lineAt(a.line, a.d), s = a.side; const nx = Math.cos(p.yaw), nz = -Math.sin(p.yaw); let tx = p.x + nx * s, tz = p.z + nz * s; for (const [ox, oz, r] of ROUND) { const ex = tx - ox, ez = tz - oz, e = Math.hypot(ex, ez); if (e < r) { const k = e < 0.05 ? 1 : r / e; tx = ox + (e < 0.05 ? r : ex * k); tz = oz + ez * k; } } if (a.dist < 40) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of posts.get(cell(tx + i * 2, tz + j * 2)) ?? NONE) { if (o.off) continue; const ex = tx - o.x, ez = tz - o.z, e = Math.hypot(ex, ez); if (e < 0.62 && e > 0.01) { tx += (ex / e) * (0.62 - e); tz += (ez / e) * (0.62 - e); } } const w = me ? Math.hypot(me.x - tx, me.z - tz) : 9; if (w < 0.9 && w > 0.01) { tx += ((tx - me.x) / w) * (0.9 - w); tz += ((tz - me.z) / w) * (0.9 - w); } const q = Math.min(1, dt * 5); a.x = a.x === undefined ? tx : a.x + (tx - a.x) * q; a.z = a.z === undefined ? tz : a.z + (tz - a.z) * q; yaw = p.yaw + (a.dir < 0 ? PI : 0); }
          else if (a.to) { const dx = a.to[0] - a.x, dz = a.to[1] - a.z, D = Math.hypot(dx, dz), s = a.v * dt; if (now < (a.start ?? 0)) { a.clip = a.idle ?? 'stand'; } else if (D < s + 0.05) { [a.x, a.z] = a.to; a.yaw = yaw = a.face ?? a.yaw; a.clip = a.then ?? 'listen'; a.to = null; if (a.gone) a.dead = true; } else { a.clip = a.go ?? 'walk'; yaw = Math.atan2(dx, dz); [a.x, a.z] = push(a.x + (dx / D) * s, a.z + (dz / D) * s, a.y ?? 9, 0.26); } }
          else if (a.ring) { a.d += dt * a.v; const [cx, cz, R] = a.ring, g = a.d / R; a.x = cx + Math.sin(g) * R; a.z = cz + Math.cos(g) * R; yaw = g + PI / 2; } }
        a.vy += ang(yaw - a.vy) * Math.min(1, dt * 6); if (!a.still || a.y === undefined) { const gy = a.h ?? groundAt(a.x, a.z, a.y ?? a.ref ?? 99); a.y = a.y === undefined || Math.abs(gy - a.y) > 2 ? gy : a.y + (gy - a.y) * Math.min(1, dt * 10); } } if (a.off) continue;
        ball.center.set(a.x, a.y + 0.7, a.z); const d = cam.position.distanceTo(ball.center); a.dist = d; if (d > 420) continue; const out = d > 2 && !fr.intersectsSphere(ball); if ((out && d > 22) || (hide && d < 9 && hide(ball.center))) continue; let l = out ? 3 : 0; while (l < 4 && (d > STEP[l][0] * fine || tiers[l][a.type].n >= STEP[l][3])) l++; const b = l < 4 ? tiers[l][a.type] : FARM; if (l < 4 || FARM.n < FAR) put(b, a, b.n++);
      }
      for (let i = list.length - 1; i >= 0; i--) if (list[i].dead) list.splice(i, 1);
      for (const b of ALL) { b.m.count = b.n; b.m.visible = b.n > 0; if (b.o) { b.o.count = b.n; b.o.visible = b.n > 0; } if (b.n) { b.m.instanceMatrix.needsUpdate = b.c.needsUpdate = b.t.needsUpdate = true; } }
    },
    // 走進來的那一點，旁邊先讓開
    room(x, z, r = 1.7) { for (const a of list) if (!a.manual && !a.fixed && a.x !== undefined && Math.hypot(a.x - x, a.z - z) < r) { if (a.line) { a.d = clamp(a.d + (a.d > a.L / 2 ? -6 : 6), a.lo ?? 0, a.hi ?? a.L); a.x = a.z = undefined; } else a.dead = true; } },
    // 最靠近你的路人
    closest(x, z, y, r = 2.2) { let best = null, bd = r; for (const a of list) { if (a.off || Math.abs((a.y ?? 0) - y) > 1.4) continue; const d = Math.hypot(a.x - x, a.z - z); if (d < bd) { bd = d; best = a; } } return best; },
  };
}
const ROUND = [[29.4, 13.6, 1.55], [10.4, 64.8, 1.15]]; // 路中間的水池和花叢，路人要繞過去
const MOVE = new Set(['walk', 'old', 'run', 'carry', 'jar']), UP = V(0, 1, 0), NONE = [];

// ---- 平常日子的街景：每天、每個時間，路上有多少人 ----
const ADULT = ['man1', 'man2', 'man3', 'elder', 'woman1', 'woman2', 'traveler'];
// 演故事的時候，走路的人不可以從主角前面穿過去：先算好每個人會走進「留空的地方、主角站的地方、鏡頭看著主角的那條線」的哪幾段，走到那裡就回頭
// lanes：[看著的點, 鏡頭的位置]
function keepOff(list, { clear, avoid, lanes }) {
  const bad = (x, z, ref) => (clear && x > clear[0] && x < clear[1] && z > clear[2] && z < clear[3]) || avoid.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 1.7) || lanes.some(([T, C]) => { const dx = T[0] - C[0], dz = T[2] - C[2], L = Math.hypot(dx, dz) || 0.01, k = ((x - C[0]) * dx + (z - C[2]) * dz) / (L * L); if (k < -0.1 || k > 1.1 || Math.abs((x - C[0]) * dz - (z - C[2]) * dx) / L > 0.8 + Math.max(0, k) * L * 0.44) return false; const y = C[1] + (T[1] - C[1]) * k - groundAt(x, z, ref); return y < 2.3 && y > -1.4; });
  const seen = new Map(), cuts = (a) => { const s = Math.round(a.side * 2) / 2, k = `${a.line.map((p) => p.join()).join(' ')}|${s}`; if (seen.has(k)) return seen.get(k); const out = []; let from = null; for (let d = 0; d <= a.L; d += 0.5) { const p = lineAt(a.line, d), x = p.x + Math.cos(p.yaw) * s, z = p.z - Math.sin(p.yaw) * s; if (bad(x, z, a.ref ?? 99)) { if (from !== null) out.push([from, d - 0.5]); from = null; } else from ??= d; } if (from !== null) out.push([from, a.L]); seen.set(k, out); return out; };
  for (let i = list.length - 1; i >= 0; i--) { const a = list[i]; if (!a.line) continue; const lo = a.lo ?? 0, hi = a.hi ?? a.L, S = cuts(a).map(([p, q]) => [Math.max(p, lo), Math.min(q, hi)]).filter(([p, q]) => q - p > 3); if (!S.length) { list.splice(i, 1); continue; } const far = ([p, q]) => (a.d < p ? p - a.d : a.d > q ? a.d - q : 0), [p, q] = S.reduce((m, s) => (far(s) < far(m) ? s : m)); a.lo = p; a.hi = q; if (a.d < p || a.d > q) a.d = p + ((a.d * 7.3) % 1) * (q - p); }
}
// quiet：哪幾條街不要有人走；clear：[x0, x1, z0, z1] 這塊空出來給故事用；skip：哪幾攤的老闆由故事人物當；avoid：這些位置旁邊不要站人
export function ambient(crowd, day, hour, { quiet = [], clear, skip = [], avoid = [], zones = [], lanes, grid } = {}) {
  crowd.clear(); const R = rng(9000 + day * 31), pick = (a) => a[Math.floor(R() * a.length)], night = hour > 19.4 || hour < 5.2, early = hour < 7, sab = day % 7 === 6, big = [1.9, 1.5, 0.95, 1, 1.35, 1.1, 0.62][day % 7] * (day === 7 ? 0.7 : 1) * (night ? 0.16 : early ? 0.45 : hour > 17.6 ? 0.62 : 1);
  const walkers = (key, n, o = {}) => { if (quiet.includes(key)) return; const S = STREETS[key] ?? { p: key, w: o.w ?? 4 }, L = lineLen(S.p); for (let i = 0; i < Math.round(n * big); i++) { const type = pick(o.types ?? [...ADULT, 'boy', 'girl']), kid = type === 'boy' || type === 'girl', old = type === 'elder', woman = type.startsWith('woman'); crowd.add({ tag: 'walk', type, line: S.p, L, d: R() * L, dir: R() < 0.5 ? 1 : -1, side: (R() - 0.5) * (S.w - 1.2), v: kid ? 1.05 : old ? 0.55 : 0.72 + R() * 0.25, clip: sab ? (old ? 'old' : 'walk') : old ? 'old' : kid && R() < 0.5 ? 'run' : woman && R() < 0.3 ? 'jar' : R() < 0.24 ? 'carry' : 'walk', ref: o.ref }); } };
  walkers('main', 26); walkers('temple', 9); walkers('steps', 9); walkers('south', 6); walkers('upper', 6); walkers('ridge', 5); walkers('east', 7); walkers('low', 7); walkers('north', 5);
  if (!night) { walkers([[50, -26], [104, -26], [104, -56], [100, -92], [60, -110], [44, -92], [44, -40]], 15, { types: ADULT, w: 5, ref: 21 }); walkers([[57, -5], [66, -12], [66, -30], [66, -46], [66, -55], [80, -56]], 8, { types: ADULT, w: 3, ref: 12 }); walkers([[110, -40], [110, -120]], 5, { types: ADULT, w: 1.6, ref: 21 }); }
  // 市集：賣的人、買的人
  if (!sab && !night) for (const [x, z, yaw, kind, when] of STALLS) if (openOn(when, day) && !skip.includes(kind)) { crowd.add({ tag: 'stall', fixed: true, type: pick(['man1', 'man3', 'woman2', 'traveler']), x: x - Math.sin(yaw) * 0.95, z: z - Math.cos(yaw) * 0.95, yaw, clip: 'sell', kind }); for (let i = 0; i < Math.round((0.6 + R() * 1.6) * big); i++) { const a = (R() - 0.5) * 1.5, r = 1.35 + R() * 0.5; crowd.add({ tag: 'buy', type: pick(ADULT), x: x + Math.sin(yaw) * r + Math.cos(yaw) * a, z: z + Math.cos(yaw) * r - Math.sin(yaw) * a, yaw: yaw + PI + (R() - 0.5) * 0.6, clip: pick(['stand', 'talk', 'listen']) }); } }
  // 三三兩兩說話的人
  const knot = (x, z, n, r = 0.75, ref, clips = ['talk', 'listen', 'stand']) => { const a0 = R() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; crowd.add({ tag: 'knot', type: pick(ADULT), x: px, z: pz, yaw: a + PI, clip: pick(clips), ref }); } };
  if (!night) { for (const [x, z] of [[26, 58], [13, 41], [27, 43], [21, 64.4], [37, 20], [22, 12], [60, -10], [84, -13], [95, -12]]) if (R() < 0.35 + big * 0.35) knot(x, z, 2 + Math.floor(R() * 2)); for (const [x, z] of [[104, -48], [101, -88], [58, -52], [84, -104], [54, -40], [90, -44]]) if (R() < 0.4 + big * 0.35) knot(x, z, 2 + Math.floor(R() * 3), 0.85, 21); }
  // 穿過廣場的人
  if (!night && !(clear && clear[0] < 27 && clear[1] > 11 && clear[2] < 60 && clear[3] > 40)) { walkers([[8.6, 49], [15, 47], [22, 50], [29.6, 45]], 5, { w: 3 }); walkers([[11, 57], [18, 54], [24, 47], [29.6, 38]], 5, { w: 3 }); walkers([[14, 64], [16, 56], [22, 45], [23, 36]], 4, { w: 3 }); knot(18.5, 44.2, 3); if (day < 2) knot(23.4, 53.6, 4, 0.95); }
  // 廣場上玩的孩子
  if (!night && !early) for (let i = 0; i < Math.round(3 * big) + 1; i++) crowd.add({ tag: 'play', type: i % 2 ? 'girl' : 'boy', ring: [21, 52, 2.1 + (i % 3) * 0.25], d: i * 1.7, v: 1.5, clip: 'run' });
  // 水池邊打水、洗衣服
  if (!night && !sab) for (const [x, z, yaw, clip] of [[13, 72.4, 0.2, 'work'], [21, 71.6, -0.3, 'work'], [15.6, 69.4, 0, 'talk']]) crowd.add({ tag: 'pool', type: 'woman2', x, z, yaw, clip });
  // 聖殿裡的祭司；晚上有人在門口坐著
  for (const [x, z, yaw] of [[79, -77, PI / 2], [98.4, -80.6, PI / 2], [92, -70, -1]]) crowd.add({ tag: 'priest', type: 'priest', x, z, yaw, clip: 'stand', ref: 21 });
  if (day === 0 && !night) { const p = [[29.4, 62], [29.4, 30], [31, 10], [42, 3], [56, -5], [66, -10]], L = lineLen(p); for (let i = 0; i < 18; i++) crowd.add({ tag: 'fruits', type: pick(['man1', 'traveler', 'woman1', 'woman2', 'man2', 'girl']), line: p, L, d: 18 + i * 0.85, dir: 1, side: i % 2 ? 0.55 : -0.55, v: 0.42, clip: 'carry' }); }
  for (let i = crowd.list.length - 1; i >= 0; i--) { const a = crowd.list[i]; if (a.line) continue; const c = a.ring ? [a.ring[0], a.ring[1]] : [a.x, a.z]; if ((clear && c[0] > clear[0] && c[0] < clear[1] && c[1] > clear[2] && c[1] < clear[3]) || avoid.some(([x, z]) => Math.hypot(x - c[0], z - c[1]) < (a.ring ? 5.5 : 0.8))) crowd.list.splice(i, 1); }
  // 再加上多出來的人
  const taken = crowd.list.filter((a) => !a.line && !a.ring).map((a) => [a.x, a.z]); if (crowd.list.some((a) => a.ring)) zones = [...zones, [21, 52, 21, 52, 3.3]]; /* 孩子繞圈跑的地方 */
  for (const a of busy(day, hour, { quiet, clear, skip, zones, taken })) crowd.add(a); if (lanes) keepOff(crowd.list, { clear, avoid, lanes }); /* 跳格子的那幾格，不要有人站，也不要有人走過去 */ if (grid) { for (let i = crowd.list.length - 1; i >= 0; i--) { const a = crowd.list[i]; if (!a.line && !a.fixed && grid.some(([x, z]) => Math.hypot(a.x - x, a.z - z) < 1.5)) crowd.list.splice(i, 1); } keepOff(crowd.list, { avoid: grid, lanes: [] }); } crowd.settle();
  return crowd;
}
export { PLACES, dark, lerp };
