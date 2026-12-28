// 朗讀：用瀏覽器內建的語音。不同的人用不同的高低音；沒有中文語音的裝置就不顯示
export function makeVoice() {
  const S = window.speechSynthesis; let on = false, zh = null, busy = false, id = 0, free = false; const PITCH = { eli: 1.45, hana: 1.65, boy2: 1.6, dora: 1.02, rivka: 1.25, daughter: 1.3, peter: 0.82, john: 0.98, barnabas: 0.86, gamaliel: 0.7, caiaphas: 0.72, sami: 0.9, angel: 1.1, stephen: 1.02, jona: 0.8, captain: 0.76, girl2: 1.65, tirzah: 1.6, mary: 1.15, widow1: 1.05, widow2: 1.1, samwoman: 1.2 };
  const find = () => { const V = S?.getVoices?.() ?? []; zh = V.find((v) => /zh[-_]TW/i.test(v.lang) && /natural|online|google/i.test(v.name)) ?? V.find((v) => /zh[-_](TW|Hant)/i.test(v.lang)) ?? V.find((v) => /^zh|cmn/i.test(v.lang)) ?? null; return zh; };
  find(); S?.addEventListener?.('voiceschanged', find);
  return {
    get can() { return !!S; }, get on() { return on; }, set on(v) { on = v; if (!v) this.stop(); }, get busy() { return on && busy; }, get ready() { return !!find(); },
    say(text, who) { if (!on || !S || !text) return; const me = ++id; S.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/[「」『』]/g, '').replace(/——/g, '、').replace(/……/g, '，')); if (find()) u.voice = zh; u.lang = 'zh-TW'; u.rate = 0.92; u.pitch = who === null ? 1.38 : who === 'v' ? 0.94 : PITCH[who] ?? 1; busy = true; u.onend = u.onerror = () => { if (me === id) busy = false; }; const t = setTimeout(() => { if (me === id && busy && !S.speaking) busy = false; }, 1800); u.onstart = () => clearTimeout(t); setTimeout(() => { if (me === id) busy = false; }, 3000 + text.length * 420); S.speak(u); },
    // iPhone 規定第一次說話要在手指按下的當下，不然整段都沒有聲音，也不會報錯
    unlock() { if (free || !S) return; free = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'zh-TW'; S.speak(u); },
    stop() { id++; busy = false; S?.cancel(); }, pause(p) { if (!S || !on) return; p ? S.pause() : S.resume(); },
  };
}
