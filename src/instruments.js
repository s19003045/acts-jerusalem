// 樂器：第一世紀猶太地有的五樣，加上人聲。全部現場合成，沒有錄音檔。根據寫在 docs/story.md 的「聲音」
//   kinnor 基諾珥琴：十條羊腸弦，用撥片彈（約瑟夫《猶太古史》7.306）
//   finger 同一把基諾珥琴，不用撥片，用手彈（撒上 16:23 大衛「用手而彈」），聲音軟，晚上用
//   nevel  大琴：十二條比較粗的弦，用手指撥（同上）
//   halil  笛：蘆葦做的簧管，兩支一起吹，一支吹曲子、一支守著一個長音；結尾只留一支（米示拿 Arakhin 2:3）
//   tof    手鼓：用手拍，不用鼓棒；cymbal 小銅鈸：一次一下（Arakhin 2:5）；clap 拍手
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (n) => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 12 * (+m[3] + 1) + STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
// 調弦：從 D 開始，一個五度接一個五度調出來，不是鋼琴的十二平均律
const FIFTHS = [0, -5, 2, -3, 4, -1, -6, 1, -4, 3, -2, 5];
export const hz = (m) => { const k = (((m - 62) % 12) + 12) % 12, r = 1.5 ** FIFTHS[k]; return 293.33 * r / 2 ** Math.floor(Math.log2(r) + 1e-9) * 2 ** Math.floor((m - 62) / 12); };
const set = (s) => s.split(' ').map(midi);
// 有幾條弦、幾個指孔，就只有幾個音。曲子用到別的音，npm run check 會擋下來
const TEN = set('C4 D4 E4 F4 G4 A4 B4 C5 D5 E5');
export const RANGE = { kinnor: TEN, finger: TEN, nevel: set('G2 A2 C3 D3 E3 F3 G3 A3 B3 C4 D4 E4'), halil: set('D4 E4 F4 G4 A4 B4 C5 D5') };
const VOWEL = { m: [330, 780, 2100], u: [370, 820, 2250], o: [480, 880, 2400], a: [700, 1120, 2500], e: [480, 1650, 2450] };
// 唱的人：o 高低八度，k 嗓子大小（大人 1，婦人 1.16，小孩 1.3），d 音準差幾音分，w 晚幾秒開口
export const LEAD = [{ o: -12, k: 1, g: 1, d: 0, w: 0 }], ALL = [{ o: -12, k: 1, g: 0.85, d: -5, w: 0.01 }, { o: -12, k: 0.95, g: 0.75, d: 6, w: 0.045 }, { o: -12, k: 1.04, g: 0.6, d: 1, w: 0.07 }, { o: 0, k: 1.16, g: 0.55, d: -4, w: 0.03 }, { o: 0, k: 1.2, g: 0.45, d: 7, w: 0.06 }, { o: 0, k: 1.32, g: 0.28, d: -9, w: 0.09 }];

