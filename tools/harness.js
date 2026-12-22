// 게임 스크립트를 가짜 DOM에 올려 시간을 빠르게 돌리는 공용 시험 도구
const fs = require("fs"), vm = require("vm"), path = require("path");
// tweak: 비교 실험용으로 코드를 잠깐 바꿔 끼울 [찾을 글, 바꿀 글] 목록
module.exports = function boot(settings, storage = {}, hook = "", tweak = []){
  let script = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8").match(/<script>([\s\S]*?)<\/script>/)[1];
  script = script.replace("  // ── 루프", `window.__s = () => ({ level, mapKind, CELL, levelT, broken, totalGreen, state, balls: balls.length, lives, perks, missiles,
    boss: boss && { hp: boss.hp, max: boss.max, phase: boss.phase }, chainN, pad: paddle.x, netLeft });\n${hook}\n  // ── 루프`);
  for (const [a, b] of tweak){ if (!script.includes(a)) throw Error("찾을 수 없음: " + a); script = script.replace(a, b); }
  const listeners = {}, els = {};
  const el = id => ({ id, textContent: "", innerHTML: "", hidden: false, dataset: {}, children: [], clientWidth: 390, clientHeight: 844, attrs: {}, style: {},
    classList: { list: new Set(id === "panel" ? ["show"] : []), toggle(){}, add(c){ this.list.add(c); }, remove(c){ this.list.delete(c); } },
    setAttribute(k, v){ this.attrs[k] = v; }, getAttribute(k){ return this.attrs[k]; },
    addEventListener(t, f){ (listeners[id + ":" + t] ||= []).push(f); }, appendChild(){}, setPointerCapture(){},
    getBoundingClientRect(){ return { left: 0, top: 0 }; },
    getContext(){ return new Proxy({}, { get: (o, p) => p in o ? o[p] : () => ({ addColorStop(){} }), set: (o, p, v) => (o[p] = v, true) }); } });
  const getEl = id => els[id] ||= el(id);
  getEl("diffSeg").children = ["easy", "normal", "hard"].map(d => Object.assign(el("b" + d), { dataset: { d } }));
  let now = 0, rafQ = [];
  storage["coredrill.settings"] = JSON.stringify(Object.assign({ diff: "normal", auto: true, sound: false, haptic: false }, settings));
  const sb = { document: { getElementById: getEl, createElement: () => el("x"), addEventListener(){} }, navigator: {},
    localStorage: { getItem: k => storage[k] ?? null, setItem: (k, v) => { storage[k] = v; } },
    getComputedStyle: () => ({ paddingTop: "47px", paddingBottom: "34px" }), performance: { now: () => now },
    requestAnimationFrame: f => rafQ.push(f), addEventListener(){}, devicePixelRatio: 3, setTimeout: () => 0, console, ResizeObserver: class { observe(){} } };
  sb.window = sb;
  vm.runInNewContext(script, sb);
  const step = n => { for (let f = 0; f < n; f++){ now += 1000 / 60; const q = rafQ; rafQ = []; for (const cb of q) cb(now); } };
  return { els, step, storage, st: () => sb.__s(), sb, fire: (id, t = "click", ev = {}) => listeners[id + ":" + t].forEach(f => f(ev)) };
};
