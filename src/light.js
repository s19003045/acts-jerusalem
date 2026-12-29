// 天空、太陽、月亮、一天的光線變化，還有夜裡的燈火
import * as THREE from 'three';
import { AIR, V, PI, clamp, ease, lerp, soft } from './kit.js';
import { LIT } from './city.js';
import { waterMat } from './home.js';

// 一天的顏色：[幾點, 天頂, 天邊, 霧, 太陽色, 太陽強度, 天光, 地面反光, 天光強度, 夜, 人物邊光]
const LOOK = [
  [0, '#0d1836', '#27375f', '#1f2c4e', '#8fa8e0', 0.95, '#5068a8', '#3a2c30', 1.0, 1, '#8fa6e8'],
  [4.6, '#1b2a56', '#6a5f86', '#4d4a6c', '#9aa8da', 0.7, '#6a76ae', '#4a3838', 1.0, 0.92, '#a0a8e0'],
  [5.6, '#5a7fb2', '#f6bd8c', '#d9ac96', '#ffb476', 1.7, '#b0b4d2', '#9a745c', 1.35, 0.42, '#ffc890'],
  [6.8, '#76a8d2', '#fbdcae', '#ecd2b2', '#ffc888', 2.7, '#b2c8ec', '#a88462', 1.14, 0.06, '#ffd9a0'],
  [9, '#5f9fd8', '#f3e6d2', '#d9d9d2', '#ffdfb4', 2.75, '#b4d0f6', '#ae9478', 1.08, 0, '#ffe2b0'],
  [12.5, '#4f97d8', '#dfe9ea', '#cfdadc', '#fff8ea', 2.8, '#b8d6fa', '#b8a084', 1.06, 0, '#fff0cc'],
  [15.4, '#6a9fd0', '#f8dcb0', '#e2cdae', '#ffd294', 2.85, '#b4cbee', '#b08c68', 1.06, 0, '#ffdba0'],
  [17.4, '#7d94c0', '#ffbf7a', '#e4b088', '#ffae66', 2.7, '#c0b6cc', '#a87456', 1.2, 0.08, '#ffc27a'],
  [18.6, '#54609c', '#f49a70', '#b9818a', '#ff8f58', 1.5, '#9a8cb4', '#7c5650', 1.25, 0.5, '#ffb080'],
  [19.5, '#24305f', '#77618c', '#4a4670', '#9aa4da', 0.8, '#6472ae', '#4c3a3e', 1.05, 0.93, '#a0a8e6'],
  [20.6, '#101c3e', '#2f4070', '#24325a', '#8fa8e0', 0.95, '#5268aa', '#3e2e32', 1.0, 1, '#8fa6e8'],
  [24, '#0d1836', '#27375f', '#1f2c4e', '#8fa8e0', 0.95, '#5068a8', '#3a2c30', 1.0, 1, '#8fa6e8'],
].map((r) => r.map((v) => (typeof v === 'string' ? new THREE.Color(v) : v)));
const at = (h, out) => { let i = 1; while (i < LOOK.length - 1 && LOOK[i][0] < h) i++; const a = LOOK[i - 1], b = LOOK[i], k = clamp((h - a[0]) / (b[0] - a[0])); a.forEach((v, j) => { if (v.isColor) (out[j] ??= new THREE.Color()).lerpColors(v, b[j], k); else out[j] = lerp(v, b[j], k); }); return out; };

