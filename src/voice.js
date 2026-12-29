// 朗讀：事先錄好的台灣口音配音（電腦合成，一句一個檔案，放在 voice/）。沒有錄到或載不下來，才改用瀏覽器內建的中文語音
import { TAKES } from './takes.js';
// 一句話的編號：誰說的＋說什麼。台詞改了，編號就跟著變，不會唸到舊的
export const meant = (plain) => `意思是，${plain}`, lineOf = (text, plain) => (plain ? `${text}。${meant(plain)}` : text);
export const SAME = { dora2: 'dora' }, keyOf = (who, line) => { let h = 0x811c9dc5; for (const c of `${SAME[who] ?? who ?? 'eli'}|${line}`) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36).padStart(7, '0'); };
export const KID = { boy: 'boy2', girl: 'girl2' }, passer = (type) => KID[type] ?? (type === 'priest' ? 'priest1' : /^woman/.test(type) ? 'woman' : 'man');
const SILENT = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==', WEB = typeof location !== 'undefined' && /^http/.test(location.protocol), KEEP = 10;
export function makeVoice() {
  const S = window.speechSynthesis, any = Object.keys(TAKES).length > 0 && typeof Audio !== 'undefined'; let on = false, zh = null, busy = false, id = 0, free = false, now = null, len = 0;
  const PITCH = { eli: 1.45, hana: 1.65, boy2: 1.6, girl2: 1.65, tirzah: 1.6, dora: 1.02, rivka: 1.25, daughter: 1.3, mary: 1.15, widow1: 1.05, widow2: 1.1, samwoman: 1.2, woman: 1.2, peter: 0.82, barnabas: 0.86, gamaliel: 0.7, caiaphas: 0.72, sami: 0.9, jona: 0.8, captain: 0.76, v: 0.94 };
  const find = () => { const V = S?.getVoices?.() ?? []; zh = V.find((v) => /zh[-_]TW/i.test(v.lang) && /natural|online|google/i.test(v.name)) ?? V.find((v) => /zh[-_](TW|Hant)/i.test(v.lang)) ?? V.find((v) => /^zh|cmn/i.test(v.lang)) ?? null; return zh; };
  find(); S?.addEventListener?.('voiceschanged', find);
  // 兩個播放器輪流用：iPhone 只讓「手指按下時播過的」播放器自己開口，所以不能每句新開一個
  const two = any ? [new Audio(), new Audio()] : []; let turn = 0; for (const a of two) a.preload = 'auto';
  const got = new Map(), file = (k) => `voice/${k}.mp3`; // 先抓下來的，接下來幾句才不會等
  const fetchIt = (k) => { if (!WEB || got.has(k)) return; got.set(k, null); fetch(file(k)).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { got.set(k, URL.createObjectURL(b)); while (got.size > KEEP) { const [old, u] = got.entries().next().value; got.delete(old); if (u && u !== now?.src) URL.revokeObjectURL(u); } }).catch(() => got.delete(k)); };
  const done = (me) => { if (me === id) { busy = false; now = null; } };
  function tts(text, who, me) { // 備用：瀏覽器自己的聲音
    if (!S || me !== id) return done(me); S.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/[「」『』（）]/g, '').replace(/——/g, '、').replace(/……/g, '，')); if (find()) u.voice = zh; u.lang = 'zh-TW'; u.rate = 0.92; u.pitch = PITCH[SAME[who] ?? who ?? 'eli'] ?? 1; busy = true; u.onend = u.onerror = () => done(me);
    const t = setTimeout(() => { if (!S.speaking) done(me); }, 1800); u.onstart = () => clearTimeout(t); setTimeout(() => done(me), 3000 + text.length * 420); S.speak(u);
  }
  return {
    get can() { return any || !!S; }, get on() { return on; }, set on(v) { on = v; if (!v) this.stop(); }, get busy() { return on && busy; }, get ready() { return any || !!find(); }, get len() { return busy ? len : 0; },
    say(text, who, from = 0) { // from：從這一句的幾分之幾開始，跳到中間的時候用
      if (!on || !text) return; this.stop(); if (!/[\u4e00-\u9fff]/.test(text)) return; /* 「……」是沉默，不用出聲 */ const me = id, k = keyOf(who, text); if (!any || !(k in TAKES)) return tts(text, who, me);
      const a = two[turn ^= 1], back = () => { if (me !== id || now !== a) return; a.onended = a.onerror = null; a.pause(); now = null; len = 0; tts(text, who, me); }; busy = true; len = TAKES[k]; now = a; a.onended = () => done(me); a.onerror = back; a.src = got.get(k) ?? file(k); if (from * len > 0.8) a.currentTime = from * len;
      a.play()?.catch((e) => { if (e.name !== 'AbortError') back(); }); setTimeout(() => { if (me === id && now === a && !a.paused && a.readyState < 3) back(); }, 5000);
    },
    // 一句接一句唸：each(第幾句)，唸完或中途被別的話打斷就 each(-1)
    chain(L, each = () => {}) { let i = 0; const next = () => { if (i >= L.length || !on) return each(-1); each(i); this.say(...L[i++]); const me = id, t = setInterval(() => { if (me !== id) { clearInterval(t); each(-1); } else if (!busy) { clearInterval(t); setTimeout(() => (me === id ? next() : each(-1)), 160); } }, 90); }; next(); },
    // 接下來會唸到的，先抓好
    soon(L) { if (on) for (const [text, who] of L) { const k = keyOf(who, text); if (k in TAKES) fetchIt(k); } },
    // iPhone 規定第一次出聲要在手指按下的當下，不然整段都沒有聲音，也不會報錯
    unlock() { if (free) return; free = true; for (const a of two) if (a !== now) { a.src = SILENT; a.play()?.catch((e) => { if (e.name === 'NotAllowedError') free = false; }); } if (S) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'zh-TW'; S.speak(u); } },
    stop() { id++; busy = false; len = 0; if (now) { now.onended = now.onerror = null; now.pause(); now = null; } S?.cancel(); },
    pause(p) { if (!on) return; if (now) { p ? now.pause() : now.play()?.catch(() => {}); return; } if (S) p ? S.pause() : S.resume(); },
  };
}
