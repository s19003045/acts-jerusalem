// 貼在地上的東西：人和物品腳下的暗影，還有地面用久了的樣子（水漬、稻草、車輪印、葉影）。只蓋顏色，不擋東西
import * as THREE from 'three';
import { AIR, PI, V, lerp } from './kit.js';
import { STALLS, STREETS, groundAt, lineAt, lineLen, rng } from './plan.js';

// 顏色是「乘上去」的：0.5 不變，比 0.5 小會變暗，比 0.5 大會變亮，所以白天晚上都合用
const over = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, ...o });
const NOISE = `float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }`;

// ---- 腳下的暗影 ----
export function makeShade(scene, max = 90) {
  const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-PI / 2); const a = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); g.setAttribute('k', a);
  const m = new THREE.InstancedMesh(g, over({ vertexShader: 'attribute float k; varying float vk; varying vec2 q; void main(){ q = position.xz; vk = k; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vk; varying vec2 q; void main(){ float d = length(q), s = smoothstep(1.0, 0.25, d) * vk; if (s < 0.01) discard; gl_FragColor = vec4(mix(vec3(0.5), vec3(0.15, 0.13, 0.17), s), 1.0); }' }), max); m.frustumCulled = false; m.raycast = () => {}; m.userData.skip = true; m.count = 0; m.renderOrder = 3; scene.add(m);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V();
  // list：[x, 地面高度, z, 半徑, 多深]
  return (list) => { const n = Math.min(max, list.length); for (let i = 0; i < n; i++) { const [x, y, z, r, k] = list[i]; m.setMatrixAt(i, M.compose(P.set(x, y + 0.018, z), Q, S.set(r, 1, r))); a.setX(i, k); } m.count = n; m.instanceMatrix.needsUpdate = a.needsUpdate = true; };
}