const SKY = `varying vec3 d; uniform vec3 top, low, sunC, sunD, moonD; uniform float t, night, cloud, phase, sunUp;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
  void main(){ vec3 v = normalize(d); float y = max(v.y, 0.0); vec3 c = mix(low, top, pow(smoothstep(-0.02, 0.62, v.y), 0.72)); float s = max(dot(v, sunD), 0.0);
    c += sunC * (pow(s, 6.0) * 0.16 + pow(s, 60.0) * 0.35) * sunUp; c = mix(c, vec3(1.0, 0.95, 0.82) * 2.4, smoothstep(0.9992, 0.9996, s) * sunUp);
    vec2 q = v.xz / (v.y + 0.22); float f = fbm(q * 1.35 + vec2(t * 0.006, 0.0)), g = fbm(q * 2.7 + 3.0 + vec2(t * 0.009, 0.0)); float m = smoothstep(0.62 - cloud * 0.34, 0.86 - cloud * 0.2, f * 0.72 + g * 0.34) * smoothstep(0.0, 0.16, v.y);
    vec3 lit = mix(mix(vec3(1.0, 0.97, 0.92), sunC * 1.05, 0.45), vec3(0.24, 0.29, 0.44), night), sh = mix(low * 0.86 + top * 0.1, vec3(0.09, 0.12, 0.22), night); c = mix(c, mix(sh, lit, smoothstep(0.2, 0.75, g)), m * (0.78 - night * 0.3));
    if (night > 0.01) { vec2 u = vec2(atan(v.z, v.x) * 40.0, v.y * 64.0), i = floor(u); float r = h(i); vec2 o = fract(u) - 0.5 - (vec2(h(i + 3.0), h(i + 8.0)) - 0.5) * 0.6; float st = step(0.9, r) * smoothstep(0.13, 0.0, length(o)) * (0.55 + 0.45 * sin(t * (1.0 + r * 3.0) + r * 60.0)); c += vec3(0.9, 0.93, 1.0) * st * night * (1.0 - m) * smoothstep(0.03, 0.25, v.y) * 1.3; }
    float md = dot(v, moonD); if (md > 0.99) { vec3 rx = normalize(cross(vec3(0,1,0), moonD)), ry = cross(moonD, rx); vec2 p = vec2(dot(v, rx), dot(v, ry)) / 0.034; float R = length(p), disc = smoothstep(1.03, 0.97, R), z = sqrt(max(0.0, 1.0 - R * R)), L = smoothstep(-0.06, 0.12, dot(vec3(p, z), normalize(vec3(sin(phase), 0.12, -cos(phase))))); float cr = 0.86 + 0.14 * n(p * 2.6 + 5.0); c = mix(c, mix(c * 1.12, vec3(1.0, 0.96, 0.84) * 1.7 * cr, L), disc * smoothstep(0.15, 0.7, night)); }
    c += vec3(0.5, 0.56, 0.72) * pow(max(md, 0.0), 260.0) * 0.35 * night; gl_FragColor = vec4(c, 1.0); }`;