// 撥弦：一小段雜訊在弦上來回跑，每跑一圈就暗一點、小一點
function string(sr, f, dur, { t60, dark, pick, soft }) {
  const N = sr / f, S = Math.round(dur * sr), y = new Float32Array(S), M = Math.ceil(N) + 2, ex = new Float32Array(M), g = 10 ** (-3 / (f * t60)); let lp = 0; for (let i = 0; i < M - 2; i++) { lp += (Math.random() * 2 - 1 - lp) * soft; ex[i] = lp; } const pk = Math.max(1, Math.round(N * pick)), e2 = ex.map((v, i) => v - (i >= pk ? ex[i - pk] : 0)); let mean = 0; for (const v of e2) mean += v / M; const D = N - dark, d0 = Math.floor(D), fr = D - d0, at = (i) => (i < 0 ? 0 : y[i]);
  for (let i = 0; i < S; i++) { const a = at(i - d0) * (1 - fr) + at(i - d0 - 1) * fr, b = at(i - d0 - 1) * (1 - fr) + at(i - d0 - 2) * fr; y[i] = (i < M ? e2[i] - mean : 0) + g * (a * (1 - dark) + b * dark); } let top = 0; for (const v of y) top = Math.max(top, Math.abs(v)); const end = Math.min(S, sr * 0.08); for (let i = 0; i < S; i++) y[i] = (y[i] / top) * Math.min(1, (S - i) / end, i / (sr * 0.0015)); return y;
}
const level = (y) => { let top = 0; for (const v of y) top = Math.max(top, Math.abs(v)); return y.map((v) => v / top); };
// 羊皮鼓面：幾個不成整數倍的音疊起來，很快就沒了
const skin = (sr, dur, modes, slap, lpk) => { const y = new Float32Array(Math.round(sr * dur)); let lp = 0; for (let i = 0; i < y.length; i++) { const t = i / sr; let v = 0; for (const [f, a, d] of modes) v += a * Math.sin(2 * Math.PI * (f * t + f * 0.0016 * (1 - Math.exp(-t * 40)))) * Math.exp(-t / d); lp += (Math.random() * 2 - 1 - lp) * lpk; y[i] = (v + slap * lp * Math.exp(-t / 0.012)) * Math.min(1, i / 24, (y.length - i) / 200); } return level(y); };
const MAKE = {
  dum: (sr) => skin(sr, 0.7, [[88, 1, 0.17], [140, 0.42, 0.1], [189, 0.26, 0.07], [234, 0.14, 0.05]], 0.9, 0.12),
  tek: (sr) => skin(sr, 0.25, [[322, 0.6, 0.035], [496, 0.5, 0.028], [702, 0.4, 0.022], [955, 0.25, 0.016]], 1.5, 0.55),
  clap: (sr) => { const y = new Float32Array(Math.round(sr * 0.2)); let a = 0, b = 0; for (let i = 0; i < y.length; i++) { const t = i / sr; let e = 0; for (const q of [0, 0.009, 0.021]) if (t >= q) e += Math.exp(-(t - q) / (q > 0.02 ? 0.035 : 0.004)); const x = Math.random() * 2 - 1; a += (x - a) * 0.36; b += (a - b) * 0.12; y[i] = (a - b) * e; } return level(y); },
  cymbal: (sr) => { const y = new Float32Array(Math.round(sr * 2.2)), P = [[1180, 0.5, 0.9], [1730, 0.8, 0.75], [2410, 0.7, 0.62], [2980, 0.9, 0.5], [3650, 0.6, 0.42], [4470, 0.6, 0.32], [5390, 0.45, 0.24], [6710, 0.35, 0.16]]; for (const [f, a, d] of P) for (const q of [0, 3.1]) for (let i = 0; i < y.length; i++) { const t = i / sr; y[i] += a * Math.sin(2 * Math.PI * (f + q) * t) * Math.exp(-t / d); } for (let i = 0; i < y.length; i++) y[i] *= Math.min(1, i / 30, (y.length - i) / 800); return level(y); },
};
const KIND = { kinnor: { dur: 2.1, t60: (f) => 0.7 + 1.5 * Math.min(1, 300 / f), dark: 0.36, pick: 0.12, soft: 0.5 }, finger: { dur: 2.4, t60: (f) => 0.9 + 1.7 * Math.min(1, 300 / f), dark: 0.4, pick: 0.24, soft: 0.3 }, nevel: { dur: 2.8, t60: (f) => 1.1 + 1.9 * Math.min(1, 150 / f), dark: 0.42, pick: 0.3, soft: 0.24 } };

