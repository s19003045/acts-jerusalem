// 用真的瀏覽器把 28 幕和 17 篇小故事都打開、跳著看一遍，有任何錯誤就不過。先 npm run build，再 npm run smoke
// 不用另外裝套件：直接用管道跟 Chrome 說話。沒有顯示卡也能跑（軟體繪圖），所以自動發佈的機器上也能用
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const page = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL('../dist/index.html', import.meta.url); if (!existsSync(page)) { console.log('還沒打包，請先 npm run build'); process.exit(1); }
const chrome = process.env.CHROME ?? ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(existsSync); if (!chrome) { console.log('找不到 Chrome，請用 CHROME=路徑 指定'); process.exit(1); }
const dir = mkdtempSync(join(tmpdir(), 'acts-smoke-')), T0 = Date.now(), bad = [];
const c = spawn(chrome, ['--headless=new', '--no-sandbox', '--remote-debugging-pipe', `--user-data-dir=${dir}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-first-run', '--window-size=640,400', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let n = 0, buf = ''; const wait = new Map(), on = {}; c.stdio[4].setEncoding('utf8'); c.stdio[4].on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\0')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (m.id) { const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } else on[m.method]?.(m.params); } });
const quit = (code) => { c.once('exit', () => { try { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch { /* 暫存的，刪不掉也沒關係 */ } process.exit(code); }); c.kill(); }, limit = setTimeout(() => { console.log('✗ 超過八分鐘還沒跑完'); quit(1); }, 480000); limit.unref?.();
let sid; const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++n, [ok, no]); c.stdio[3].write(`${JSON.stringify({ id: n, method, params, ...(sid ? { sessionId: sid } : {}) })}\0`); });
const run = async (fn, ...a) => { const r = await send('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };

try {
  const { targetInfos } = await send('Target.getTargets'); ({ sessionId: sid } = await send('Target.attachToTarget', { targetId: targetInfos.find((t) => t.type === 'page').targetId, flatten: true }));
  let now = '打開'; on['Runtime.exceptionThrown'] = (p) => bad.push(`${now}：${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`); on['Runtime.consoleAPICalled'] = (p) => p.type === 'error' && bad.push(`${now}：${p.args.map((a) => a.value ?? a.description).join(' ')}`);
  await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: page.href });
  for (let i = 0; ; i++) { if (await run(() => window.ready === true)) break; if (i > 240) throw new Error('兩分鐘還沒載入完'); await new Promise((r) => setTimeout(r, 500)); }
  console.log(`載入 ${((Date.now() - T0) / 1000).toFixed(0)} 秒`); const L = await run(() => { app.still = true; app.audio.on && app.audio.toggle?.(); return [...app.SCENES.map((s) => [s.day, !!s.night, s.id]), ...app.TALES.map((t) => [null, null, t.id])]; });
  for (const [day, night, id] of L) { now = id; const r = await run(async (day, night, id) => { // 時間自己往前推，不等真的時間；每幕只畫三次，其餘只算不畫
    const go = (s, draw) => { for (let i = 0; i < s * 10; i++) app.tick(0.1, false); if (draw) app.tick(0.016, true); }, rest = () => new Promise((r) => setTimeout(r, 0)); if (day === null) app.tell(id); else { app.setDay(day, night, { snap: true }); app.play(night ? 1 : 0); }
    for (let i = 0; i < 30 && !(app.playing?.id === id && app.stage.t > 0.2); i++) { go(0.2); await rest(); } if (app.playing?.id !== id) return '沒有開始播'; const len = app.playing.len; for (const k of [0.05, 0.3, 0.55, 0.8]) { app.seekStory(len * k); go(1.2, k !== 0.3); await rest(); } app.seekStory(len - 0.3); for (let i = 0; i < 30 && app.playing; i++) { go(0.2); await rest(); } if (app.playing) return '沒有播完'; if (document.querySelector('#end').hidden) return '播完沒有出現看完的頁面'; if (day === null) app.goBack(); else app.ui.end(null); for (let i = 0; i < 12; i++) { go(0.2); await rest(); } return ''; }, day, night, id); if (r) bad.push(`${id}：${r}`); }
  now = '走進去'; const w = await run(async () => { for (const k of Object.keys(app.PLACES)) { app.enterWalk(app.PLACES[k]); for (let i = 0; i < 40; i++) app.tick(0.05, false); app.tick(0.016, true); await new Promise((r) => setTimeout(r, 0)); if (!app.walk.on) return `${k} 走不進去`; } return ''; }); if (w) bad.push(w);
} catch (e) { bad.push(String(e.message)); }
clearTimeout(limit); for (const b of [...new Set(bad)].slice(0, 12)) console.log(`✗ ${b.slice(0, 400)}`); console.log(bad.length ? `有 ${bad.length} 個錯` : `瀏覽器裡全部走過一遍，沒有錯（${((Date.now() - T0) / 1000).toFixed(0)} 秒）`); quit(bad.length ? 1 : 0);
