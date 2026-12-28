import './style.css';
// 舊一點的 iPhone（iOS 15.4 以前）沒有這幾個
for (const [k, f] of Object.entries({ at(i) { return this[i < 0 ? this.length + i : i]; }, findLastIndex(f) { for (let i = this.length - 1; i >= 0; i--) if (f(this[i], i, this)) return i; return -1; }, findLast(f) { return this[this.findLastIndex(f)]; } })) if (!Array.prototype[k]) Object.defineProperty(Array.prototype, k, { value: f, writable: true, configurable: true });
const bar = document.querySelector('#veil i'); bar.style.setProperty('--k', 0.2);
const fail = (e) => { console.error(e); document.body.classList.add('failed'); document.querySelector('#fail').hidden = false; };
// 手機記憶體不夠時，瀏覽器會把 3D 畫面收回去：說清楚發生什麼事，按一下就能接著看
document.querySelector('#scene').addEventListener('webglcontextlost', (e) => { e.preventDefault(); const p = document.querySelector('#fail'); p.textContent = '畫面被瀏覽器收回去了，可能是記憶體不夠。重新打開就會接著上次的進度。'; document.body.classList.add('failed'); p.hidden = false; });
setTimeout(() => import('./app.js').then((m) => m.start((k) => bar.style.setProperty('--k', k))).catch(fail), 60); // 不等動畫格：在背景分頁打開也要能載入
