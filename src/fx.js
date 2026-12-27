// 看得見的特別效果：大風、火焰、天使的光、地震、亮晶晶。每一樣都由時間決定強弱，可以快轉倒退
import * as THREE from 'three';
import { V, AIR, soft, ease, clamp, rnd, seed } from './kit.js';

const MAX = 48;
// 火焰：水滴形，邊緣會抖
function fires(scene) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(MAX * 3), K = new Float32Array(MAX * 3); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('k', new THREE.BufferAttribute(K, 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: AIR.time, px: { value: 800 }, m: { value: soft } }, vertexShader: 'attribute vec3 k; uniform float px; varying vec2 v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); v = k.yz; gl_PointSize = min(px * k.x * 3.0 / -p.z, 400.0); gl_Position = projectionMatrix * p; gl_Position.z -= 0.0004 * gl_Position.w; }', fragmentShader: `uniform sampler2D m; uniform float t; varying vec2 v; void main(){ vec2 q = (gl_PointCoord - 0.5) * 3.0; q.y = -q.y; float w = sin(t * 9.0 + v.y * 9.0 + q.y * 5.0) * 0.07 * (q.y + 0.5); q.x += w; float h = clamp(q.y + 0.42, 0.0, 1.0), r = 0.3 * sqrt(h + 0.02) * pow(1.0 - h, 0.72) * 1.7; float d = abs(q.x) - r; float body = smoothstep(0.03, -0.03, d) * step(-0.44, q.y) * step(q.y, 0.58), core = smoothstep(0.02, -0.05, abs(q.x) - r * 0.52 + max(0.0, h - 0.45) * 0.2) * step(-0.4, q.y);
    float glow = texture2D(m, gl_PointCoord).a * 0.4; vec3 c = mix(vec3(1.0, 0.45, 0.1), vec3(1.0, 0.72, 0.24), 1.0 - h) * body; c = mix(c, vec3(1.0, 0.96, 0.74), core * body); vec3 o = c * v.x + vec3(1.0, 0.55, 0.2) * glow * v.x; gl_FragColor = vec4(o, body * v.x * 0.96); }` })); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 12; scene.add(m); let n = 0;
  return { m, begin() { n = 0; }, add(p, size, a = 1, id = 0) { if (n >= MAX || a < 0.01) return; P.set([p.x, p.y, p.z], n * 3); K.set([size, a, id], n * 3); n++; }, end() { g.setDrawRange(0, n); m.visible = n > 0; g.attributes.position.needsUpdate = g.attributes.k.needsUpdate = true; } };
}
// 風：一條條弧線從窗外衝進來
function gusts(scene) {
  const N = 46, S = 22, P = [], A = [], I = []; seed(12); for (let i = 0; i < N; i++) { const r = [Math.random(), Math.random(), Math.random(), Math.random()], b = P.length / 3; for (let j = 0; j <= S; j++) for (const s of [-1, 1]) { P.push(j / S, s, i); A.push(...r); } for (let j = 0; j < S; j++) I.push(b + j * 2, b + j * 2 + 1, b + j * 2 + 2, b + j * 2 + 1, b + j * 2 + 3, b + j * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('r', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); const u = { t: AIR.time, k: { value: 0 }, c: { value: V() }, w: { value: V(24, 3.4, 11) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec4 r; uniform float t; uniform vec3 c, w; varying float a; vec3 at(float s){ float h = fract(t * (0.42 + r.x * 0.3) + r.y), x = (h * 1.5 - 0.25) - s * 0.24, y = r.z * 0.9 + 0.12 + 0.08 * sin(x * 9.0 + r.w * 6.0), z = r.w - 0.5 + 0.1 * sin(x * 6.0 + r.x * 6.0); float q = smoothstep(0.35, 0.75, x) * step(0.45, r.x), an = q * 7.0; return c + vec3((0.5 - x) * w.x, y * w.y, z * w.z) + vec3(sin(an), 1.0 - cos(an), 0.0) * q * 0.55 * (0.5 + r.y); }
    void main(){ float s = position.x; vec3 p = at(s), q = at(s + 0.02), d = normalize(q - p), v = normalize(cameraPosition - p), n = normalize(cross(d, v)); p += n * position.y * 0.028 * sin(s * 3.1416); float h = fract(t * (0.42 + r.x * 0.3) + r.y); a = sin(s * 3.1416) * smoothstep(0.0, 0.15, h) * smoothstep(1.0, 0.8, h); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, fragmentShader: 'uniform float k; varying float a; void main(){ gl_FragColor = vec4(1.0, 0.98, 0.9, a * k * 0.85); }' })); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 13; m.visible = false; scene.add(m); return { m, u };
}
// 亮晶晶：腳踝被醫好、天使的光
function sparks(scene) {
  const N = 110, P = [], R = []; for (let i = 0; i < N; i++) { P.push(0, 0, 0); R.push(Math.random(), Math.random(), Math.random(), Math.random()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('r', new THREE.Float32BufferAttribute(R, 4)); const u = { t: AIR.time, k: { value: 0 }, c: { value: V() }, w: { value: 0.5 }, px: { value: 800 }, m: { value: soft } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'attribute vec4 r; uniform float t, w, px, k; uniform vec3 c; varying float a; void main(){ float q = fract(t * (0.25 + r.x * 0.3) + r.y), an = r.z * 6.283 + q * 2.0; vec3 p = c + vec3(cos(an) * w * (0.3 + r.w * 0.8), q * w * 2.6, sin(an) * w * (0.3 + r.w * 0.8)); vec4 v = viewMatrix * vec4(p, 1.0); a = sin(q * 3.1416) * k * (0.6 + 0.4 * sin(t * 11.0 + r.x * 30.0)); gl_PointSize = min(px * 0.09 * (0.5 + r.x) / -v.z, 60.0); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform sampler2D m; varying float a; void main(){ gl_FragColor = vec4(vec3(1.0, 0.86, 0.5) * texture2D(m, gl_PointCoord).a * a, 1.0); }' })); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 12; m.visible = false; scene.add(m); return { m, u };
}
// 天使的光：從上面斜斜照下來的光柱
function beams(scene) {
  const g = new THREE.BufferGeometry(), P = [], A = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI, w0 = 0.12 + (i % 3) * 0.06, w1 = 0.5 + (i % 4) * 0.16, c = Math.cos(a), s = Math.sin(a), of = (i % 5) * 0.12 - 0.24; const q = [[-w0 + of, 3.6, 0], [w0 + of, 3.6, 0], [w1 + of * 2, 0, 1], [-w1 + of * 2, 0, 1]].map(([x, y, k]) => [x * c, y, x * s, k]); for (const j of [0, 1, 2, 0, 2, 3]) { P.push(q[j][0], q[j][1], q[j][2]); A.push(q[j][3], i, j === 0 || j === 3 ? 0 : 1); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(A, 3)); const u = { a: { value: 0 }, t: AIR.time }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'attribute vec3 k; varying vec3 v; void main(){ v = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 v; uniform float a, t; void main(){ float e = sin(v.z * 3.1416), q = (0.8 + 0.2 * sin(t * 1.4 + v.y * 2.0)) * mix(1.0, 0.0, v.x * v.x); gl_FragColor = vec4(vec3(1.0, 0.88, 0.62) * e * q * a * 0.24, 1.0); }' })); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 12; m.visible = false; scene.add(m); return { m, u };
}
const env = (x, d, a = 0.8, b = 1.2) => ease(clamp(x / a)) * ease(clamp((d - x) / b));

