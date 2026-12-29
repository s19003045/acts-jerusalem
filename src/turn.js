// 輪到你：故事演到一半停下來，請看的人動手做一件事，做完才往下走。寫在劇本那一拍的 turn 裡：
//   { do: 'tap', say: '點一下…', on: ['人物' 或 '東西' 或 [x,y,z]…], n: 每個要點幾下, item: 點了會拿到什麼, from: 從誰那裡拿, react: { 姿勢 }, all: 每點一下大家一起做的姿勢, sfx }
//     words: 每一下念一個字；talk: { 人: '點到他，他會說什麼' }；move: { 人: '劇本裡的東西' } 把那樣東西搬到他手上；put: 放在地上的東西；keep: 拿著幾秒（不寫就到這一幕演完）
//   完成的字（yay）不可以先說出下一句的內容，想不到就寫成空的
//   real: '徒 3:7' 這件事是經文寫的，標題旁邊會寫「照經文」；不寫就是「想像的」；有人回答的寫「回答是想像的」，連題目也是想像的加 made: 1
//   auto: 幾秒沒動就先示範（不寫是 16）
//   每一種都可以加：cam 這時候的鏡頭、btn 按鈕的字、yay 做完說的話、quiet 不要熱鬧的聲音
//     step: 1 每點一下，故事往前演一段（走一步、推一下），點完剛好演完
//     spin: 1 每點一下，石磨轉六分之一圈；glow: 大小 點到的地方亮起來
//     raw: 1 鏡頭照寫的擺，不要自動退後把每個記號都裝進來
//     hours: 每點一下，天色走到幾點
//     tip: 秤的名字，一開始斜斜的，每放一顆就平一點
//     rattle: 1 東西一直晃，點一下晃得小一點，點完才停
//   { do: 'light', on: ['燈的名字'…] }：燈還沒點，點一下才亮
//   { do: 'find', on: [人…], yes: [對的人…], no: { 人: '他會怎麼說' }, hear: { 人: '他一直在說的話' }, say }：有 hear 的，會一個一個輪流說，用聽的來找；找一找，點錯了對方會好好回答，沒有扣分
//   { do: 'hold', say }：按住才會往前演，放開就停。用在拉人起來、推門這種要出力的事
//   { do: 'pick', say, opts: [['我會說的話', 誰回答, '他怎麼回答']…] }：沒有標準答案，每一個都有人好好回應
// 放著不動，七秒後提醒，十六秒後以利會先示範（「慢慢看」的時候不會，會一直等）。隨時可以按「看下去」。
import { V, clamp, lerp } from './kit.js';

const $ = (s) => document.querySelector(s), $$ = (s) => document.querySelectorAll(s), el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c.filter((x) => x != null)); return e; };
const HAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11.5V5.2a1.6 1.6 0 0 1 3.2 0v5l4.9 1.1c1.2.3 1.9 1.3 1.7 2.5l-.8 4.4c-.2 1.3-1.3 2.3-2.7 2.3h-3.2c-.9 0-1.7-.4-2.2-1.1L5.6 14.6a1.5 1.5 0 0 1 2.3-1.9z"/></svg>';

