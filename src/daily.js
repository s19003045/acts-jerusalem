// 沒在演故事的時候，大家在做什麼。day 0 是第一日，night 是晚上。回傳的格式跟 script.js 的一幕一樣，只是沒有台詞
import { bench } from './script.js';
const P = Math.PI, E = P / 2, W = -P / 2, N = P, ADULT = ['man1', 'man2', 'man3', 'elder', 'woman1', 'woman2', 'traveler'];
const sit = (o = {}) => ['sit', { seat: 0.08, ...o }];
export function daily(day, night) {
  const c = {}, items = {}, mobs = {}, sab = day === 6, put = (id, ...a) => (c[id] = a); let skip = [];
  if (!night) {
    // 院子
    if (!sab) { put('rivka', 0.8, 46.1, N, 'bend', { L: 'knead', R: 'knead' }); put('jona', -5, 57, 0.3, 'bend', { L: 'carve', R: 'carve' }); } else { put('rivka', -4.05, 49.9, 0, ...sit()); put('jona', -5.3, 49.95, 0, ...sit()); }
    put('dora', -0.7, 51.4, W, ...sit({ L: 'lap' })); put('andrew', -2.4, 47.2, 0.3, 'stand', sab ? {} : { L: 'carry', R: 'carry' }); if (!sab) items.sackA = ['sack', 'two', 'andrew'];
    // 廣場
    put('eli', 14.2, 47.6, 0.9, 'kneel', { R: 'spin' }); put('hana', 15.2, 48.6, -2.4, 'stand', { L: 'clap', R: 'clap', mood: 'happy' }); put('boy2', 13.2, 48.8, 2.2, 'sit', { mood: 'happy' }); put('girl2', 14.8, 49.9, -2.8, 'jump', { h: 0.12, every: 1.1 }); items.top = ['top', 'at', [14.55, 4.52, 48.3]];
    put('poor', 18, 63.5, N, 'bench', { seat: 0.42 }); if (day >= 1) items.cloakP = ['cloak', 'off'];
    // 市集
    if (!sab) { put('sami', 23.3, 32.2, E, 'stand', { R: 'wave', mood: 'happy' }); skip = ['fig']; put('widow2', 31.6, 14.4, -2, 'stand', { R: 'staff' }); items.staffW = ['staff', 'R', 'widow2']; put('scoff', 28, 19.6, 0.7, 'stand', { L: 'folded', R: 'folded', mood: 'tease' }); }
    else { put('sami', 105.4, -62.4, 1.9, 'sit', {}); put('widow2', -1.5, 49.95, 0, ...sit()); }
    // 聖殿：使徒天天在這裡（徒 2:46；5:42）
    put('peter', 107.9, -63.4, W, 'stand', { R: 'preach', mood: 'happy' }); put('john', 107.8, -64.7, W, 'stand', {}); mobs.hear = { n: 18, ring: [107.9, -63.6, 3.2, 7.4, 3.6, 5.8], types: ADULT, face: [107.9, -63.6], ref: 21, clip: ['listen', 'sit', 'stand'] };
    if (day <= 1) { put('healed', 99.8, -73.4, 0.9, 'lame', { L: 'beg', mood: 'sad' }); items.rug = ['rug', 'at', [99.8, 20.01, -73.3, 0.9]]; items.bowl = ['coin', 'at', [100.4, 20.02, -72.7]]; } else put('healed', 104.6, -59.6, 0.6, 'jump', { h: 0.3, mood: 'laugh', every: 1.5 });
    put('gamaliel', 107.8, -46.4, W, 'stand', { L: 'staff', R: 'open' }); items.staffG = ['staff', 'L', 'gamaliel']; mobs.pupils = { n: 6, ring: [107.8, -46.4, 1.6, 2.8, 3.9, 5.5], types: ['man1', 'man3', 'traveler'], face: [107.8, -46.4], ref: 21, clip: ['sit', 'listen'] };
    put('priest1', 100.4, -78.6, 1.1, 'stand', { L: 'fold', R: 'fold' }); put('captain', 99.4, -62, 0.6, 'stand', { L: 'back', R: 'back' });
    put('roman1', 33.4, 9, -2.4, 'stand', { R: 'spear', L: 'shield' }); items.sp1 = ['spear', 'R', 'roman1']; items.sh1 = ['shield', 'L', 'roman1']; if (day === 3 || day === 0) { put('roman2', 34.4, 10, -2.2, 'stand', { R: 'spear' }); items.sp2 = ['spear', 'R', 'roman2']; }
    put('guard1', -18.7, -44.7, 0, 'stand', { R: 'spear' }); items.spG = ['spear', 'R', 'guard1'];
    if (day === 3 || day === 5) { c.caiaphas = bench(0, 173); c.annas = bench(0, 189); c.elder1 = bench(0, 148); c.elder3 = bench(0, 238); }
    if (day <= 1) { put('parthian', 20.4, 55.6, 0.7, 'stand', { L: 'chat', R: 'chat' }); put('egypt', 21.2, 56.4, -2.3, 'stand', {}); put('phrygia', -2.75, 52.9, N, ...sit({ R: 'eat' })); put('libya', 27, 23.4, -0.9, 'stand', { R: 'chin' }); }
    if (day >= 4) put('barnabas', -7.4, 47.2, 1.2, 'stand', { L: 'carry', R: 'carry' }), (items.basB = ['basketFull', 'two', 'barnabas']); if (day === 6) put('stephen', -2.75, 52.9, N, ...sit()); if (day === 5) put('widow1', 3.2, 52, -1.8, 'stand', { L: 'hold' }), (items.bw = ['basket', 'L', 'widow1']); else put('widow1', -5.3, 52.85, N, ...sit());
    put('mary', -7, 36.4, 0.4, 'pray', { L: 'raise', R: 'raise' }); put('james', -4.6, 36.8, -0.2, 'pray', {}); put('philipA', -9.2, 37, 0.7, 'sit', { L: 'scroll', R: 'scroll' }); items.scroll = ['scroll', 'two', 'philipA'];
  } else {
    // 晚上：一起吃飯（徒 2:46）
    const roof = day === 1 || day === 6; put('dora', -0.7, 51.4, W, ...sit({ L: 'lap' })); put('eli', -2.75, 52.9, N, ...sit({ R: 'eat' })); put('hana', -4.05, 52.9, N, ...sit()); put('rivka', -1.5, 49.95, 0, ...sit()); put('jona', -5.3, 49.95, 0, ...sit({ R: 'eat' }));
    const jail = day === 2; if (!jail) { put('peter', -4.05, 49.9, 0, ...sit({ R: 'eat' })); put('john', -2.75, 49.9, 0, ...sit()); } else { put('peter', -21.8, -54.4, 0.25, 'sit', {}); put('john', -20.4, -54.6, -0.25, 'sit', {}); }
    put('andrew', -6.1, 51.4, E, ...sit({ R: 'sip' })); items.cup = ['cup', 'R', 'andrew']; put('mary', -1.5, 52.85, N, ...sit()); items.lampT = ['lamp', 'at', [-3.7, 6.56, 51.6, 0.5]]; items.lampU = ['lamp', 'at', [-2.6, 6.56, 51.3, 2]]; put('poor', -5.3, 52.85, N, ...sit({ R: 'eat' }));
    if (day >= 2) put('healed', 0.8, 49.4, -1.2, 'stand', { mood: 'happy' }); if (day >= 4) put('barnabas', 0.2, 53.6, -2.4, 'sit', {}); if (day >= 5) put('stephen', -0.6, 54.4, -2.6, 'sit', {}); if (day === 6) put('sami', -7.2, 53.4, 2.2, 'sit', {}); else put('sami', 24.8, 34.6, 0.6, 'stand', { L: 'folded', R: 'folded' });
    put('james', -15.6, 50.2, 0.4, 'sit', {}); put('philipA', -16.9, 51.8, 1.2, 'sit', { L: 'scroll', R: 'scroll' }); items.scroll = ['scroll', 'two', 'philipA']; put('thomas', -14.6, 52.4, -1.6, 'sit', {}); items.lampR = ['lamp', 'at', [-15.7, 9.07, 51.8, 0.4]]; if (roof) mobs.roof = { n: 7, rect: [-18.6, -13.4, 47.6, 56], types: ADULT, face: [-15.8, 51.6], ref: 10, clip: ['sit', 'sittalk'] };
    put('roman1', 33.4, 9, -2.4, 'stand', { R: 'spear', L: 'shield' }); items.sp1 = ['spear', 'R', 'roman1']; items.sh1 = ['shield', 'L', 'roman1']; put('guard1', -18.7, -44.7, 0, 'stand', { R: 'spear' }); put('guard2', -15.3, -44.7, 0, 'stand', { R: 'spear' }); items.spG = ['spear', 'R', 'guard1']; items.spH = ['spear', 'R', 'guard2']; if (day <= 1) { put('phrygia', 1.4, 51.6, W, 'sit', {}); put('parthian', 2.6, 50.4, W, 'sit', {}); }
    mobs.table = { n: 7, rect: [-7.6, 0.4, 54.2, 57], types: ADULT, face: [-3.4, 51.4], clip: ['sit', 'sittalk'] };
  }
  return { id: `live${day}${night ? 'b' : 'a'}`, day, night, live: true, cast: c, items, mobs, skip, beats: [[null, null, { d: 3600 }]], tail: 0 };
}