// ---- 地面用久了的樣子。種類：0 水漬、1 稻草、2 車輪印、3 葉影 ----
export function buildGround(scene) {
  const R = rng(20333), P = [], U = [], K = [], I = [];
  const put = (kind, x, z, w, d, yaw = R() * PI, ref = 99) => { const N = kind === 2 ? 6 : 3, c = Math.cos(yaw), s = Math.sin(yaw), y0 = groundAt(x, z, ref), base = P.length / 3, sd = R() * 50, pts = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N - 0.5, v = j / N - 0.5, px = x + u * w * c + v * d * s, pz = z - u * w * s + v * d * c, y = groundAt(px, pz, y0 + 0.5); if (Math.abs(y - y0) > 0.16 * Math.max(w, d) + 0.05) return; pts.push([px, y + 0.022, pz, u * 2, v * 2]); } for (const [a, b, e, u, v] of pts) { P.push(a, b, e); U.push(u, v, w, d); K.push(kind, sd); } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i; I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } };
  // 街上：兩道車輪印，路邊有稻草和潑出來的水
  for (const [k, S] of Object.entries(STREETS)) { const L = lineLen(S.p); if (k === 'main' || k === 'temple' || k === 'low' || k === 'north') for (let d = 4; d < L - 4; d += 5.6) { const a = lineAt(S.p, d); put(2, a.x + Math.cos(a.yaw) * 0.5, a.z - Math.sin(a.yaw) * 0.5, 1.9, 6, a.yaw); } for (let d = 3; d < L - 3; d += 4 + R() * 6) { const a = lineAt(S.p, d), s = (R() < 0.5 ? -1 : 1) * S.w * (0.22 + R() * 0.24), kind = R() < 0.62 ? 1 : 0, r = kind ? 1.5 + R() * 1.6 : 0.9 + R() * 1.3; put(kind, a.x + Math.cos(a.yaw) * s, a.z - Math.sin(a.yaw) * s, r, r * (0.7 + R() * 0.5)); } }
  // 市集的攤子前面最髒：菜葉、稻草、水
  for (const [x, z, yaw] of STALLS) for (let i = 0; i < 3; i++) { const a = yaw + (R() - 0.5) * 1.6, r = 1.5 + R() * 1.3; put(R() < 0.7 ? 1 : 0, x + Math.sin(a) * r, z + Math.cos(a) * r, 1.1 + R() * 1.2, 1 + R()); }
  // [x0, x1, z0, z1, 幾處, 參考高度]：門前的廣場、院子、公會前面、撒馬利亞的城門口、往迦薩的路
  for (const [x0, x1, z0, z1, m, ref] of [[10, 27, 39, 64, 20], [-11, 7, 43, 59, 7], [-18, 6, -92, -70, 8], [-46, -18, -472, -444, 26], [-345, -300, 34, 56, 16]]) for (let i = 0; i < m; i++) { const r = 0.9 + R() * 2.2, wet = R() < 0.3; put(wet ? 0 : 1, lerp(x0, x1, R()), lerp(z0, z1, R()), r, r * (0.6 + R() * 0.5), R() * PI, ref ?? 99); }
  for (const [x, z, r] of [[1.6, 57.6, 3.4], [-22.6, -470.4, 3.8], [17, 68.2, 4]]) for (let i = 0; i < 3; i++) put(0, x + (R() - 0.5) * 1.6, z + (R() - 0.5) * 1.6, r * (0.6 + R() * 0.4), r * (0.5 + R() * 0.4)); // 井邊總是濕的
  // 樹和棚子的影子：一格一格的光，會跟著風動（只有白天看得到）
  for (const [x, z, w, d] of [[20, 47, 9, 7], [13, 58, 7, 6], [25, 57, 6, 6], [-34, -458, 9, 8], [-26, -449, 7, 7], [-316, 41, 9, 6], [-329, 46, 8, 6], [2, -73, 8, 6], [-14, -73.5, 7, 6]]) put(3, x, z, w, d);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(U, 4)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, over({ uniforms: { t: AIR.time, night: AIR.night }, vertexShader: 'attribute vec4 q; attribute vec2 kind; varying vec4 vq; varying vec2 vk; varying float far; void main(){ vq = q; vk = kind; vec4 p = viewMatrix * vec4(position, 1.0); far = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec4 vq; varying vec2 vk; varying float far; uniform float t, night; ${NOISE}
    void main(){ vec2 u = vq.xy, w = u * vq.zw * 0.5 + vk.y; float e = 1.0 - smoothstep(0.55, 1.0, length(u) + (n(w * 1.7) - 0.5) * 0.7), a = 0.0; vec3 c = vec3(0.5);
      if (vk.x < 0.5) { /* 潑出來的水：邊緣參差、旁邊有幾滴，太圓會像沒有主人的影子 */ float r = length(u), k = r + (n(w * 1.5) - 0.5) * 1.15 + (n(w * 4.5) - 0.5) * 0.4, drop = smoothstep(0.8, 0.86, n(w * 7.0 + 3.0)) * smoothstep(1.0, 0.7, r); a = max(smoothstep(0.52, 0.4, k) * 0.34 + smoothstep(0.2, 0.1, k) * 0.14, drop * 0.36) * smoothstep(1.0, 0.86, r); c = vec3(0.29, 0.3, 0.35); }
      else if (vk.x < 1.5) { /* 一格一根，每一根的位置、方向、長短都不一樣，才不會像畫上去的線 */ float s = 0.0, d = 0.0; for (int i = 0; i < 3; i++) { vec2 p = w * (4.6 + float(i) * 1.3) + float(i) * 5.3, id = floor(p); float o = h(id + float(i) * 9.0), r = h(id + 3.7) * 6.283, k = 0.24 + 0.2 * h(id + 8.1); vec2 f = fract(p) - 0.5 - (vec2(h(id + 1.3), h(id + 6.1)) - 0.5) * 0.24; f = mat2(cos(r), -sin(r), sin(r), cos(r)) * f; float l = step(0.5, o) * smoothstep(k, k - 0.07, abs(f.x)) * smoothstep(0.062, 0.022, abs(f.y + f.x * f.x * (h(id) - 0.5))); o > 0.9 ? d = max(d, l) : s = max(s, l); } a = (s * 0.62 + d * 0.5 + 0.1) * e * smoothstep(46.0, 20.0, far); c = s >= d ? vec3(0.74, 0.64, 0.38) : vec3(0.3, 0.34, 0.2); }
      else if (vk.x < 2.5) { float x = abs(abs(u.x) - 0.62) * vq.z * 0.5 + (n(w * vec2(2.0, 1.2)) - 0.5) * 0.06; a = smoothstep(0.13, 0.05, x) * (0.18 + 0.26 * n(w * 0.8)) * smoothstep(1.0, 0.8, abs(u.y)); c = vec3(0.32, 0.29, 0.28); }
      else { vec2 p = w * 1.35 + vec2(sin(t * 0.7 + w.y), cos(t * 0.6 + w.x)) * 0.05; float l = smoothstep(0.42, 0.56, n(p) * 0.55 + n(p * 2.3 + 4.0) * 0.45); a = l * smoothstep(0.0, 0.5, e) * 0.62 * (1.0 - min(1.0, night * 2.5)); c = vec3(0.27, 0.29, 0.4); }
      a *= smoothstep(95.0, 55.0, far); if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(0.5), c, a), 1.0); }` })); m.raycast = () => {}; m.userData.skip = true; m.renderOrder = 2; m.frustumCulled = false; scene.add(m); return m;
}
