// 老師和爸媽：十四天一覽、每幕多長、要先知道的事、討論題，和一份四十分鐘的帶法。可以直接列印
import { DAYS, WEEKS, SCENES, weekOf } from './script.js';
import { CARDS } from './people.js';
import { TALES } from './tales.js';
import { compile } from './track.js';
// 看完哪一幕，接著聽哪一篇小故事最合適。清單上也照這個順序，免得先聽到後面的事
export const NEXT = { d0b: 't-table', d1a: 't-weight', d1b: 't-door', d2a: 't-carry', d2b: 't-coal', d3a: 't-stone', d4a: 't-wall', d4b: 't-key', d5a: 't-ask', d5b: 't-word', d6a: 't-three', d8a: 't-half', d11a: 't-jar', d12b: 't-scroll' };
export const AFTER = Object.fromEntries(Object.entries(NEXT).map(([s, t]) => [t, s]));
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c.filter((x) => x != null)); return e; }, len = new Map(), min = (s) => { if (!len.has(s.id)) len.set(s.id, compile(s).len); const v = len.get(s.id); return `約 ${Math.floor(v / 60)} 分 ${String(Math.round((v % 60) / 10) * 10).padStart(2, '0')} 秒`; };
const HOW = { tap: '點一點，', light: '點燈，', find: '找一找，', hold: '按住，', pick: '選一句，' }, PLAN = [['5', '暖身', '先問一題，例如第一天問：「你有沒有聽過聽不懂的話？那是什麼感覺？」'], ['2', '看白天的故事', '用投影機放，打開「大字」。「輪到你」的時候，請一個孩子上來點。'], ['8', '停下來聊', '問孩子看到什麼、誰在難過、誰在高興。先不急著講道理。'], ['2', '看晚上的故事', '難過的那幾天，先告訴孩子等一下會發生什麼事。'], ['10', '想一想', '按「想一想」，用小朋友或青少年的題目。每一個答案都收下，不用選出對的。'], ['10', '動手做', '挑一樣：畫一盞燈，寫上想為誰點；用石頭排一張地圖；分一個餅，試著每個人都有。'], ['3', '收尾', '一起唸這一天的經文，為燈上寫的名字禱告。']];
export function guide(root, { open, print, facts }) {
  const row = (d) => {
    const C = CARDS[d], [a, b] = [0, 1].map((n) => SCENES.find((s) => s.day === d && s.night === !!n)), warn = [a, b].filter((s) => s.warn), T = [a, b].map((s) => TALES.find((t) => t.id === NEXT[s.id])).filter(Boolean), go = (s, t) => el('button', { onclick: () => open(d, s.night) }, el('b', { textContent: t }), el('span', { textContent: `${s.title}，${min(s)}` }));
    return el('details', { className: warn.length ? 'day hard' : 'day' }, el('summary', {}, el('b', { textContent: `${WEEKS[weekOf(d)].name}${DAYS[d]}` }), `${a.title}、${b.title}`, warn.length ? el('i', { textContent: '建議大人先看' }) : null), el('div', { className: 'opts two' }, go(a, '白天的故事'), go(b, '晚上的故事')),
      ...warn.map((s) => el('p', { className: 'adult' }, el('b', { textContent: `先知道：${s.title}` }), s.adult)), ...[a, b].map((s) => [s, s.beats.map((x) => x[2]?.turn).filter(Boolean)]).filter(([, L]) => L.length).map(([s, L]) => el('p', { className: 'sub', textContent: `${s.night ? '晚上' : '白天'}輪到你 ${L.length} 次：${L.map((t) => `${HOW[t.do]}「${t.say}」`).join('；')}` })), el('p', { textContent: `經文：${C.read}` }), el('h4', { textContent: '想一想' }), el('ul', { className: 'ask3' }, ...['小朋友', '青少年', '成人'].map((w, i) => el('li', {}, el('b', { textContent: w }), C.think[i]))), el('p', { className: 'adult' }, el('b', { textContent: '給大人' }), C.adult), el('h4', { textContent: '真的，還是想像的？' }), facts(C.facts), T.length ? el('p', { className: 'sub', textContent: `可以接著聽的小故事：${T.map((t) => t.title).join('、')}` }) : null, el('p', { className: 'sub' }, '直接打開這一天的網址：', el('code', { textContent: `${location.origin}${location.pathname}?day=${d}` })));
  };
  root.replaceChildren(el('h2', { textContent: '老師和爸媽' }), el('p', { className: 'sub', textContent: '兩個星期，十四天，一天兩幕，每幕一分多鐘。每一天都可以單獨拿出來用，不用從頭看。' }),
    el('h3', { textContent: '一堂四十分鐘的主日學' }), el('ol', { className: 'plan' }, ...PLAN.map(([m, t, x]) => el('li', {}, el('b', { textContent: `${m} 分` }), el('div', {}, el('strong', { textContent: t }), x)))),
    el('h3', { textContent: '上課和在家用的時候' }), el('ul', { className: 'tips' }, ...['「大字」把字幕和題目放大，後排也看得清楚。', '「慢慢看」唸完一句就停，按一下才往下，方便停下來聊。簡報筆的上一頁、下一頁也可以換句。', '換班以前，可以在「更多」裡按「從頭開始」。這一班的燈和手印會先收起來，之後還可以拿回來。', '故事裡出現「輪到你」，不會動手的孩子按「看下去」就好，沒有對錯，也不計分。', '講到公會和司提反，請說「當時的幾位領袖」，不要說「猶太人」。耶穌、使徒、司提反和掃羅，都是猶太人。', '還不識字的孩子，打開「朗讀」，字幕、題目和任務都會唸出來，難懂的經文以利會再說一次意思。', '進度和孩子選的答案只存在這台裝置的瀏覽器裡，不會傳出去。'].map((t) => el('li', { textContent: t }))),
    ...WEEKS.flatMap((w, i) => [el('h3', { textContent: `${w.name}：${w.title}（${w.ref}）` }), ...DAYS.map((_, d) => d).filter((d) => weekOf(d) === i).map(row)]), el('div', { className: 'go' }, el('button', { className: 'main', textContent: '列印十四天的討論題', onclick: () => { for (const d of root.querySelectorAll('details')) d.open = true; print(); } })));
}
