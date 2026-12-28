// 曲子。第一世紀的猶太地沒有留下樂譜，旋律都是自己寫的，照當時留得下來的線索寫：
//   一條旋律，沒有和弦：別的樂器跟著同一條旋律走，或守著低音，只用八度、五度
//   一句分兩半，前半停在半路，後半回家（詩篇的平行句）；領唱唱一句，大家應一句（米示拿 Sotah 5:4 讀詩的方法）
//   拍子跟著話走，所以有五拍、七拍；哀歌是三拍接兩拍，後半短一截（希伯來哀歌的格律）
// 要換曲子改這裡，改完跑 npm run check。樂器的聲音在 instruments.js
import { makeBand, midi, hz, LEAD, ALL, RANGE } from './instruments.js';
export { hz };
// 旋律：音名:拍數，r 是休止，| 分小節
const mel = (s) => s.trim().split('|').map((b) => b.trim().split(/\s+/).map((x) => { const [n, d] = x.split(':'); return [n === 'r' ? null : midi(n), +d]; }));

// 街上一：清早走路（四拍）
const A1 = mel('A4:1 A4:.5 G4:.5 F4:.5 G4:.5 A4:1|G4:.5 F4:.5 E4:1 D4:2|A4:1 A4:.5 B4:.5 C5:.5 B4:.5 A4:1|G4:.5 F4:.5 G4:1 A4:2|D5:1 C5:.5 B4:.5 C5:1 A4:1|B4:.5 A4:.5 G4:1 A4:2|A4:1 A4:.5 G4:.5 F4:.5 E4:.5 F4:.5 G4:.5|E4:.5 F4:.5 E4:1 D4:2');
const A2 = mel('D4:.5 E4:.5 F4:1 F4:.5 G4:.5 E4:1|F4:.5 G4:.5 A4:1 A4:2|D4:.5 E4:.5 F4:1 G4:.5 A4:.5 B4:1|A4:.5 G4:.5 A4:1 A4:2|C5:1 C5:.5 B4:.5 A4:.5 B4:.5 G4:1|A4:.5 G4:.5 F4:1 G4:2|A4:1 G4:.5 F4:.5 E4:.5 F4:.5 D4:.5 E4:.5|F4:.5 E4:.5 E4:1 D4:2');
// 街上二：去汲水（五拍，長短長）
const B1 = mel('D4:2 F4:1 G4:2|A4:2 G4:1 A4:2|C5:2 B4:1 A4:1 G4:1|A4:5|D5:2 C5:1 A4:2|B4:1 A4:1 G4:1 F4:2|E4:2 F4:1 G4:1 E4:1|D4:5');
const B2 = mel('A4:2 A4:1 D5:2|C5:1 D5:1 C5:1 A4:2|G4:2 A4:1 B4:2|A4:5|G4:2 F4:1 E4:2|F4:1 G4:1 F4:1 D4:2|E4:2 G4:1 F4:1 E4:1|D4:5');
// 過節：七拍的舞（2+2+3）
const C1 = mel('D4:2 G4:2 G4:1 A4:1 B4:1|C5:2 B4:2 A4:3|B4:1 C5:1 D5:2 C5:1 B4:1 A4:1|G4:4 A4:3|D4:2 G4:2 G4:1 A4:1 B4:1|C5:2 D5:2 B4:3|C5:1 B4:1 A4:2 B4:1 A4:1 F4:1|G4:7');
const C2 = mel('D5:2 D5:2 C5:1 B4:1 C5:1|D5:4 B4:3|C5:2 C5:2 B4:1 A4:1 B4:1|C5:4 A4:3|B4:1 C5:1 D5:2 C5:1 B4:1 A4:1|B4:2 A4:2 G4:3|A4:1 B4:1 A4:2 G4:2 F4:1|G4:7');
// 晚上一：屋頂。沒有鼓，一句長一句短，跟說話一樣
const D1 = mel('A4:1.5 G4:.5 F4:1 G4:1|A4:3 r:1|F4:1 G4:.5 F4:.5 E4:1 D4:1|E4:3 r:1|A4:1 A4:.5 B4:.5 C5:1 B4:.5 A4:.5|G4:1 A4:3 r:1|G4:.5 F4:.5 E4:1 F4:.5 E4:.5 D4:1|D4:3 r:1');
const D2 = mel('D5:1.5 C5:.5 A4:1 C5:1|B4:1 A4:2 r:1|C5:1 B4:.5 A4:.5 G4:1 F4:1|G4:3 r:1|F4:.5 G4:.5 A4:1 G4:.5 F4:.5 E4:1|F4:1 E4:2 r:1|G4:.5 F4:.5 E4:1 D4:.5 E4:.5 F4:.5 E4:.5|D4:4 r:1');
// 晚上二：星星。大琴自己彈
const E1 = mel('D3:1 A3:1 G3:.5 A3:.5 B3:1|A3:3 r:1|C4:1 B3:.5 A3:.5 G3:1 F3:1|G3:2 E3:1 r:1|F3:1 G3:.5 A3:.5 G3:1 E3:1|F3:1 E3:.5 D3:.5 E3:2|G3:.5 F3:.5 E3:1 F3:.5 E3:.5 C3:1|D3:3 r:1');
const E2 = mel('A3:1 D4:1 C4:.5 D4:.5 E4:1|D4:3 r:1|C4:.5 D4:.5 C4:.5 B3:.5 A3:1 G3:1|A3:3 r:1|F3:1 A3:1 G3:.5 A3:.5 B3:1|A3:1 G3:1 F3:.5 E3:.5 r:1|G3:.5 F3:.5 E3:1 F3:.5 E3:.5 C3:1|D3:3 r:1');
// 安息日：沒有樂器，領唱一句、大家應一句，沒有歌詞
const F1 = mel('F4:.5 G4:.5 A4:1 A4:.5 A4:.5 A4:1 C5:.5 B4:.5 A4:1 G4:.5 A4:2 r:1|A4:1 A4:.5 A4:.5 G4:1 F4:.5 G4:.5 A4:1 G4:.5 F4:.5 E4:1 D4:2.5 r:1.5|D4:.5 F4:.5 G4:1 G4:.5 A4:.5 C5:1 B4:.5 C5:.5 A4:1 G4:.5 A4:2 r:1|A4:.5 B4:.5 A4:1 G4:.5 F4:.5 G4:1 A4:.5 G4:.5 F4:.5 E4:.5 F4:.5 E4:.5 D4:2.5 r:1.5|A4:1 C5:.5 D5:.5 D5:1 C5:.5 B4:.5 C5:1 A4:.5 G4:.5 A4:2 r:1|A4:1 A4:.5 A4:.5 G4:1 F4:.5 G4:.5 A4:1 G4:.5 F4:.5 E4:1 D4:2.5 r:1.5');
// 哀歌：兩支笛，前半三拍、後半兩拍
const G1 = mel('B4:1 C5:1 B4:.5 A4:.5 G4:1 A4:1 r:1|A4:1 B4:.5 A4:.5 G4:1 F4:1 E4:1 r:1|D5:1 C5:.5 B4:.5 C5:1 B4:.5 A4:.5 B4:1 r:1|A4:1 G4:1 A4:.5 G4:.5 F4:.5 G4:.5 E4:1 r:1');
const G2 = mel('E4:1 G4:1 A4:.5 G4:.5 B4:1 A4:1 r:1|C5:1 B4:.5 A4:.5 B4:1 G4:1 A4:1 r:1|D5:1 D5:.5 C5:.5 B4:1 C5:.5 B4:.5 A4:1 r:1|G4:1 F4:.5 G4:.5 A4:1 F4:.5 G4:.5 E4:1 r:1');

