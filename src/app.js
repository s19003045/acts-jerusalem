// 主程式：把場景、人物、故事、鏡頭、介面接在一起，每一格要做的事都在這裡
import * as THREE from 'three';
import { AIR, V, clamp, ease, lerp, PI } from './kit.js';
import { buildLand } from './land.js';
import { buildCity } from './city.js';
import { buildTemple } from './temple.js';
import { buildHome } from './home.js';
import { makeLight } from './light.js';
import { makePost } from './post.js';
import { makeDetail, PX } from './detail.js';
import { makeCrowd, ambient } from './crowd.js';
import { makeLife } from './life.js';
import { makeFx } from './fx.js';
import { makeProp } from './props.js';
import { Stage } from './stage.js';
import { compile, last, whereAt } from './track.js';
import { SCENES, DAYS, sceneOf } from './script.js';
import { daily } from './daily.js';
import { PEOPLE, CHATTER, QUEST } from './people.js';
import { PLACES, blocked, groundAt, openOn, push } from './plan.js';
import { makeRig, HEIGHTS } from './cam.js';
import { makeWalk } from './walk.js';
import { makeUI } from './ui.js';
import { makeVoice } from './voice.js';
import { makeAudio } from './audio.js';

const KEY = 'tiantian-tongxin', $ = (s) => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, nap = () => new Promise((r) => setTimeout(r, 0));
// 每個地方飛過去時，從哪個方向看：[方位, 仰角, 距離]
const SHOT = { home: [0.58, 0.42, 13.5], upper: [0.3, 0.72, 13], roof: [0.85, 0.42, 11], plaza: [0.95, 0.42, 19], pool: [0.35, 0.5, 19], market: [0.5, 0.42, 19], gate: [0.95, 0.5, 19], porch: [-1.2, 0.3, 15], council: [1.3, 0.42, 17], prison: [0.5, 0.86, 16], temple: [0.75, 0.42, 58] };