export function makeTurn({ stage, audio, scr, chat, caption, name, slow, calm, say, chain, busy, sky }) {
  const box = $('#turn'), spots = $('#spots'), p = V(), q = V(); let T = null;
  // 要點的東西在畫面哪裡：人看胸口，東西看它自己
  const where = (o, v = p) => { if (Array.isArray(o)) return v.set(...o); const f = stage.fig[o]; if (f?.on) return f.bones.chest.getWorldPosition(v); const it = stage.items.find((i) => i.n === o); return it?.m.visible ? v.copy(it.m.position).setY(it.m.position.y + (it.kind === 'lamp' ? 0.12 : 0.08)) : null; };
  /* 記號放哪裡（畫面上的位置）：要點的是人，就放在腳邊，才看得到臉和他說的話；腳在畫面外面，就放在臉的下面。會搖的東西放在上面，才看得到它在搖 */
  const mark = (s) => { const f = typeof s.on === 'string' && stage.fig[s.on], c = where(s.on, p); if (!c) return null; if (T.o.rattle) c.y += 0.46; const a = scr(c); if (!f?.on) return a; const face = scr(f.eye(q)), foot = scr(q.copy(f.root.position).setY(f.root.position.y + 0.12)); if (!a && !face) return null; const [x, y] = foot ?? [(a ?? face)[0], 1e4]; return [x, Math.max(Math.min(y, T.top), face ? Math.min(face[1] + 58, T.top) : 0)]; };
  const label = (o, i) => (typeof o === 'string' && stage.fig[o] ? name(o) : `第 ${i + 1} 個`);
  const pop = (x, y) => { if (calm || x == null) return; const b = el('i', { className: 'pop' }); b.style.transform = `translate(${x}px, ${y}px)`; for (let i = 0; i < 9; i++) b.append(el('u', { style: `--a:${i * 40 + 8}deg;--d:${i % 2 ? 46 : 66}px` })); spots.append(b); setTimeout(() => b.remove(), 700); };
  const left = () => T.L.filter((s) => s.n > 0).length;
  function count() { const o = T.o, all = T.L.length, one = T.L[0]; if (o.words) return $('#t-dots').replaceChildren(...o.words.map((w, i) => el('em', { textContent: w, className: i < (all > 1 ? all - left() : one.of - one.n) ? 'on' : '' }))); $('#t-dots').replaceChildren(...(o.do === 'find' || o.do === 'pick' || o.do === 'hold' ? [] : all === 1 ? Array.from({ length: one.of }, (_, i) => el('i', { className: i < one.of - one.n ? 'on' : '' })) : T.L.map((s) => el('i', { className: s.n ? '' : 'on' })))); }
  function start(b, done) {
    stop(); const o = b.turn; if (o.rattle) for (const n of o.on) stage.rattle[n] = 1.5; T = { b, o, done, top: innerHeight - 200, idle: 0, end: 0, auto: 0, held: false, L: (o.do === 'hold' || o.do === 'pick' ? [] : o.on ?? [null]).map((on) => ({ on, n: (o.on?.length > 1 ? o.n : o.words?.length ?? o.n) ?? 1, of: (o.on?.length > 1 ? o.n : o.words?.length ?? o.n) ?? 1 })) }; box.classList.toggle('calm', !!o.quiet); caption(null); box.hidden = false; document.body.classList.remove('calm'); document.body.classList.add('turning');
    $('#t-say').textContent = o.say; $('#t-top small').textContent = ((a) => (o.real ? (a ? `${o.real}；回答是想像的` : `照經文，${o.real}`) : a && !o.made ? '回答是想像的' : '想像的'))(o.opts || o.no || o.talk); const go = $('#t-go'); go.replaceChildren(); go.hidden = false; go.className = '';
    if (o.do === 'pick') { go.hidden = true; $('#t-opts').replaceChildren(...o.opts.map(([t, who, a]) => el('button', { textContent: t, onclick: () => choose(t, who, a) }))); }
    else { $('#t-opts').replaceChildren(); if (o.do === 'hold') { go.className = 'hold'; go.innerHTML = `${HAND}<span>${o.btn ?? '按住'}</span><i></i>`; } else if (o.do === 'find') go.hidden = true; else go.innerHTML = `${HAND}<span>${o.btn ?? (o.do === 'light' ? '點燈' : '點一下')}</span>`; }
    spots.replaceChildren(); T.L.forEach((s, i) => { if (!s.on) return; s.b = el('button', { className: 'spot', innerHTML: HAND, onclick: () => hit(s) }); s.b.setAttribute('aria-label', label(s.on, i)); spots.append(s.b); }); count(); audio.turn?.(); /* 選項也一個一個唸，唸到誰就亮誰 */ if (o.do === 'pick') chain([o.say, ...o.opts.map((x) => x[0])], (i) => $$('#t-opts button').forEach((b, j) => b.classList.toggle('now', j === i - 1))); else say(o.say); (go.hidden ? $('#t-opts button') ?? spots.querySelector('button') : go)?.focus({ preventScroll: true });
  }
  function hit(s = T?.L.find((x) => x.n > 0), byHand = true) {
    if (!T || T.end || !s || s.n <= 0) return; const o = T.o; if (byHand) { T.idle = 0; T.hands = true; navigator.vibrate?.(12); }
    if (o.do === 'find') { if (!o.yes.includes(s.on)) { s.b.classList.add('no'); s.n = 0; const t = o.no?.[s.on]; if (t) chat(s.on, t); stage.react(s.on, { mood: 'smile', ...(o.nod ?? { R: 'wave' }) }, 1.8); audio.pick?.(); if (!T.L.some((x) => x.n > 0 && !o.yes.includes(x.on))) { /* 猜完了，只剩對的人：他自己舉手 */ T.idle = 8; for (const id of o.yes) stage.react(id, { mood: 'happy', R: 'wave' }, 6); } return; } if (!T.L.some((x) => x !== s && x.n > 0 && o.yes.includes(x.on))) for (const x of T.L) if (x !== s) { x.n = 0; x.b.classList.add('off'); } }
    s.n--; if (o.rattle) stage.rattle[s.on] = s.n ? 0.7 : 0; const c = s.on && where(s.on), at = c && scr(c); if (!o.quiet) pop(...(at ?? [innerWidth * (0.3 + Math.random() * 0.4), innerHeight * (0.3 + Math.random() * 0.2)]));
    if (o.do === 'light') { stage.lit.add(s.on); audio.lampOn?.(); } else audio[o.sfx ?? (o.words ? 'syll' : 'pick')]?.(T.L.length > 1 ? T.L.length - left() : s.of - s.n); if (o.spin) stage.mill += Math.PI / 3; if (o.hours) sky(o.hours[s.of - s.n - 1]); if (o.glow) stage.glow.push([...s.on, o.glow === 1 ? undefined : o.glow]); if (o.put) stage.hand(o.put, 'at', s.on, null);
    if (o.item && typeof s.on === 'string' && s.n === 0) { const src = o.from && where(o.from, q); stage.hand(o.item, o.hand ?? 'two', s.on, src ? src.clone() : null, o.keep ? T.b.t1 + o.keep : undefined); } if (o.move?.[s.on] && s.n === 0) stage.move(o.move[s.on], o.hand ?? 'two', s.on);
    if (typeof s.on === 'string' && stage.fig[s.on] && s.n === 0) stage.react(s.on, { mood: 'happy', ...(o.item || o.move ? (o.hand === 'R' ? { R: 'hold' } : { L: 'hold', R: 'hold' }) : {}), ...(o.talk?.[s.on] ? { face: 1 } : {}), ...o.react }, o.item || o.move ? 12 : 2.4); if (o.talk?.[s.on] && s.n === 0) chat(s.on, o.talk[s.on]);
    if (o.all) for (const [id, r] of Object.entries(o.all)) stage.react(id, r, 0.75);
    if (s.n === 0 && s.b) s.b.classList.add('did'); count(); const own = o.do === 'find' && o.hear?.[s.on]; /* 用聽的來找：點對了，他自己再說一次 */ if (own) { for (const x of T.L) x.b?.classList.toggle('now', x === s); chat(s.on, own); } if (!left() && !o.step) { if (!o.quiet) audio.good?.(); T.end = o.wait ?? (o.talk || own ? 2.6 : o.quiet ? 1.8 : 1.4); fine(); if (o.yay && !o.talk && !own) say(o.yay); }
  }
  /* 做完了。yay 寫成空的，就什麼都不說，直接收起來 */ const fine = () => { const t = T.o.yay ?? '做得好！'; $('#t-say').textContent = t; box.classList.add('yay'); if (!t) box.hidden = true; };
  function choose(t, who, a) { if (!T || T.end) return; T.hands = true; T.picked = t; audio.pick?.(); box.classList.add('yay'); $('#t-opts').replaceChildren(); $('#t-say').textContent = `「${t}」`; const me = T; T.end = 9; chain([t], (i) => { if (i >= 0 || T !== me) return; if (a) { stage.react(who, { mood: 'happy', R: 'open' }, 3.2); chat(who, a); } T.end = a ? 3 : 1; }); }
  function stop() { if (!T) return; if (T.o.rattle) for (const n of T.o.on) stage.rattle[n] = 0; if (T.o.tip) stage.tip[T.o.tip] = 0; T = null; box.hidden = true; box.classList.remove('yay', 'hint'); spots.replaceChildren(); document.body.classList.remove('turning'); }
  const finish = () => { const { done, hands, picked } = T; stop(); done(!!hands, picked); };
  // 每一格。回傳故事要不要跟著走（按住的時候才走）
  function update(dt, k = 0) {
    if (!T) return false; const o = T.o; if (o.tip) stage.tip[o.tip] = lerp(stage.tip[o.tip] ?? -0.34, -0.34 * T.L[0].n / T.L[0].of, 1 - Math.exp(-dt * 5)); if (T.end) { T.end -= dt; if (T.end <= 0 && (!busy?.() || T.end < -5)) finish(); /* 話還沒說完，等一下 */ return false; }
    T.idle += dt; box.classList.toggle('hint', T.idle > 7); const auto = !slow() && T.idle > (o.auto ?? 16);
    if (o.do === 'hold') { const go = T.held || auto; $('#t-go i').style.transform = `scaleX(${clamp(k)})`; if (T.held) { T.idle = 0; T.hands = true; } if (k >= 0.999) { if (!o.quiet) audio.good?.(); T.end = o.quiet ? 1.6 : 0.9; fine(); if (o.yay) say(o.yay); } return go; }
    if (auto && left()) { T.auto -= dt; if (T.auto <= 0) { T.auto = 0.8; if (o.do === 'pick') choose(...o.opts[0]); else hit(o.do === 'find' ? T.L.find((s) => s.n > 0 && o.yes.includes(s.on)) : undefined, false); } }
    if (o.step && T) { const s = T.L[0]; if (!left() && k >= 0.998) { if (!o.quiet) audio.good?.(); T.end = o.quiet ? 1 : 0.8; fine(); if (o.yay) say(o.yay); return false; } if (k < (s.of - s.n) / s.of) return true; if (!left()) return true; }
    /* 輪流說：說到誰，誰頭上就冒出那句話；對的人開口的時候，聽的人會嚇一跳 */ if (o.hear && T && !T.end && (T.hush = (T.hush ?? 0.9) - dt) <= 0 && !busy?.()) { const L = Object.keys(o.hear).filter((id) => T.L.some((s) => s.on === id && s.n > 0)); if (L.length) { const id = L[(T.ear = (T.ear ?? -1) + 1) % L.length]; chat(id, o.hear[id]); stage.react(id, { R: 'preach', mood: 'happy' }, 1.7); for (const s of T.L) s.b?.classList.toggle('now', s.on === id); if (o.yes.includes(id) && o.ears) stage.react(o.ears, { L: 'gasp', mood: 'wow' }, 1.7); T.hush = (T.ear + 1) % L.length ? 1.9 : 3.4; } }
    if (!T) return false; /* 記號不可以被下面的卡片蓋住 */ if ((T.look = (T.look ?? 0) - dt) <= 0) { T.look = 0.25; const r = box.getBoundingClientRect(); if (r.height) T.top = Math.max(130, r.top - 34); } /* 排成一排的（七盞燈）：記號縮小，在下面排整齊，不擋火苗，也不會疊在一起 */ const row = T.L.length > 4 && o.do === 'light'; if (row) { const M = T.L.map((s) => ({ s, at: s.b && mark(s) })).filter((m) => { if (m.s.b) m.s.b.hidden = !m.at; return m.at; }).sort((a, b) => a.at[0] - b.at[0]), n = M.length, w = 48, mid = clamp(M.reduce((a, m) => a + m.at[0], 0) / (n || 1), n * w * 0.5 + 4, innerWidth - n * w * 0.5 - 4), wide = n > 1 && (M[n - 1].at[0] - M[0].at[0]) / (n - 1) >= w; M.forEach((m, i) => { m.s.b.classList.add('small'); m.s.b.style.transform = `translate(${(wide ? m.at[0] : innerWidth < n * w + 8 ? (innerWidth * (i + 0.5)) / n : mid + (i - (n - 1) / 2) * w).toFixed(1)}px, ${clamp(m.at[1] + 40, 96, T.top).toFixed(1)}px)`; }); return false; }
    const box2 = []; for (const s of T.L) { if (!s.b) continue; const at = mark(s); s.b.hidden = !at; if (!at) continue; let [x, y] = at; x = clamp(x, 34, innerWidth - 34); y = clamp(y, 96, T.top); for (const [a, b] of box2) if (Math.hypot(a - x, b - y) < 56) { const d = Math.sqrt(56 * 56 - (b - y) ** 2); x = a + (x >= a ? d : -d) * (Math.abs(a + (x >= a ? d : -d) - innerWidth / 2) > innerWidth / 2 - 34 ? -1 : 1); } box2.push([x, y]); s.b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }
    return false;
  }
  const go = $('#t-go'); go.onclick = () => { if (T && T.o.do !== 'hold') hit(); }; const hold = (v) => (e) => { if (T?.o.do !== 'hold') return; if (e.type.startsWith('key') && e.code !== 'Space' && e.code !== 'Enter') return; if (e.cancelable && e.type !== 'pointerup') e.preventDefault(); T.held = v; go.classList.toggle('down', v); }; go.addEventListener('pointerdown', hold(true)); go.addEventListener('keydown', hold(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'keyup', 'blur']) go.addEventListener(n, hold(false)); go.addEventListener('contextmenu', (e) => e.preventDefault());
  $('#t-skip').onclick = () => T && !T.end && finish();
  // 直接點畫面也算：離哪個記號最近就算哪個；拍手這種沒有指定地方的，點哪裡都可以
  const tap = (x, y) => { if (!T || T.end) return !!T; const o = T.o; if (o.do === 'hold' || o.do === 'pick') return true; if (!T.L[0].on) { hit(); return true; } let b = null, m = 74; for (const s of T.L) { if (s.n <= 0) continue; const c = where(s.on), d = Math.min(...[mark(s), c && scr(where(s.on))].map((at) => (at ? Math.hypot(at[0] - x, at[1] - y) : 1e9))); if (d < m) { m = d; b = s; } } if (b) hit(b); return true; };
  // 要點的地方，連頭頂一起算：畫面要裝得下這些
  const points = () => (T ? T.L.flatMap((s) => { const c = s.on && where(s.on, V()); if (!c) return []; const f = typeof s.on === 'string' && stage.fig[s.on]; return f?.on ? [c, f.eye(V()).setY(f.eye(V()).y + 0.24 * f.s)] : [c]; }) : []);
  return { start, stop, update, tap, hit, points, get on() { return !!T; }, get now() { return T; }, set held(v) { if (T) T.held = v; } };
}
