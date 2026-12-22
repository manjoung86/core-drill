// 게임 규칙 검사: node tools/test.js (실패가 있으면 종료 코드 1)
const boot = require("./harness.js");
const HOOK = `window.__t = { get boss(){ return boss; }, get balls(){ return balls; }, get grid(){ return grid; }, get hard(){ return hard; }, get perks(){ return perks; }, get drops(){ return drops; },
  bombs: () => [...new Set(bombOf.values())], build: lv => { level = lv; buildLevel(lv); resetBall(); launch(); }, damageBoss, applyItem, breakCell, hitCell, mapFor, takePick, openPick, setPerks: p => { perks = p; },
  setMissiles: n => { missiles = n; }, fireMissile, opts: () => pickOpts, C: () => CELL, cols: () => COLS, bombOf: () => bombOf, score: () => score, setState: v => { state = v; } };`;
let fail = 0;
const ok = (name, cond, more = "") => { if (!cond) fail++; console.log((cond ? "  통과 " : "✗ 실패 ") + name + (cond ? "" : "  " + more)); };
const start = (set, sto) => { const g = boot(set, sto, HOOK); g.t = g.sb.__t; return g; };

{ // 맵 순서
  const g = start(), names = [...Array(200)].map((_, i) => g.t.mapFor(i + 1));
  ok("5레벨마다 보스", names.every((n, i) => (n === "boss") === ((i + 1) % 5 === 0)));
  ok("맵 25종이 한 바퀴에 한 번씩", new Set(names.filter(n => n !== "boss").slice(0, 25)).size === 25 && new Set(names.filter(n => n !== "boss").slice(25, 50)).size === 25);
  ok("같은 맵이 연달아 나오지 않음", names.filter(n => n !== "boss").every((n, i, a) => n !== a[i - 1]));
}
{ // 모든 맵에 벽돌과 폭탄이 있고 전부 깰 수 있다
  const g = start(); g.fire("primaryBtn"); let bad = [];
  for (let lv = 1; lv <= 62; lv++){ g.t.build(lv); const s = g.st(); if (s.totalGreen < 150 || !g.t.bombs().length) bad.push(lv + ":" + s.mapKind + " " + s.totalGreen); }
  ok("62레벨까지 벽돌 150개 이상·폭탄 있음", !bad.length, bad.join(", "));
}
{ // 폭탄 연쇄
  const g = start({ auto: false }); g.fire("primaryBtn"); g.t.build(2); g.t.balls.length = 1;
  const before = g.st().broken, i = [...g.t.bombOf().keys()][0]; g.t.breakCell(i); g.step(60);
  ok("폭탄 하나로 연쇄가 일어남", g.st().broken - before > 15, "깨진 칸 " + (g.st().broken - before));
}
{ // 단단한 벽돌
  const g = start(); g.fire("primaryBtn"); g.t.setPerks({ power: 3, multi: 4 }); g.t.build(27);
  const i = g.t.hard.findIndex(v => v > 0), h = g.t.hard[i], b = g.st().broken;
  for (let n = 0; n < h; n++) g.t.hitCell(i);
  const held = g.t.grid[i] === 1 && g.st().broken === b; g.t.hitCell(i);
  ok("단단한 벽돌은 정해진 횟수를 버틴 뒤 깨짐", i >= 0 && held && g.t.grid[i] === 0);
}
{ // 보스: 토막마다 멈추고, 방패를 다시 세우고, 잡으면 강화 두 장
  const g = start({ auto: false }); g.fire("primaryBtn"); g.t.build(5);
  const max = g.t.boss.max, lives = g.st().lives;
  g.t.damageBoss(max * 5, 100, 100);
  ok("한 번에 한 토막까지만 깎임", Math.abs(g.t.boss.hp - max * 2 / 3) < 1 && g.t.boss.phase === 1);
  g.t.damageBoss(max, 0, 0); ok("화내는 동안 무적", Math.abs(g.t.boss.hp - max * 2 / 3) < 1);
  g.t.boss.inv = 0; g.t.damageBoss(max, 0, 0); g.t.boss.inv = 0; g.t.damageBoss(max, 0, 0);
  ok("보스를 잡으면 클리어, 목숨 +1", g.st().state === "clear" && g.st().lives === lives + 1);
  ok("클리어 즉시 다음 레벨 저장", g.storage["coredrill.level.normal"] === "6");
  g.step(180); ok("강화 고르기 화면", g.st().state === "pick" && g.els.pickPanel.classList.list.has("show") && /2장/.test(g.els.pickTitle.textContent));
  g.step(600); ok("수동이면 기다려 줌", g.st().state === "pick");
  g.fire("pick0"); ok("한 장 고르면 한 장 더", g.st().state === "pick"); g.fire("pick1");
  ok("두 장 고르면 다음 레벨", g.st().state === "ready" && g.st().level === 6);
  const again = start({ auto: false }, { ...g.storage }); 
  again.fire("primaryBtn"); ok("다시 켜면 레벨과 강화가 이어짐", again.st().level === 6 && JSON.stringify(again.st().perks) === JSON.stringify(g.st().perks) && again.st().state === "ready");
  const one = start({ auto: false }, { ...g.storage }); one.fire("secondaryBtn");
  ok("1레벨부터는 강화 없이 시작, 저장은 그대로", one.st().level === 1 && !Object.keys(one.st().perks).length && one.storage["coredrill.perks.normal"] === g.storage["coredrill.perks.normal"]);
}
{ // 예전에 진행하던 사람
  const g = start({ auto: false }, { "coredrill.level.normal": "17" }); g.fire("primaryBtn");
  ok("강화 없이 진행하던 사람은 세 장 먼저", g.st().state === "pick" && /3장/.test(g.els.pickTitle.textContent));
  for (let n = 0; n < 3; n++) g.fire("pick0"); ok("고른 뒤 하던 레벨에서 시작", g.st().level === 17 && g.st().state === "ready");
}
{ // 무기마다 보스를 끝장내도 멈추지 않는다
  for (const w of ["laser", "mega", "missile", "ball"]){
    let err = ""; const g = start({ auto: true }); g.fire("primaryBtn"); g.t.build(5);
    try { for (let n = 0; n < 3 && g.t.boss; n++){ g.t.boss.phase = 2; g.t.boss.hp = 1; g.t.boss.inv = 0;
      for (let f = 0; f < 3000 && g.t.boss; f++){ if (f % 400 === 0){ if (w === "missile"){ g.t.setMissiles(1); g.t.fireMissile(); } else if (w !== "ball") g.t.applyItem(w); } g.step(1); } } g.step(120); } catch (e){ err = e.message; }
    ok("마무리 일격: " + w, !err && !g.t.boss, err || "못 잡음");
  }
}
{ // 안전망
  const g = start({ auto: false }); g.fire("primaryBtn"); g.t.setPerks({ net: 1 }); g.t.build(2); const l = g.st().lives, b = g.t.balls; b.length = 1; b[0].x = 5; b[0].y = 700; b[0].vx = 0; b[0].vy = 400; g.step(8);
  ok("안전망이 마지막 공을 살림", g.st().netLeft === 0 && g.st().lives === l && b[0].vy < 0);
}
{ // 강화가 다 찼을 때
  const g = start({ auto: false }); g.fire("primaryBtn"); g.t.setPerks({ multi: 4, power: 3, wide: 4, magnet: 3, luck: 4, bomb: 3, long: 3, net: 3 }); g.t.openPick(1, "next");
  ok("다 차면 즉시 보상 두 장, 셋째 칸은 숨김", g.t.opts().join() === "life,ammo" && g.els.pick2.hidden);
  g.fire("pick0"); ok("즉시 보상도 다음 레벨로 넘어감", g.st().state === "ready");
}
console.log(fail ? `\n실패 ${fail}개` : "\n모두 통과"); process.exit(fail ? 1 : 0);