// 一首曲子：u 一拍幾秒，n 一小節幾拍（沒寫就是每句長短不一樣），beat 手鼓怎麼拍，low 大琴守的低音，hold 第二支笛守的長音
// v 整首大聲一點
// 每一段：m 旋律，by 誰主奏，low／tof／clap／cymbal 有沒有加進來，echo 基諾珥琴跟著主奏點幾個音
const four = [[0, 'dum', 1], [1.5, 'tek', 0.5], [2, 'dum', 0.7], [3, 'tek', 0.55], [3.5, 'tek', 0.3, 1]], five = [[0, 'dum', 1], [2, 'tek', 0.55], [3, 'dum', 0.65], [4, 'tek', 0.35, 1]], seven = [[0, 'dum', 1], [2, 'tek', 0.6], [4, 'dum', 0.75], [5, 'tek', 0.35], [6, 'tek', 0.5]];
export const SONGS = {
  street: [
    { name: '清早走路', u: 0.66, n: 4, beat: four, low: 'D3 A3', hold: 'D4', at: [0, 2], parts: [{ rest: 2, tof: 0.7 }, { m: A1, by: 'kinnor', tof: 0.8 }, { m: A1, by: 'halil', tof: 1, echo: 1 }, { m: A2, by: 'kinnor', tof: 0.8 }, { m: A2, by: 'halil', tof: 1, echo: 1 }, { m: A1, by: 'kinnor', tof: 0.9 }, { m: A1.slice(-2), by: 'single' }] },
    { name: '去汲水', u: 0.31, n: 5, beat: five, low: 'D3 A3', hold: 'D4', at: [0, 3], parts: [{ rest: 2, tof: 0.7 }, { m: B1, by: 'halil', tof: 0.9, echo: 1 }, { m: B1, by: 'kinnor', tof: 0.7 }, { m: B2, by: 'halil', tof: 1, echo: 1 }, { m: B2, by: 'kinnor', tof: 0.8 }, { m: B1, by: 'halil', tof: 1, echo: 1 }, { m: B1.slice(-4), by: 'single' }] }],
  feast: [
    { name: '上來過節', u: 0.265, n: 7, beat: seven, low: 'G3 D4', hold: 'G4', at: [0, 4], parts: [{ rest: 2, tof: 0.9, clap: 0.6 }, { m: C1, by: 'halil', tof: 1, echo: 1, cymbal: 1 }, { m: C1, by: 'kinnor', tof: 0.8, clap: 0.7 }, { m: C2, by: 'halil', tof: 1, echo: 1, clap: 1, cymbal: 1 }, { m: C1, by: 'kinnor', tof: 0.8, clap: 0.6 }, { m: C2, by: 'halil', tof: 1, echo: 1, clap: 1, cymbal: 1 }, { m: C1.slice(-4), by: 'single' }] }],
  lamp: [
    { name: '屋頂', u: 0.9, v: 1.25, low: 'D3 A3', at: [0, 2], parts: [{ m: D1, by: 'finger' }, { m: D2, by: 'single' }, { m: D1, by: 'finger' }] },
    { name: '星星', u: 0.86, v: 1.15, low: 'D3 A3', at: [], parts: [{ m: E1, by: 'nevel' }, { m: E2, by: 'nevel' }, { m: E1, by: 'nevel' }] }],
  rest: [{ name: '安息日的詩', u: 0.66, quiet: [14, 26], parts: [{ m: F1, by: 'voices' }, { m: F1.slice(2), by: 'voices' }] }],
  mourn: [{ name: '哀歌', u: 1.06, quiet: [12, 22], hold: 'E4', parts: [{ m: G1, by: 'halil' }, { m: G2, by: 'halil', two: 1 }, { m: G1.slice(-2), by: 'single' }] }],
};
// 大家一起唱的歌（屋頂上的歌、七盞燈）：領唱唱前半句，大家應後半句
export const HYMN = { u: 0.58, call: mel('D4:1 F4:1 G4:1|A4:2 A4:1|C5:1 B4:1 A4:1|G4:3').flat(), answer: mel('A4:1 G4:1 F4:1|E4:2 F4:1|E4:1 D4:1 C4:1|D4:3').flat() };
export const HALF = HYMN.call.reduce((s, n) => s + n[1], 0) * HYMN.u;

