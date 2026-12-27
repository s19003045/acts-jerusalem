import './style.css';
const bar = document.querySelector('#veil i'); bar.style.setProperty('--k', 0.2);
const fail = (e) => { console.error(e); document.body.classList.add('failed'); document.querySelector('#fail').hidden = false; };
setTimeout(() => import('./app.js').then((m) => m.start((k) => bar.style.setProperty('--k', k))).catch(fail), 60); // 不等動畫格：在背景分頁打開也要能載入