export function makeFx(scene) {
  const F = fires(scene), G = gusts(scene), S = sparks(scene), W = beams(scene), light = new THREE.PointLight('#ffe2a8', 0, 11, 1.5); scene.add(light); const p = V();
  const st = { wind: 0, fire: 0, angel: 0, quake: 0, spark: 0, shake: V(), jump: 0 };
  return {
    st, fires: F, size(px) { F.m.material.uniforms.px.value = px; S.u.px.value = px; },
    // show：正在演的那一幕；lamps：有人拿著的燈
    update(t, now, show, stage, extra = []) {
      st.wind = st.fire = st.angel = st.quake = st.spark = 0; let who = null; F.begin(); let glow = 0;
      if (show) for (const [t0, d, kind, o] of show.fx) { const x = t - t0; if (x < 0 || x > d) continue; const k = env(x, d, o.a, o.b); if (kind === 'wind') { st.wind = k; G.u.c.value.set(...(o.at ?? [-6, 9.2, 37])); } else if (kind === 'fire') { st.fire = k; for (const n of o.on) { const f = stage.fig[n]; if (!f?.on) continue; f.eye(p); const q = clamp((x - (f.phase % 1.1)) / 0.7); p.y += 0.34 * f.s + (1 - ease(q)) * 1.3; F.add(p, 0.2, k * q, f.phase); } glow = Math.max(glow, k * 1.1); light.position.set(...o.at); light.color.set('#ffb060'); } else if (kind === 'angel') { st.angel = k; W.m.position.set(...o.at); light.position.set(o.at[0], o.at[1] + 1.5, o.at[2] + 0.4); light.color.set('#ffe6b4'); glow = Math.max(glow, k * 0.5); S.u.c.value.set(...o.at); S.u.w.value = 0.9; st.spark = Math.max(st.spark, k * 0.8); } else if (kind === 'quake') st.quake = k; else if (kind === 'spark') { const f = stage.fig[o.on]; if (f) S.u.c.value.copy(f.root.position); S.u.w.value = o.w ?? 0.34; st.spark = k; } }
      for (const [q, s, a, id] of extra) F.add(q, s, a, id); F.end(); G.m.visible = st.wind > 0.01; G.u.k.value = st.wind; S.m.visible = st.spark > 0.01; S.u.k.value = st.spark; W.m.visible = st.angel > 0.01; W.u.a.value = st.angel; light.intensity = glow * (0.92 + 0.08 * Math.sin(now * 11)) * 9;
      const q = st.quake; st.shake.set(Math.sin(now * 31) * 0.7 + Math.sin(now * 47) * 0.3, Math.sin(now * 38 + 1) * 0.8, 0).multiplyScalar(0.045 * q); if (st.wind) st.shake.add(p.set(Math.sin(now * 9), Math.sin(now * 13), 0).multiplyScalar(0.008 * st.wind)); st.jump = q; return who;
    },
  };
}
export { rnd };