export function makeMusic(c, out, noise) {
  const rnd = (a, b) => a + Math.random() * (b - a), bus = c.createGain(); bus.connect(out); const band = makeBand(c, bus, noise), low = (S) => S.low.split(' ').map(midi);
  let mood = 'street', S = null, turn = {}, pi = 0, bi = 0, at = 0, rest = 0;
  const count = (P) => P.m?.length ?? P.rest, long = (S, P, i) => (P.m ? P.m[i].reduce((s, n) => s + n[1], 0) : S.n) * S.u;
  function bar(S, P, i, t) {
    const u = S.u, V = S.v ?? 1, tail = i === count(P) - 1;
    if (S.low && P.by !== 'single' && P.by !== 'nevel') { const [a, b] = low(S); S.at.forEach((q, j) => band.pluck('nevel', j ? b : a, t + q * u + rnd(0, 0.012), (j ? 0.4 : 0.6) * (S.n ? 1 : 0.8) * V)); }
    if (S.beat) for (const [q, kind, v, odd] of S.beat) { if (P.tof && (!odd || i % 2)) band.hit(kind, t + q * u + rnd(-0.004, 0.008), v * P.tof * 0.62); if (P.clap && kind === 'tek' && !odd) band.hit('clap', t + q * u + rnd(0, 0.012), 0.55 * P.clap); }
    if (P.cymbal && i % 4 === 0) band.hit('cymbal', t, 0.7);
    if (!P.m) return; const N = P.m[i];
    if (P.by === 'halil') band.blow(N, t, u, rnd(0.82, 0.95), { drone: P.two ? null : midi(S.hold) }); if (P.by === 'single') band.blow(N, t, u, S.beat ? 0.95 : 0.85, { single: true });
    if (P.by === 'voices') band.sing(N, t, u, i % 2 ? 0.42 : 0.6, i % 2 ? ALL : LEAD, { vowels: 'uoum' });
    if (RANGE[P.by] && P.by !== 'halil' || P.echo) { let x = 0; for (const [m, d] of N) { const T = t + x * u + rnd(0, 0.012);
      if (m != null && P.echo) { if (S.at.includes(x)) band.pluck('kinnor', m, T, 0.4); } else if (m != null) { band.pluck(P.by, m, T, V * (x ? rnd(0.62, 0.8) : rnd(0.8, 0.92))); /* 音拖長了，就用低八度或空弦補一下，讓琴聲不斷 */ if (d * u > 1) { band.pluck(P.by, m - 12, T + 0.02, 0.32 * V); if (!tail) band.pluck(P.by, m, T + u * (S.n === 5 ? 3 : 2), 0.3 * V); } } x += d; } }
  }
  const next = () => { const L = SONGS[mood], k = (turn[mood] = (turn[mood] ?? -1) + 1) % L.length; return L[k]; };
  return {
    band, get mood() { return mood; },
    set(m) { if (m === mood) return; mood = m; S = null; const t = c.currentTime; rest = t + 2.2; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, 0.4); /* 一口氣唱到一半也要先安靜下來 */ band.hush(t + 2); bus.gain.setValueAtTime(1, t + 2.1); },
    pump() { const t = c.currentTime; if (!S) { if (t < rest) return; S = next(); pi = bi = 0; at = t + 0.15; } if (at < t - 0.4) at = t + 0.1; while (at < t + 0.7) { const P = S.parts[pi]; bar(S, P, bi, at); at += long(S, P, bi); if (++bi >= count(P)) { bi = 0; if (++pi >= S.parts.length) { rest = at + rnd(...(S.quiet ?? [7, 16])); S = null; return; } } } },
  };
}
