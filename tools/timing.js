// 자동 진행으로 레벨마다 걸린 시간을 잰다: node timing.js 난이도 분 [시작 레벨]
const boot = require("./harness.js");
const [,, diff = "normal", minutes = "40", from = "1"] = process.argv;
const g = boot({ diff, auto: true }, { ["coredrill.level." + diff]: from });
g.fire("primaryBtn");
const out = []; let s = g.st(), lv = s.level, start = 0, still = 0, longest = 0, last = "", deaths = 0, maxB = 0, maxChain = 0, lives = s.lives, prev = s.state;
for (let f = 1; f <= +minutes * 3600; f++){
  g.step(1);
  if (f % 15) continue;
  s = g.st(); const now = f / 60;
  if (s.state === "over" && prev !== "over") deaths++;
  if (s.state === "clear" && prev !== "clear") out.push({ lv: s.level, map: s.mapKind, t: s.levelT });
  prev = s.state; maxB = Math.max(maxB, s.balls); maxChain = Math.max(maxChain, s.chainN);
  const key = s.level + "/" + s.broken + "/" + (s.boss ? s.boss.hp : "");
  if (key === last && s.state === "play") still += .25; else { longest = Math.max(longest, still); still = 0; } last = key;
}
const avg = a => a.length ? (a.reduce((x, y) => x + y.t, 0) / a.length).toFixed(0) : "-", max = a => [...a].sort((x, y) => y.t - x.t).slice(0, 3).map(o => `${o.lv}:${o.map} ${o.t.toFixed(0)}초`).join(", ");
const B = out.filter(o => o.map === "boss"), M = out.filter(o => o.map !== "boss");
console.log(`[${diff}] 레벨 ${out.length}개 → LV ${s.level} | 맵 평균 ${avg(M)}초, 긴 판 ${max(M)} | 보스 ${B.map(o => o.t.toFixed(0)).join("/")}초 | 게임오버 ${deaths} | 최장 정지 ${longest}초 | 최대 공 ${maxB} 연쇄 ${maxChain}`);
console.log("  강화", JSON.stringify(s.perks), " 맵별", [...new Set(M.map(o => o.map))].map(k => k + " " + avg(M.filter(o => o.map === k))).join(", "));
const band = {}; for (const o of M){ const k = Math.floor((o.lv - 1) / 10) * 10 + 1; (band[k] ||= []).push(o); }
console.log("  레벨대별", Object.entries(band).map(([k, a]) => k + "~ " + avg(a) + "초").join(", "));