export async function start(progress) {
  const save = { lamps: Array(7).fill(false), seen: [], voice: false, ...(() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })() }, store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 不能存就算了 */ } };
  const canvas = $('#scene'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.15, 1400), post = makePost(renderer); post.mix.uniforms.fade.value = 1;
  const step = async (k, f) => { const r = f(); progress(k); await nap(); return r; };
  await step(0.3, () => buildLand(scene)); await step(0.5, () => buildCity(scene)); await step(0.6, () => buildTemple(scene)); const home = await step(0.7, () => buildHome(scene)), light = makeLight(scene, renderer), crowd = await step(0.85, () => makeCrowd(scene)), life = makeLife(scene), detail = await step(0.95, () => makeDetail(scene)), fx = makeFx(scene), stage = new Stage(scene, crowd);
  const voice = makeVoice(), audio = makeAudio(), rig = makeRig(camera, canvas), walk = makeWalk(camera, canvas, $('#w-stick')); walk.stage = stage; walk.crowd = crowd;

  let day = 0, night = false, view = 'street', show = null, playing = null, paused = false, director = true, camI = -1, beatI = -1, hourI = -1, now = 0, gateY = 0, talk = null, follow = null, bare = false, bubble = null, frame = 0; const cache = new Map(), show4 = (sc) => { if (!cache.has(sc.id)) cache.set(sc.id, compile(sc)); return cache.get(sc.id); };
  // ---- 淡入淡出 ----
  const veil = post.mix.uniforms.fade; let fading = null; const fade = (to, dur) => new Promise((ok) => { fading?.ok(); fading = { from: veil.value, to, t: 0, dur: Math.max(0.01, dur), ok }; });
  let busy = 0; const dip = async (f, a = 0.35, b = 0.6) => { const me = ++busy; await fade(1, a); if (me !== busy) return false; f(); await fade(0, b); return true; };

  // ---- 擺好某一天、某個時間 ----
  function dress(sh, hour, o = {}) {
    show = sh; const sc = sh.sc, h = hour, spots = Object.values(sh.tracks).flatMap((s) => s.filter((q) => q.base !== 'off').map((q) => [q.x, q.z])); ambient(crowd, day, h, { quiet: sc.quiet, clear: sc.clear, skip: sc.skip, avoid: spots }); stage.load(sh, o.t ?? 0); stage.seek(o.t ?? 0); for (const s of home.stalls) { const v = openOn(s.when, day) && !night; s.open.visible = v; s.shut.visible = !v; } life.set(day, h, !night && day !== 6);
    light.st.phase = ((6 + day) / 14.75) * PI; light.st.eve = night && day === 5 ? 1 : 0; light.st.fire = day === 6 && !night ? 0 : 1; light.st.cloudGoal = sc.cloud ?? (day === 3 ? 0.7 : 0.2); audio.set({ day, night, hour: h });
  }
  const hourOf = (n) => (n ? 20.2 : 9 + (day % 3) * 0.6);
  const calmDay = () => dress(show4(daily(day, night)), hourOf(night));
  function setDay(d, n = night, { snap } = {}) { quitStory(); closeCard(); day = d; const was = night; night = n; ui.day(day, save.lamps, save.seen); ui.time(night); if (snap) { light.go(hourOf(n), true); calmDay(); refreshQuest(); return Promise.resolve(); } return dip(() => { light.go(hourOf(n), true); light.st.cloud = day === 3 ? 0.7 : 0.2; calmDay(); refreshQuest(); if (!walk.on && was !== n) audio.chime?.(); ui.toast(`${DAYS[day]}${night ? '晚上' : '早上'}`, 1.8); }); }
  // 日夜切換：看得見太陽下山、燈一盞一盞亮起來
  function setNight(n) { if (playing) return; night = n; ui.time(n); closeCard(); light.go(hourOf(n)); const me = ++busy; setTimeout(async () => { if (me !== busy) return; await fade(0.72, 0.35); if (me === busy) { calmDay(); refreshQuest(); } fade(0, 0.7); }, calm ? 50 : 1700); }

  // ---- 故事 ----
  // 鏡頭看的是人的名字時，換成他當時站的位置；坐著的人矮一點
  const LOW = new Set(['sit', 'kneel', 'lame', 'lie']), spot = (id, t, sh = playing) => { const w = whereAt(sh.tracks[id], t); return [w.x, w.y + (w.s.o.y ?? 0) + (LOW.has(w.s.base) ? 0.52 : w.s.base === 'bench' ? 0.72 : 0.86), w.z]; }, aim = (c, sh = playing) => (typeof c[1][0] === 'string' ? [spot(c[1][0], c[0] + 1.2, sh), ...c[1].slice(1)] : c[1]);
  const shotFor = ([at, az, el, r]) => (view === 'sky' ? { at: [lerp(at[0], 22, 0.45), 8, lerp(at[2], -6, 0.45)], az: rig.held ? undefined : lerp(az, -0.2, 0.5), el: 0.6, r: 165 } : view === 'street' ? { at, az: Math.abs(az) > 2 ? az : az * 0.8 + 0.1, el: Math.max(0.5, el), r: Math.max(36, r * 1.7) } : { at, az, el, r });
  function play(i, { t = 0 } = {}) {
    const sc = sceneOf(day, !!i), sh = show4(sc); ui.end(null); closeCard(); audio.begin(); voice.stop(); night = !!i; ui.time(night); const quick = playing; playing = sh; paused = true; ui.paused(false); ui.story(sc, night); ui.caption(null); ui.progress(0); if (view === 'walk') ui.quest(null);
    return dip(() => { dress(sh, sc.hour, { t }); light.go(sc.hour, true); light.st.cloud = light.st.cloudGoal; director = true; camI = beatI = -1; hourI = 0; rig.held = false; if (!walk.on) { view = quick || view === 'yard' || view === 'street' ? (quick ? view : 'yard') : view; rig.height(view); ui.view(view); rig.fly(shotFor(aim(last(sh.cams, t))), 0); camI = sh.cams.indexOf(last(sh.cams, t)); } else if (Math.hypot(walk.p.x - aim(sh.cams[0])[0][0], walk.p.z - aim(sh.cams[0])[0][2]) > 14) toStory(true); paused = false; if (sh.hold) paused = true; }, 0.4, 0.8);
  }
  function seekStory(t, soft) { if (!playing) return; voice.stop(); t = clamp(t, 0, playing.len - 0.05); stage.seek(t); beatI = -1; const h = last(playing.hours, t); hourI = playing.hours.indexOf(h); light.go(h[1], true); const c = last(playing.cams, t); if (director && !walk.on) { camI = playing.cams.indexOf(c); rig.fly(shotFor(aim(c)), soft ? 0.8 : 0); } }
  const jump = (k) => { if (!playing) return; const B = playing.beats.filter((b) => b.text || b.t1 - b.t > 1.5), i = B.findLastIndex((b) => b.t <= stage.t + 0.05), b = B[clamp(i + k, 0, B.length - 1)]; if (k > 0 && i === B.length - 1) return finish(); if (k < 0 && stage.t - B[Math.max(0, i)].t > 2.5) return seekStory(B[i].t, true); if (k > 0) { voice.stop(); stage.t = b.t; if (b.t - B[i].t1 > 1.5) seekStory(b.t, true); } else seekStory(b.t, true); };
  function pause(p = !paused) { if (!playing) return; paused = p; ui.paused(p); voice.pause(p); }
  function quitStory() { if (!playing) return; playing = null; paused = false; voice.stop(); ui.story(null); ui.caption(null); ui.follow(false); ui.end(null); ui.mark(null); audio.story(null); }
  function finish() { const sc = playing.sc; quitStory(); if (!save.seen.includes(sc.id)) save.seen.push(sc.id); if (sc.night) save.lamps[day] = true; store(); if (sc.night) audio.lampOn?.(); light.go(hourOf(night)); calmDay(); if (!walk.on) { view = 'yard'; rig.height(view); ui.view(view); } ui.day(day, save.lamps, save.seen); refreshQuest(); ui.end({ day, night: sc.night, scene: sc, lamps: save.lamps }); }
  function toStory(snap) { const c = aim(last(playing.cams, stage.t)), [x, , z] = c[0]; const f = () => { const s = spotNear(x, z, c[0][1], 6.5, c[1]); walk.start(s[0], s[1], s[2], c[0][1] + 0.6); walk.enter = 1; }; snap ? f() : dip(f, 0.25, 0.4); }

  // 在某一點旁邊找一個站得住、看得見的位置
  function spotNear(x, z, y, want = 2, az = 0) { let best = null; for (const r of [want, want * 0.7, want * 1.35, want * 0.45, want * 1.8]) for (let i = 0; i < 16; i++) { const a = az + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, g = groundAt(px, pz, y + 0.4); if (Math.abs(g - groundAt(x, z, y)) > 0.7) continue; const [qx, qz] = push(px, pz, g, 0.35); if (Math.hypot(qx - px, qz - pz) > 0.05) continue; if (blocked([px, g + 1.2, pz], [x, g + 1.1, z], 0.1)) continue; const L = Math.hypot(x - px, z - pz), inWay = (X, Z) => { const u = clamp(((X - px) * (x - px) + (Z - pz) * (z - pz)) / (L * L), 0, 1); return Math.hypot(X - px, Z - pz) < 0.8 || (u * L < L - 0.5 && Math.hypot(px + (x - px) * u - X, pz + (z - pz) * u - Z) < 0.42); }; if (crowd.list.some((c) => !c.off && inWay(c.x, c.z)) || Object.values(stage.fig).some((f) => f.on && Math.hypot(f.root.position.x - x, f.root.position.z - z) > 0.4 && inWay(f.root.position.x, f.root.position.z))) { best ??= [px, pz, Math.atan2(x - px, z - pz)]; continue; } return [px, pz, Math.atan2(x - px, z - pz)]; } return best ?? [x, z + 0.8, PI]; }

  // ---- 從哪裡看 ----
  function setView(v) {
    if (v === 'walk') return enterWalk(); const was = view; view = v; ui.view(v); closeCard(); follow = null; if (walk.on) leaveWalk(v); rig.held = false; director = true; ui.follow(false);
    if (playing) { rig.height(v); camI = playing.cams.indexOf(last(playing.cams, stage.t)); rig.fly(shotFor(aim(playing.cams[camI])), 1.8); } else { rig.view(v, was === v ? 1.2 : 2.2); if (v === 'yard' && night && was !== v) rig.fly({ ...HEIGHTS.yard, at: [-3.4, 6.9, 51], el: 0.44, r: 12.5 }, 2.2); }
  }
  function goPlace(k) { const p = PLACES[k], [az, el, r] = SHOT[k]; view = r > 30 ? 'street' : 'yard'; ui.view(view); rig.height(view); rig.held = false; if (playing) director = false; rig.fly({ at: p.at, az, el, r }, 2.4); if (!playing) ui.card({ tag: '地方', name: p.name, bio: p.note + (p.ref ? `（${p.ref}）` : ''), asks: [{ q: '走進去看看', f: () => { closeCard(); enterWalk(p); } }] }); }
  function enterWalk(p) {
    if (walk.on && !p) return; closeCard(); follow = null; audio.begin(); view = 'walk'; ui.view(view); ui.walk(true); rig.on = false; const t = rig.cur.t; let s, ref = 99; if (playing) { const c = aim(last(playing.cams, stage.t)); s = spotNear(c[0][0], c[0][2], c[0][1], 6.5, c[1]); ref = c[0][1] + 0.6; } else { p ??= Object.values(PLACES).sort((a, b) => Math.hypot(a.at[0] - t.x, (a.at[1] - t.y) * 3, a.at[2] - t.z) - Math.hypot(b.at[0] - t.x, (b.at[1] - t.y) * 3, b.at[2] - t.z))[0]; s = p.from; ref = p.at[1] + 0.5; }
    if (!playing) crowd.room(s[0], s[1]); walk.start(s[0], s[1], s[2], ref); if (calm) walk.enter = 1; ui.hint(matchMedia('(pointer: coarse)').matches ? '用左下角的搖桿走路，拖曳畫面轉頭，點人可以說話' : '用 W A S D 或方向鍵走路，拖曳畫面轉頭，也可以點地上走過去'); setTimeout(() => ui.hint(null), 7000); refreshQuest();
  }
  function leaveWalk(v) { const e = camera.position.clone(); walk.end(); ui.walk(false); ui.chat(null); held(null); talk = null; stage.say = stage.gaze = null; stage.me = null; rig.on = true; const f = V(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw)); rig.cur.t.copy(e).addScaledVector(f, 2); rig.cur.az = walk.yaw; rig.cur.el = 0.1; rig.cur.r = 2.4; rig.height(v); }
  const exitWalk = () => { const p = walk.p.clone(); view = 'yard'; ui.view(view); leaveWalk(view); if (playing) { director = true; camI = -1; } else rig.fly({ at: [p.x, p.y + 1, p.z], az: walk.yaw, el: 0.45, r: 13 }, 1.6); };
  rig.cb.touch = () => { if (playing && director) { director = false; ui.follow(true, '跟著故事看'); } follow = null; };

  // ---- 點人、跟人說話 ----
  const a3 = V(), scr = (p) => { a3.copy(p).project(camera); return a3.z > 1 || Math.abs(a3.x) > 1.05 || Math.abs(a3.y) > 1.05 ? null : [(a3.x * 0.5 + 0.5) * innerWidth, (0.5 - a3.y * 0.5) * innerHeight, a3.z]; };
  const eyeOf = (o, p = V()) => (o.id ? stage.fig[o.id].eye(p) : p.set(o.a.x, o.a.y + 1.12 * o.a.s, o.a.z));
  function pick(x, y) { let best = null, bd = 1; const test = (o, base) => { const e = eyeOf(o), d = camera.position.distanceTo(e); if (d > 90) return; const h = scr(e), f = scr(base); if (!h || !f) return; const H = Math.max(26, Math.hypot(h[0] - f[0], h[1] - f[1]) * 1.25), cx = (h[0] + f[0]) / 2, cy = (h[1] + f[1]) / 2 - H * 0.05, k = Math.max(Math.abs(x - cx) / (H * 0.34 + 8), Math.abs(y - cy) / (H * 0.6 + 8)); if (k > 1) return; const s = d * (0.6 + k * 0.6); if (best && s > bd) return; if (blocked([camera.position.x, camera.position.y, camera.position.z], [e.x, e.y, e.z], 0.3)) return; best = o; bd = s; }; const b = V(); for (const [id, f] of Object.entries(stage.fig)) if (f.on && f.root.visible) test({ id }, b.copy(f.root.position)); for (const a of crowd.list) if (!a.off && a.dist < 40) test({ a }, b.set(a.x, a.y, a.z)); return best; }
  // 點到地上的哪裡
  const ray = new THREE.Raycaster(); function floor(x, y) { ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera); const { origin: o, direction: d } = ray.ray; for (let t = 0.4; t < 30; t += 0.12) { const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t, g = groundAt(px, pz, walk.p.y + 0.8); if (py <= g + 0.02) return [px, pz]; } return null; }
  const introOf = (id) => { const P = PEOPLE[id]; return { tag: P.real ? `聖經裡的人物，${P.ref}` : '為了故事想像的人物', name: P.name, bio: P.bio }; };
  function speak(id, text, ref, mood = 'smile') { ui.line(text, ref); talk = { id, t: 0, len: 1.4 + text.length * 0.17, mood }; stage.say = { id, mood, m: 0 }; stage.gaze = id; voice.say(text, id); audio.blip?.(PEOPLE[id], text.length); }
  function meet(id) {
    const P = PEOPLE[id]; if (!P) return; if (playing) { ui.card(introOf(id)); return; } const hi = (night ? P.hi.night : P.hi[`d${day}`]) ?? P.hi.all; ui.card({ ...introOf(id), line: hi, asks: P.ask.map(([q, a, r]) => ({ q, f: () => speak(id, a, r, P.mood) })) }); speak(id, hi, null, 'happy'); greeted(id); if (walk.on) walk.lookAt(eyeOf({ id }));
    else { const e = eyeOf({ id }), f = stage.fig[id].root.rotation.y; let az = f + 0.35, el = 0.12; for (const [q, w] of [[0.35, 0.12], [-0.35, 0.12], [0.9, 0.2], [-0.9, 0.2], [0.2, 0.5], [1.6, 0.5], [-1.6, 0.5]]) { const A = f + q, r = 3.6; az = A; el = w; if (!blocked([e.x, e.y, e.z], [e.x + Math.sin(A) * Math.cos(w) * r, e.y + Math.sin(w) * r, e.z + Math.cos(A) * Math.cos(w) * r], 0.4)) break; } view = 'yard'; rig.height('yard'); ui.view('yard'); const tall = innerWidth < 760; rig.fly({ at: [e.x + (tall ? 0 : Math.cos(az) * 0.5), e.y - (tall ? 0.3 : 0.25), e.z - (tall ? 0 : Math.sin(az) * 0.5)], az, el, r: tall ? 4.4 : 3.6 }, 1.5); follow = id; }
  }
  function chatter(a) { const T = a.z < -30 && a.x > 40 ? 'temple' : null, L = CHATTER[a.type] ?? (Math.random() < 0.35 && T ? CHATTER.temple : CHATTER[night ? 'night' : `d${day}`]); a.told = ((a.told ?? Math.floor(Math.random() * L.length)) + 1) % L.length; const text = L[a.told]; a.hush = now + 4.2; ui.chat(text, 4.2); bubble = a; voice.say(text, a.type === 'boy' || a.type === 'girl' ? 'boy2' : 'x'); greeted(a); }
  function closeCard() { ui.card(null); if (talk) voice.stop(); talk = null; stage.say = null; stage.gaze = null; if (follow) { follow = null; } }
  rig.cb.tap = (x, y) => { const o = pick(x, y); if (!o) return closeCard(); if (o.id) meet(o.id); else if (!playing) { chatter(o.a); } };
  walk.tap = (x, y) => { const o = pick(x, y); if (o) { const p = o.id ? stage.fig[o.id].root.position : o.a, d = Math.hypot(p.x - walk.p.x, p.z - walk.p.z); if (d < 3) return o.id ? meet(o.id) : !playing && chatter(o.a); const k = 1 - 1.5 / d; walk.goTo(walk.p.x + (p.x - walk.p.x) * k, walk.p.z + (p.z - walk.p.z) * k); then = o; return; } const f = floor(x, y); then = null; if (f) walk.goTo(...f); }; let then = null;

  // ---- 每天的忙：白天幫一個人，晚上點燈 ----
  const LAMPS = [[-6.95, 6.58, 50.1], [-0.35, 6.58, 53.7], [2.6, 6.02, 44.2], [-12.7, 9.02, 45.2], [-18.9, 9.02, 55.4]], lampMesh = LAMPS.map((p) => { const m = makeProp('lamp'); m.position.set(...p); m.visible = false; scene.add(m); return m; }); let Q = null, carry = null;
  const thing = {}, mesh = (k) => { if (!thing[k]) { thing[k] = makeProp(k); thing[k].visible = false; scene.add(thing[k]); } return thing[k]; }; function held(k) { if (carry) mesh(carry).visible = false; carry = k; }
  function refreshQuest() { held(null); for (const m of Object.values(thing)) m.visible = false; Q = night ? { night: true, lit: LAMPS.map(() => false), title: '幫利百加點燈', text: '天黑了。院子、樓梯和屋頂上，還有五盞小油燈沒有點。', n: 0 } : { ...QUEST[day], state: QUEST[day].take ? 0 : 1, n: 0, met: new Set() }; if (Q.take) { const [x, z] = Q.take.at, y = groundAt(x, z, Q.take.y + 0.6), m = mesh(Q.take.item); Q.spot = V(x, y, z); m.position.copy(Q.spot).add(V(0, m.userData.hold === 'head' ? 0 : 0.02, 0)); m.rotation.set(0, 0.6, 0); m.scale.setScalar(1); m.visible = true; } lampMesh.forEach((m) => (m.visible = night)); showQuest(); }
  function showQuest() { if (!walk.on || playing) return ui.quest(null); if (Q.done) return ui.quest({ title: '謝謝你！', text: Q.night ? '五盞燈都亮了。去坐在大家旁邊，聽聽他們說話吧。' : `${Q.title}，完成了。${Q.ref ? `（${Q.ref}）` : ''}`, done: true }); ui.quest({ title: Q.title, text: Q.night ? `${Q.text}（${Q.n}/5）` : Q.state === 0 || !Q.take ? Q.text + (Q.greet ? `（${Q.n}/${Q.greet}）` : Q.jump && Q.n ? `（${Q.n}/${Q.jump}）` : '') : `拿到了。送去給${PEOPLE[Q.to].name}吧。`, go: !Q.greet }); }
  function questDone(id) { if (Q.done) return; Q.done = true; held(null); audio.good?.(); if (!save.lamps[day]) { save.lamps[day] = true; store(); ui.day(day, save.lamps, save.seen); setTimeout(() => ui.toast(`點亮了${DAYS[day]}的燈`), 2600); } if (id) { ui.card({ ...introOf(id), line: Q.thanks, ref: Q.ref, asks: PEOPLE[id].ask.map(([q, a, r]) => ({ q, f: () => speak(id, a, r) })) }); speak(id, Q.thanks, Q.ref, 'laugh'); walk.lookAt(eyeOf({ id })); } else ui.toast(Q.night ? '燈都亮了' : Q.thanks); showQuest(); }
  function greeted(o) { if (!Q?.greet || Q.done || !walk.on || Q.met.has(o)) return; Q.met.add(o); Q.n++; showQuest(); if (Q.n >= Q.greet) questDone(); }
  function questGo() { if (Q.done) return; const f = (x, z, y, r, up = 0.5) => dip(() => { const s = spotNear(x, z, y, r, 0.6); walk.start(s[0], s[1], s[2], y + 0.6); walk.enter = 1; walk.lookAt(V(x, y + up, z)); }, 0.25, 0.4); if (Q.night) { const i = Q.lit.indexOf(false), p = LAMPS[i]; return f(p[0], p[2], p[1], 1.5, 0.2); } if (Q.state === 0) return f(Q.spot.x, Q.spot.z, Q.spot.y, 1.6); const p = stage.fig[Q.to].root.position; f(p.x, p.z, p.y, 1.9, 1); }

  let near = null, scan = 0; function reach(dt) {
    scan -= dt; if (scan > 0) return; scan = 0.12; const p = walk.p, acts = [], fx = -Math.sin(walk.yaw), fz = -Math.cos(walk.yaw); let best = null, bd = 9; const see = (o, x, z, y, r) => { if (Math.abs(y - p.y) > 1.3) return; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > r) return; const c = (dx * fx + dz * fz) / (d || 1); if (c < 0.35 && d > 0.8) return; const s = d * (1.6 - c * 0.6); if (s < bd) { bd = s; best = o; } }; for (const [id, f] of Object.entries(stage.fig)) if (f.on) see({ id }, f.root.position.x, f.root.position.z, f.root.position.y, 2.5); if (!best) for (const a of crowd.list) if (!a.off && a.dist < 3.4) see({ a }, a.x, a.z, a.y, 2.2); near = best;
    if (playing) { const c = aim(last(playing.cams, stage.t))[0], far = Math.hypot(c[0] - p.x, c[2] - p.z) > 16 || Math.abs(c[1] - 1 - p.y) > 4; ui.follow(far, '帶我到故事那裡'); ui.acts([]); return; }
    if (Q && !Q.done) { if (Q.night) { const i = LAMPS.findIndex((q, j) => !Q.lit[j] && Math.hypot(q[0] - p.x, q[2] - p.z) < 2 && Math.abs(q[1] - p.y) < 1.6); if (i >= 0) acts.push({ label: '點亮油燈', f: () => { Q.lit[i] = true; Q.n++; audio.lampOn?.(); showQuest(); if (Q.n === 5) questDone(); scan = 0; } }); } else if (Q.state === 0 && Q.spot.distanceTo(p) < 2.1) acts.push({ label: Q.take.label, f: () => { Q.state = 1; held(Q.take.item); audio.pick?.(); showQuest(); scan = 0; } }); else if (Q.to && Q.state === 1 && stage.fig[Q.to]?.on && stage.fig[Q.to].root.position.distanceTo(p) < (Q.jump ? 4 : 2.6)) acts.push({ label: Q.jump ? `${Q.give}（${Q.n}/${Q.jump}）` : Q.give, f: () => { if (!Q.jump) return questDone(Q.to); if (!walk.hop) walk.hop = 1; } }); }
    if (near && !ui.chatting && !(near.id && talk?.id === near.id && ui.cardOpen())) acts.push({ label: near.id ? `跟${PEOPLE[near.id].name}說話` : '打招呼', f: () => (near ? (near.id ? meet(near.id) : chatter(near.a)) : 0) }); ui.acts(acts.slice(0, 2)); if (ui.cardOpen() && talk && stage.fig[talk.id] && stage.fig[talk.id].root.position.distanceTo(p) > 5) closeCard();
  }
  let hopped = 0; function hops() { if (walk.hop && !hopped) { hopped = 1; audio.step?.(1.4); if (Q?.jump && !Q.done && !playing && stage.fig[Q.to]?.on && stage.fig[Q.to].root.position.distanceTo(walk.p) < 4.2) { Q.n++; showQuest(); scan = 0; if (Q.n >= Q.jump) setTimeout(() => questDone(Q.to), 500); } } else if (!walk.hop) hopped = 0; }

  // ---- 按鈕 ----
  const setVoice = (v) => { if (v && !voice.can) return; voice.on = v; save.voice = v; store(); ui.voice(v); if (v && playing) beatI = -1; if (v && !voice.ready) ui.toast('這台裝置沒有中文語音，請先在系統裡安裝'); }, setBare = (v) => { bare = v; ui.bare(v); };
  const ui = makeUI({
    day: (d) => setDay(d), view: setView, play, time: () => { if (playing) { const s = !night; quitStory(); setDay(day, s); } else setNight(!night); }, sound: () => { audio.begin(); audio.on = !audio.on; ui.sound(audio.on); }, voice: () => setVoice(!voice.on), book: () => { if (playing) pause(true); ui.book(); }, hide: () => setBare(!bare), prev: () => jump(-1), next: () => jump(1), pause: () => pause(), quit: () => { quitStory(); dip(() => { light.go(hourOf(night), true); calmDay(); refreshQuest(); ui.day(day, save.lamps, save.seen); if (!walk.on) rig.held = false; }, 0.25, 0.5); }, scrub: (k) => seekStory(k * playing.len),
    follow: () => { if (walk.on) return toStory(); director = true; rig.held = false; ui.follow(false); camI = playing.cams.indexOf(last(playing.cams, stage.t)); rig.fly(shotFor(aim(playing.cams[camI])), 1.6); }, leave: exitWalk, questGo, questMin: () => ui.questMin(), closeCard, place: goPlace, endClose: () => { ui.end(null); if (!walk.on) rig.view('yard', 1.6); }, endWalk: () => { const p = PLACES[sceneOf(day, night).place]; ui.end(null); enterWalk(p); }, nextDay: () => { ui.end(null); const d = (day + 1) % 7; setDay(d, false).then(() => play(0)); },
  });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.code, btn = e.target.closest?.('button, [role=slider]'); if (k === 'Escape') { if (bare) setBare(false); else if (!$('#book').hidden) ui.closeBook(); else if (!$('#end').hidden) { ui.end(null); } else if (ui.cardOpen()) closeCard(); else if (playing) ui && $('#s-quit').click(); else if (walk.on) exitWalk(); return; } if (ui.modal()) return;
    if (k === 'KeyH') return setBare(!bare); if (k === 'KeyN') return $('#b-time').click(); if (k === 'KeyM') return $('#b-sound').click(); if (k === 'KeyR') return $('#b-voice').click(); const v = { Digit1: 'sky', Digit2: 'street', Digit3: 'yard', Digit4: 'walk' }[k]; if (v) return setView(v); if (walk.on) { if (k === 'KeyE') ui.actList?.[0]?.f(); if (k === 'KeyF') ui.actList?.[1]?.f(); if (playing && k === 'KeyP') pause(); return; }
    if (k === 'Space' && playing && !btn) { pause(); e.preventDefault(); } if (playing && !btn && (k === 'ArrowRight' || k === 'ArrowLeft') && !e.shiftKey) { jump(k === 'ArrowRight' ? 1 : -1); return; } const t = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08], KeyA: [-0.12, 0], KeyD: [0.12, 0], KeyW: [0, 0.08], KeyS: [0, -0.08] }[k]; if (t && !btn) { rig.turn(...t); e.preventDefault(); } if (k === 'Equal' || k === 'NumpadAdd') rig.zoom(0.88); if (k === 'Minus' || k === 'NumpadSubtract') rig.zoom(1.14);
  });

  // ---- 畫質：跑不動就一級一級降 ----
  const tier = [1, 0.84, 0.7, 0.58], DOTS = 1.9e6; let lv = 0, slow = 0, fast = 0, frames = 0, acc = 0, rounds = 0, ms0 = 0, stuck = false, cap = 0;
  // 底下有面板的時候，畫面中心往上移，主角才不會被蓋住
  let lift = 0, liftTo = 0; const lifting = (dt) => { if (frame % 20 === 1) { const e = walk.on || bare ? null : innerWidth < 760 && ui.cardOpen() ? $('#card') : playing ? $('#story') : $('#dock'); liftTo = e ? (e.offsetHeight + 16) * 0.45 : 0; } if (Math.abs(liftTo - lift) < 0.5) return; lift += (liftTo - lift) * Math.min(1, dt * 5); camera.setViewOffset(innerWidth, innerHeight, 0, lift, innerWidth, innerHeight); };
  function size() { const w = innerWidth, h = innerHeight, dp = devicePixelRatio || 1, r = Math.max(Math.min(dp, 1.75, Math.sqrt(DOTS / (w * h))), Math.min(dp, 1) * 0.7) * tier[lv]; renderer.setPixelRatio(r); renderer.setSize(w, h, false); post.size(w, h, r); post.on = lv < 3; camera.aspect = w / h; camera.fov = walk.on ? 56 : rig.fov; camera.setViewOffset(w, h, 0, lift, w, h); const px = (h * r) / (2 * Math.tan((camera.fov * PI) / 360)); light.size(px * 1.0); life.size(px); fx.size(px); for (const p of ui.pins) p.w = 0; } addEventListener('resize', size);
  const pace = (dt) => { frames++; acc += dt; if (acc < 0.8) return; const ms = (acc / frames) * 1000; acc = frames = 0; app.ms = ms; if (stuck || rounds++ < 3 || document.visibilityState !== 'visible') return; slow = ms > 23 ? slow + 1 : 0; fast = ms < 17.6 ? fast + 1 : 0; if (lv === 3 && slow >= 2 && ms > ms0 * 0.88) { stuck = true; lv = 1; size(); return; } if (slow >= 2 && lv < 3) { if (!lv) ms0 = ms; cap = lv + 1; lv = Math.min(3, lv + (ms > 40 && lv < 2 ? 2 : 1)); slow = 0; size(); } else if (fast >= 14 && lv && cap < 9) { if (lv <= cap) cap = 9; lv--; fast = 0; size(); } };

  // ---- 每一格 ----
  const foc = V(), q1 = V(), inRoom = (x, z, r) => Math.hypot(rig.cur.t.x - x, rig.cur.t.z - z) < r && rig.cur.r < 46;
  // 近看的時候，站在鏡頭和主角中間的人先不畫，才不會只看到後腦勺
  const h1 = V(), h2 = V(), hide = (p) => { const L = h1.copy(rig.cur.t).sub(camera.position).length(), d = h2.copy(p).sub(camera.position), D = d.length(); if (D < Math.min(2, L * 0.6)) return true; if (L > 9) return false; const t = d.dot(h1) / L; return t > 0 && t < L * 0.66 && Math.sqrt(Math.max(0, D * D - t * t)) < 0.42; };
  function tick(dt, draw = true) {
    now += dt; frame++; lifting(dt); if (fading) { fading.t += dt; veil.value = lerp(fading.from, fading.to, ease(clamp(fading.t / fading.dur))); if (fading.t >= fading.dur) { const f = fading; fading = null; f.ok(); } }
    // 故事往前走；朗讀還沒唸完，就在這一句的結尾等一下
    if (playing) {
      if (!paused) { const b = stage.beat(), t = stage.t + dt; stage.t = voice.busy && b?.text && t > b.t1 - 0.02 ? Math.max(stage.t, b.t1 - 0.02) : t; } if (stage.t >= playing.len) { finish(); } else {
        const b = stage.beat(), i = b ? b.i : -1; if (i !== beatI) { beatI = i; if (b?.text) { ui.caption(b); voice.say(b.text, b.who); audio.line?.(b); } } if (b?.text && stage.t > b.t1 + 2.2) ui.caption(null); const hi = last(playing.hours, stage.t), j = playing.hours.indexOf(hi); if (j !== hourI) { hourI = j; light.go(hi[1]); }
        const c = last(playing.cams, stage.t), n = playing.cams.indexOf(c); if (n !== camI && !walk.on) { if (!director && rig.idle > 4 && !ui.cardOpen()) { director = true; ui.follow(false); } if (director) { const A = aim(c), a = playing.cams[camI] ? aim(playing.cams[camI])[0] : [0, 0, 0], far = Math.hypot(a[0] - A[0][0], a[2] - A[0][2]), s = shotFor(A); if (view === 'yard' || far > (view === 'sky' ? 40 : 7) || camI < 0) rig.fly(s, calm || (view === 'yard' && c[2] === 0) || far > 60 ? 0 : Math.max(c[2], 1.4)); } camI = n; } if (director && view === 'yard' && !walk.on && !rig.moving && typeof c[1][0] === 'string') { const q = spot(c[1][0], stage.t); rig.goal.t.lerp(q1.set(...q), 1 - Math.exp(-dt * 3)); } ui.progress(stage.t / playing.len); audio.story(playing, stage.t);
      }
    } else stage.t += dt;
    // 鏡頭
    if (walk.on) { if (Math.abs(camera.fov - 56) > 0.1) { camera.fov = innerWidth < innerHeight ? 66 : 56; if (Math.abs(camera.fov - walk.fov) > 0.1 || !walk.fov) { walk.fov = camera.fov; camera.updateProjectionMatrix(); } } hops(); walk.update(dt); stage.me = walk.p; if (walk.moved > 1.05) { walk.moved = 0; audio.step?.(1); } if (then && !walk.going) { const p = then.id ? stage.fig[then.id].root.position : then.a; if (Math.hypot(p.x - walk.p.x, p.z - walk.p.z) < 2.8) then.id ? meet(then.id) : !playing && chatter(then.a); then = null; } }
    else { walk.fov = 0; if (follow && !rig.moving && stage.fig[follow]?.on) { eyeOf({ id: follow }, q1); } rig.update(dt); stage.me = null; }
    if (fx.st.shake.lengthSq() > 1e-8) camera.position.add(fx.st.shake); camera.updateMatrixWorld();
    const T = walk.on ? foc.set(walk.p.x - Math.sin(walk.yaw) * 9, walk.p.y + 1, walk.p.z - Math.cos(walk.yaw) * 9) : foc.copy(rig.cur.t), R = walk.on ? 9 : rig.cur.r; scene.fog.near = R * 0.8 + 40; scene.fog.far = 760; light.st.focus.copy(T); light.st.size = walk.on ? 20 : clamp(R * 0.78, 11, 150); light.update(dt, now);
    home.lid.visible = walk.on || !inRoom(-6, 37, 8.5); home.cell.lid.visible = walk.on || !inRoom(-20.5, -52, 11); { const g = playing ? last(playing.gates, stage.t)?.[1] ?? 0 : 0; gateY += (g - gateY) * (1 - Math.exp(-dt * 1.6)); home.cell.gate.rotation.y = gateY; }
    if (talk) { talk.t += dt; const m = talk.t / talk.len; stage.say = m < 1 ? { id: talk.id, mood: talk.mood, m } : voice.busy ? { id: talk.id, mood: talk.mood, m: 0.5 } : null; } stage.jump = fx.st.jump; stage.hide = walk.on ? null : hide; const cs = playing && last(playing.cams, stage.t)[1][0]; stage.star = follow ?? (typeof cs === 'string' ? cs : null); stage.update(dt, now, camera); crowd.update(dt, now, camera, stage.me, stage.hide); life.update(dt, now, camera, walk.on ? [walk.p] : []);
    const flames = [...stage.lamps]; if (night && !playing) LAMPS.forEach((p, i) => { if (Q?.lit?.[i] || !walk.on) flames.push([q1.clone().set(p[0], p[1] + 0.09, p[2] + 0.075), 0.09, 1, i]); }); fx.update(stage.t, now, playing, stage, flames); light.lamps(T, dt, flames.map((f) => [f[0].x, f[0].y, f[0].z, 0.12])); lampMesh.forEach((m) => (m.visible = night && !playing));
    if (walk.on) reach(dt); if (carry) { const m = mesh(carry), s = Math.min(1, innerWidth / innerHeight); q1.set(0.3 * s + 0.04, carry === 'cloak' ? -0.36 : -0.52, -0.95).applyQuaternion(camera.quaternion).add(camera.position); m.position.copy(q1); m.rotation.set(0, walk.yaw + 0.5, 0); m.visible = walk.on && !playing; m.scale.setScalar(0.8); }
    // 泡泡和地名
    if (frame % 2 === 0 && !bare) { const L = stage.line, id = playing && L ? playing.sc.voices?.[L.who] ?? L.who : talk && !playing ? talk.id : null, f = id && stage.fig[id]; let m = null; if (f?.on && (playing || talk.t < talk.len)) { f.eye(q1); q1.y += 0.42 * f.s; if (camera.position.distanceTo(q1) < 80) m = scr(q1); } ui.mark(m); if (bubble && ui.chatting) { q1.set(bubble.x, bubble.y + 1.55 * bubble.s, bubble.z); a3.copy(q1).project(camera); ui.chatAt(a3.z > 1 || Math.abs(a3.x) > 1 ? null : [clamp((a3.x * 0.5 + 0.5) * innerWidth, 130, innerWidth - 130), Math.max(innerWidth < 760 ? 190 : 170, (0.5 - a3.y * 0.5) * innerHeight)]); } else ui.chatAt(null); const box = []; for (const p of ui.pins) { let xy = null; if (view === 'sky' && !walk.on) { const P = PLACES[p.k]; q1.set(P.at[0], P.at[1] + (p.k === 'temple' ? 14 : 5), P.at[2]); xy = scr(q1); if (xy) { const w = (p.w || 90) + 10, hot = playing && playing.sc.place === p.k; if (xy[1] < 110 || xy[1] > innerHeight - liftTo / 0.45 - 4 || box.some((b) => Math.abs(b[0] - xy[0]) < (b[2] + w) / 2 && Math.abs(b[1] - xy[1]) < 34)) xy = null; else { xy[0] = clamp(xy[0], w / 2 + 4, innerWidth - w / 2 - 4); box.push([xy[0], xy[1], w]); } ui.pin(p, xy, hot); continue; } } ui.pin(p, xy); } }
    PX.v = (2 * Math.tan((camera.fov * PI) / 360)) / (renderer.domElement.height || 800); audio.update?.(dt, { talk: voice.busy, x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: walk.on ? walk.yaw : rig.cur.az, focus: T, r: R, walk: walk.on, night: AIR.night.value, wind: fx.st.wind, quake: fx.st.quake });
    if (!draw) return; if (frame % 3 === 0 || app.fresh) detail.update(camera); const every = light.moving ? 3 : R > 90 ? 8 : 2; if (frame % every === 0 || app.fresh) renderer.shadowMap.needsUpdate = true; app.fresh = false; post.mix.uniforms.night.value = AIR.night.value; renderer.info.reset(); post.render(scene, camera);
  }
  // ui.pins 裡，故事正在發生的地方排最前面，才不會被別的地名擠掉
  ui.pins.sort((a, b) => ['temple', 'home', 'market', 'council', 'gate', 'prison', 'pool', 'porch', 'plaza', 'upper', 'roof'].indexOf(a.k) - ['temple', 'home', 'market', 'council', 'gate', 'prison', 'pool', 'porch', 'plaza', 'upper', 'roof'].indexOf(b.k));

  const app = { scene, camera, renderer, rig, walk, stage, crowd, life, light, fx, home, post, voice, audio, ui, save, detail, play, seekStory, setDay, setNight, setView, goPlace, enterWalk, meet, chatter, finish, questGo, pause, tick, THREE, PLACES, SCENES, fresh: true, get day() { return day; }, get night() { return night; }, get view() { return view; }, get playing() { return playing; }, get quest() { return Q; }, get level() { return lv; }, set still(v) { still = v; } }; window.app = app; let still = false;
  if (!voice.can) ui.noVoice(); else setVoice(!!save.voice); ui.sound(audio.on); const H = new URLSearchParams(location.search), d0 = +(H.get('day') ?? 0); size(); setDay(clamp(d0 | 0, 0, 6), H.get('night') === '1', { snap: true }); ui.view('street'); rig.height('street'); rig.fly({ at: [30, 8, 6], az: -0.15, el: 0.62, r: 150 }, 0);
  renderer.compile(scene, camera); tick(0.016); progress(1); await nap(); document.body.classList.remove('loading'); fade(0, 1.2); rig.view('street', calm ? 0 : 4.2);
  let past = performance.now(); const loop = (t) => { requestAnimationFrame(loop); if (still) { past = t; return; } const dt = Math.min(0.1, (t - past) / 1000); past = t; if (dt <= 0) return; pace(dt); tick(Math.min(dt, 0.05)); }; requestAnimationFrame(loop); window.ready = true;
}