export function makeLight(scene, renderer) {
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#a87', 1.4), sky = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: V(0, 1, 0) }, moonD: { value: V(-0.5, 0.62, 0.6).normalize() }, t: AIR.time, night: AIR.night, cloud: { value: 0.2 }, phase: { value: 1 }, sunUp: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 100.0, 1.0); gl_Position = p.xyww; }', fragmentShader: SKY }));
  sky.frustumCulled = false; sky.renderOrder = 9; scene.add(sky, sun, sun.target, hemi); scene.fog = new THREE.Fog('#fff', 120, 700);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; const cam = sun.shadow.camera; cam.near = 1; cam.far = 420;
  // 窗：白天是暗的，晚上透出燈光
  const P = [], K = [], G = []; for (const [x, y, z, r, w, h, g] of LIT.window) { const c = Math.cos(r), s = Math.sin(r), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (a * w * c) / 2, y + (b * h) / 2, z - (a * w * s) / 2]); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...q[i]); G.push(g); K.push(Math.abs(Math.sin(x * 12.9 + z * 78.2)) % 1); } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wg.setAttribute('g', new THREE.Float32BufferAttribute(G, 1)); wg.setAttribute('k', new THREE.Float32BufferAttribute(K, 1)); const wm = new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { night: { value: 0 }, eve: { value: 0 }, t: { value: 0 }, late: { value: 0 } }]), vertexShader: `attribute float g, k; varying float vg, vk;
    #include <fog_pars_vertex>
    void main(){ vg = g; vk = k; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
    }`, fragmentShader: `uniform float night, eve, t, late; varying float vg, vk;
    #include <fog_pars_fragment>
    void main(){ float on = (vg < 0.5 ? step(late, vk) : eve) * smoothstep(0.15 + vk * 0.4, 0.4 + vk * 0.5, night); vec3 c = mix(vec3(0.07, 0.045, 0.03), vec3(1.5, 0.82, 0.32) * (0.8 + 0.2 * sin(t * 3.0 + vk * 40.0)), on); gl_FragColor = vec4(c, 1.0);
    #include <fog_fragment>
    }` }); const win = new THREE.Mesh(wg, wm); win.raycast = () => {}; scene.add(win);
  // 燈火：每一點一朵小光
  const F = LIT.flame, fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(F.flatMap((f) => f.slice(0, 3)), 3)); fg.setAttribute('s', new THREE.Float32BufferAttribute(F.map((f) => f[3]), 1)); fg.setAttribute('g', new THREE.Float32BufferAttribute(F.map((f) => f[4]), 1));
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { m: { value: soft }, t: AIR.time, night: AIR.night, px: { value: 800 }, eve: { value: 0 }, fire: { value: 1 }, dim: { value: 1 } }, vertexShader: 'attribute float s, g; uniform float t, px, night, eve, fire, dim; varying float a; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); float f = 0.86 + 0.14 * sin(t * 9.0 + position.x * 3.0) * sin(t * 13.0 + position.z * 5.0); a = (g > 2.5 ? fire * (0.35 + 0.65 * night) : g > 1.5 ? 1.0 : g > 0.5 ? eve * night : smoothstep(0.2, 0.6, night) * dim) * f; gl_PointSize = min(px * s * 1.9 / -p.z, 520.0); gl_Position = projectionMatrix * p; gl_Position.z -= 0.0006 * gl_Position.w; }', fragmentShader: 'uniform sampler2D m; varying float a; void main(){ if (a < 0.01) discard; float k = texture2D(m, gl_PointCoord).a; vec2 q = gl_PointCoord - 0.5; float core = smoothstep(0.06, 0.02, length(q * vec2(1.5, 1.0) + vec2(0.0, 0.004))); gl_FragColor = vec4((vec3(1.0, 0.5, 0.16) * k * k * 0.85 + vec3(1.6, 1.15, 0.6) * core) * a, 1.0); }' }); const flames = new THREE.Points(fg, fm); flames.frustumCulled = false; flames.raycast = () => {}; flames.renderOrder = 12; scene.add(flames);
  const lamps = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffa552', 0, 15, 1.7); scene.add(l); return l; }), slot = [null, null, null];

  const st = { hour: 9, goal: 9, from: 9, k: 1, dur: 3.5, cloud: 0.2, cloudGoal: 0.2, phase: 1, eve: 0, fire: 1, late: 0, dim: 1, close: 0, haze: 0, size: 60, focus: V(0, 6, 40), boost: 0 }, now = []; const dir = V(), r = V(), u = V();
  const sunAt = (h) => { const a = ((h - 5.5) / 13.1) * PI; return dir.set(Math.cos(a), Math.sin(a) * 0.95 + 0.04, 0.5).normalize(); };
  return {
    st, sun, now, sky, flames,
    // 時間只往前走：白天到晚上會經過黃昏，晚上到白天會經過清晨
    go(h, fast) { if (fast) { st.hour = st.goal = h; st.k = 1; return; } st.from = st.hour; st.goal = h <= st.hour + 0.01 && Math.abs(h - st.hour) > 0.02 ? h + 24 : h; st.k = 0; st.dur = clamp((st.goal - st.from) * 0.42, 0.6, 4.6); },
    get moving() { return st.k < 1; },
    update(dt, t) {
      if (st.k < 1) { st.k = Math.min(1, st.k + dt / st.dur); st.hour = lerp(st.from, st.goal, ease(st.k)); if (st.k >= 1) st.hour = st.goal = st.goal % 24; } st.cloud += (st.cloudGoal - st.cloud) * Math.min(1, dt * 0.6); const h = st.hour % 24, N = at(h, now), dim = 1 - st.cloud * 0.42; AIR.time.value = t; AIR.night.value = N[9];
      const day = h > 5.3 && h < 18.9; if (day) sunAt(h); else dir.set(-0.46, 0.74, 0.5).normalize(); sun.color.copy(N[4]); sun.intensity = N[5] * (day ? dim : 1) + st.boost; hemi.color.copy(N[6]); hemi.groundColor.copy(N[7]); hemi.intensity = N[8] * (1 + st.cloud * 0.18); scene.fog.color.copy(N[3]); { const k = 1 - Math.min(1, N[9] * 2.2), noon = clamp(1 - Math.abs(h - 12.5) / 3); AIR.floor.value.setRGB(1 - k * (0.27 - noon * 0.05), 1 - k * (0.23 - noon * 0.04), 1 - k * (0.13 - noon * 0.03)); } AIR.rim.value.copy(N[10]); const near = st.close * (1 - Math.min(1, N[9] * 2)); /* 白天靠近看的時候：人物多一點邊光和正面的光，後面的城淡下去 */ AIR.rimK.value = 0.32 + N[9] * 0.06 + near * 0.18; AIR.fill.value.setRGB(1, 0.8, 0.62).multiplyScalar(0.34 * Math.min(1, N[9] * 2)); if (near > 0) AIR.fill.value.set('#fff0dc').multiplyScalar(0.085 * near); st.haze = near;
      const S = sky.material.uniforms; S.top.value.copy(N[1]).lerp(N[3], st.cloud * 0.45 * (1 - N[9])); S.low.value.copy(N[2]); S.sunC.value.copy(N[4]); S.sunD.value.copy(sunAt(clamp(h, 5.2, 19))); S.sunUp.value = day ? clamp(Math.min(h - 5.3, 18.9 - h) * 2) * dim : 0; S.cloud.value = st.cloud; S.phase.value = st.phase; if (day) sunAt(h); else dir.set(-0.46, 0.74, 0.5).normalize();
      // 影子只算鏡頭看著的那一塊，並對齊格點，移動時不會抖
      const z = st.size, tx = (2 * z) / 2048; r.set(0, 1, 0).cross(dir).normalize(); u.copy(dir).cross(r); const f = st.focus, a = Math.round(f.dot(r) / tx) * tx, b = Math.round(f.dot(u) / tx) * tx, c = f.dot(dir); sun.target.position.set(0, 0, 0).addScaledVector(r, a).addScaledVector(u, b).addScaledVector(dir, c); sun.position.copy(sun.target.position).addScaledVector(dir, 200); if (cam.right !== z) { cam.left = cam.bottom = -z; cam.right = cam.top = z; cam.updateProjectionMatrix(); sun.shadow.normalBias = z > 80 ? 0.14 : z > 25 ? 0.05 : 0.025; /* 偏移是整段遠近的比例：-0.0001 約 4 公分，再大，小東西的影子就會跟底部脫開 */ sun.shadow.bias = z > 80 ? -0.0004 : z > 25 ? -0.0002 : -0.0001; } sun.shadow.radius = z > 80 ? 1.5 : 3;
      wm.uniforms.night.value = N[9]; wm.uniforms.t.value = t; wm.uniforms.eve.value = st.eve; wm.uniforms.late.value = st.late; fm.uniforms.eve.value = st.eve; fm.uniforms.fire.value = st.fire; fm.uniforms.dim.value = st.dim; waterMat.uniforms.t.value = t; waterMat.uniforms.sky.value.copy(N[2]).lerp(N[1], 0.35); waterMat.uniforms.deep.value.set('#4f938c').multiplyScalar(1 - N[9] * 0.72); waterMat.uniforms.k.value = 1 - N[9] * 0.6;
    },
    // 最近的三盞燈真的會照亮旁邊的人和牆
    lamps(focus, dt, extra = []) {
      const n = AIR.night.value; if (n < 0.1) { lamps.forEach((l) => (l.intensity = 0)); return; } const list = [...extra, ...F.filter((f) => f[4] !== 1 || st.eve > 0.5)].map((f) => [f, Math.hypot(f[0] - focus.x, (f[1] - focus.y) * 1.6, f[2] - focus.z) - (f[5] ?? 0)]).sort((a, b) => a[1] - b[1]).slice(0, 3).map((x) => x[0]);
      slot.forEach((s, i) => { if (s && !list.includes(s)) slot[i] = null; }); for (const f of list) if (!slot.includes(f)) { const i = slot.indexOf(null); if (i >= 0) { slot[i] = f; lamps[i].position.set(f[0], f[1] + (f[3] < 0.5 ? 0.62 : 0.4), f[2]); lamps[i].intensity = 0; } }
      lamps.forEach((l, i) => { const s = slot[i]; if (s?.[5]) l.position.set(s[0], s[1], s[2]); /* 跟著人走的光 */ const w = s ? (s[3] < 0.5 ? 8 : 5.6) * Math.sqrt(s[3]) * n * (0.92 + 0.08 * Math.sin(AIR.time.value * 11 + i * 2)) : 0; l.intensity += (w - l.intensity) * Math.min(1, dt * 5); });
    },
    size(px) { fm.uniforms.px.value = px; },
  };
}
