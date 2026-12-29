// 劇本：一週十四幕，第一週在 week1.js、第二週在 week2.js。每一拍是 [誰, 說什麼, { 設定 }]，時間由字數自動算出來。
//   day 從 0 開始一直往後數：0–6 是第一週，7–13 是第二週，要加第三週就接著寫 14–20
//   誰：null 是以利的旁白、'v' 是經文、其他是人物代號（名字寫在 people.js）
//   ref 有寫就是「照經文改寫」；kind:'verse' 是和合本原句，npm run check 會逐字比對；都沒有就是想像的對白
//   camM：直拿手機的時候另外用的鏡頭，寫法跟 cam 一樣
//   plain：經文太難的時候，下面加一句白話，只有字；一起看（唸一句停一句）的時候，由以利唸出來。寫了 tell: 1，平常也會接著唸，只給旁白的經文用；下一句本來就在解釋的，不要寫 plain；warn、adult：開演前先問一聲，adult 是寫給大人看的；mix：照經文改寫，但是加了想像的細節；bg：說的是當時的規矩或背景，標「當時的情形」；label：說話的人換一個寫法
//   do：{ 人物: ['姿勢', {…}] 或 [['go', [[x,z]…]], ['sit']] }；cam：[看哪裡, 方位, 仰角, 距離]，方位 0 是從南邊看、π/2 從東邊看
//   give：{ 東西: ['L'|'R'|'two'|'at', 誰或[x,y,z], 種類] }；mob：{ 群眾: 動作 }；fx：[種類, 幾秒, 晚幾秒, {…}]；hour：時間走到幾點
//   turn：說完這一句停下來，請看的人動手（點燈、分餅、找人、拉一把…），寫法在 turn.js；檢查會確認要點的人在場
//   名字前面有底線的是車子（_cart），走法跟人一樣，只是不會有表情
import { WEEK1 } from './week1.js';
import { WEEK2 } from './week2.js';

export const SCENES = [...WEEK1, ...WEEK2];
export const WEEKS = [
  { name: '第一週', title: '一家人', ref: '使徒行傳 2–6 章', sub: '使徒行傳 2–6 章，耶路撒冷的一個星期', done: '你跟以利一起過完了這個星期。' },
  { name: '第二週', title: '散出去的燈', ref: '使徒行傳 6–8 章', sub: '使徒行傳 6–8 章，燈被帶到外地去', done: '六盞燈在路上，一盞在屋頂上。掃羅第二天就去大馬士革了，路上發生的事，是下一個故事（徒 9 章）。' },
];
export const NAMES = ['第一日', '星期一', '星期二', '星期三', '星期四', '星期五', '安息日'];
export const LAST = WEEKS.length * 7 - 1, weekOf = (day) => Math.floor(day / 7), DAYS = Array.from({ length: LAST + 1 }, (_, d) => NAMES[d % 7]);
export const sceneOf = (day, night) => SCENES.find((s) => s.day === day && s.night === night);