export function makeBand(c, out, noise) {
  const bank = new Map(), live = [], SR = 24000, rnd = (a, b) => a + Math.random() * (b - a), keep = (y) => { const b = c.createBuffer(1, y.length, SR); b.copyToChannel(y, 0); return b; };
  const wave = (kind, m) => { const id = `${kind}${m ?? ''}`; if (!bank.has(id)) { const K = KIND[kind], f = m && hz(m); bank.set(id, keep(K ? string(SR, f, K.dur, { ...K, t60: K.t60(f) }) : MAKE[kind](SR))); } return bank.get(id); };
  const eq = (to, L) => { let n = to; for (const [type, f, q, gain] of [...L].reverse()) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (gain != null) b.gain.value = gain; b.connect(n); n = b; } return n; }, gain = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
  const line = (vol, pan, ...L) => { const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = pan; p.connect(out); return gain(vol, eq(p, L)); };
  // 琴的共鳴箱：基諾珥是小木箱，大琴的肚子大
  const L = { finger: line(0.36, -0.22, ['peaking', 340, 1.4, 4], ['lowpass', 3400, 0.4]), kinnor: line(0.31, -0.22, ['highpass', 160, 0.5], ['peaking', 340, 1.4, 4], ['peaking', 900, 1.2, 2], ['lowpass', 4600, 0.4]), nevel: line(0.31, -0.05, ['peaking', 190, 1.1, 4], ['peaking', 520, 1.2, 2], ['lowpass', 2600, 0.4]), halil: line(0.05, 0.26, ['highpass', 180, 0.5], ['peaking', 950, 0.9, 4], ['lowpass', 2300, 0.5]), tof: line(0.3, 0.08, ['lowpass', 3600, 0.4]), clap: line(0.07, 0.3, ['lowpass', 3000, 0.4]), cymbal: line(0.036, 0.4, ['lowpass', 6500, 0.4]), voice: line(0.24, 0) };
  // 人的氣不會一直一樣大：笛聲跟著慢慢起伏，亮一點、暗一點
  for (const [rate, depth] of [[0.31, 0.004], [2.3, 0.0022], [3.7, 0.0016]]) { const o = c.createOscillator(); o.frequency.value = rate; o.connect(gain(depth, L.halil.gain)); o.start(); }
  const shot = (kind, m, t, v, to) => { const s = c.createBufferSource(); s.buffer = wave(kind, m); s.connect(gain(v, to)); s.start(Math.max(t, c.currentTime)); };
  const hit = (kind, t, v) => shot(kind, null, t, v * rnd(0.88, 1.08), L[kind === 'dum' || kind === 'tek' ? 'tof' : kind]), pluck = (kind, m, t, v, to = L[kind]) => RANGE[kind].includes(m) && shot(kind, m, t, v, to);
  // 蘆葦簧管：管子是直的，所以單數的泛音強，聲音帶一點鼻音
  const REED = c.createPeriodicWave(new Float32Array(14), Float32Array.from([0, 1, 0.1, 0.52, 0.09, 0.3, 0.07, 0.17, 0.05, 0.1, 0.03, 0.06, 0.02, 0.03])), THROAT = c.createPeriodicWave(new Float32Array(40), Float32Array.from({ length: 40 }, (_, i) => (i ? i ** -1.25 : 0)));
  // 一口氣吹（或唱）完一句：手指換音，氣不斷；同一個音連著來，中間輕輕斷一下
  function breath(o, e, notes, t, b, v, { shift = 0, scoop = 0.985, glide = 0.03, gap = 0.05, turn = 0 }) {
    let x = t, last = null; const f = o.frequency, g = e.gain; g.setValueAtTime(0.0001, Math.max(0, t - 0.01));
    notes.forEach(([m, d], i) => {
      const n = d * b, end = x + n; if (m == null) { last = null; x = end; return; } const q = hz(m + shift), w = v * (i && last != null ? rnd(0.86, 1) : 1);
      if (last == null) { f.setValueAtTime(q * scoop, x); f.linearRampToValueAtTime(q, x + 0.07); g.setValueAtTime(0.0001, x); g.linearRampToValueAtTime(w, x + 0.06); } else if (last === m) { g.linearRampToValueAtTime(w * 0.3, x); g.linearRampToValueAtTime(w, x + 0.05); f.setValueAtTime(q, x); } else { f.setValueAtTime(hz(last + shift), x); f.linearRampToValueAtTime(q, x + glide); g.linearRampToValueAtTime(w, x + 0.04); }
      // 長一點的音，偶爾先碰一下上面那個音，每次都不太一樣
      if (turn && d * b > 0.42 && Math.random() < turn) { const up = RANGE.halil.find((k) => k > m); if (up) { const u = hz(up + shift), z = x + 0.1; f.setValueAtTime(q, z); f.linearRampToValueAtTime(u, z + 0.015); f.setValueAtTime(u, z + 0.075); f.linearRampToValueAtTime(q, z + 0.095); } }
      const nx = notes[i + 1], stop = !nx || nx[0] == null; g.setValueAtTime(w, Math.max(x + 0.08, end - (stop ? gap + 0.09 : 0.05))); if (stop) g.linearRampToValueAtTime(0.0001, end - gap + 0.03); last = m; x = end;
    }); return x;
  }
  // 還在響的長音記下來，換曲子的時候才停得住
  const run = (o, t, end) => { o.start(t); o.stop(end); while (live.length && live[0][1] < c.currentTime) live.shift(); live.push([o, end]); return o; };
  const shake = (o, t, end, f, rate, depth, late) => { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(f * depth, Math.min(end, t + late)); l.connect(g); g.connect(o.frequency); return run(l, t, end); };
  // 笛：drone 是另一支管子守著的長音；single 只吹一支
  function blow(notes, t, b, v, { drone = null, single = false, turn = 0.3 } = {}) {
    const T = Math.max(t, c.currentTime + 0.01), len = notes.reduce((s, n) => s + n[1], 0) * b, on = notes.filter((n) => n[0] != null); if (!on.length) return; const mid = hz(on[0][0]);
    const pipe = (list, cents, w, k) => { const o = c.createOscillator(), e = gain(0, L.halil); o.setPeriodicWave(REED); o.detune.value = cents; o.connect(e); const end = breath(o, e, list, T, b, w, { turn: k }); shake(o, T, end + 0.1, mid, 4.6, 0.005, 0.7); run(o, T, end + 0.1); return e; };
    const e = pipe(notes, 0, v, turn), n = c.createBufferSource(), nb = c.createBiquadFilter(), ng = gain(0.5, e); n.buffer = noise; n.loop = true; nb.type = 'bandpass'; nb.frequency.value = 1500; nb.Q.value = 0.8; n.connect(nb); nb.connect(ng); run(n, T, T + len + 0.1);
    if (!single) { if (drone) pipe([[drone, len / b]], 5, v * 0.42, 0); else pipe(notes.map(([m, d]) => [m, d]), 7, v * 0.6, 0); }
  }
  // 人聲：喉嚨的聲音通過三個共鳴，換母音就像在唱詞。回傳正在響的東西，要停的時候一起停
  function sing(notes, t, b, v, who, { to = L.voice, vowels = 'oaeo' } = {}) {
    const list = [], T = Math.max(t, c.currentTime + 0.01), on = notes.filter((n) => n[0] != null); if (!on.length) return list;
    for (const p of who) { const o = c.createOscillator(), at = T + p.w + rnd(0, 0.02), sum = gain(p.g * v, to), e = c.createGain(); e.gain.value = 0; o.setPeriodicWave(THROAT); o.detune.value = p.d; o.connect(e); const F = [[1, 2.6], [0.5, 5], [0.16, 9]].map(([a, q], i) => { const n = c.createBiquadFilter(); n.type = 'bandpass'; n.Q.value = q; n.frequency.value = VOWEL[vowels[0]][i] * p.k; e.connect(n); n.connect(gain(a, sum)); return n; }); e.connect(gain(0.05, sum));
      const end = breath(o, e, notes, at, b, 1, { shift: p.o, scoop: 0.965, glide: 0.07, gap: 0.08 }); let x = at, k = 0; for (const [m, d] of notes) { if (m != null) { const V = VOWEL[vowels[k++ % vowels.length]]; F.forEach((n, i) => n.frequency.setTargetAtTime(V[i] * p.k, x, 0.045)); } x += d * b; } list.push(o, shake(o, at, end + 0.1, hz(on[0][0] + p.o), 5.1 + p.d * 0.03, 0.007, 0.9)); run(o, at, end + 0.15); }
    return list;
  }
  // 先把弦一條一條算好，免得第一次彈的時候卡一下
  const warm = () => { const Q = [...RANGE.kinnor.map((m) => ['kinnor', m]), ...RANGE.nevel.map((m) => ['nevel', m]), ...TEN.map((m) => ['finger', m]), ['dum'], ['tek'], ['clap'], ['cymbal']], go = () => { const q = Q.shift(); if (!q) return; wave(...q); setTimeout(go, 45); }; setTimeout(go, 900); };
  const hush = (T) => { for (const [o, end] of live.splice(0)) if (end > T) o.stop(T); };
  return { pluck, blow, hit, sing, warm, hush };
}
