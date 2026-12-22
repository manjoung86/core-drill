// 여러 레벨의 맵을 실제 색으로 한 장의 SVG에 그린다: node mapsheet.js 출력.svg 레벨 레벨 ...
const fs = require("fs"), boot = require("./harness.js");
const g = boot({}, {}, `window.__map = lv => { level = lv; buildLevel(lv);
  const cells = Array.from(grid, (v, i) => { if (!v) return null; if (v === 2) return "#8d8d8d"; if (bombOf.has(i)) return "BOMB";
    const x = (i % COLS) * CELL + CELL / 2, y = ((i / COLS) | 0) * CELL + CELL / 2, gem = gemOf.get(i);
    return gem ? ITEMS[gem.kind].color : accentSet.has(i) ? "#ffd400" : pal.edge && touchesWall(i) ? pal.edge : colorAt ? colorAt(x, y) : pal.brick; });
  return { kind: mapKind, CELL, COLS, ROWS, cells, bg: pal.bg || "#1b1b1b", line: pal.line, greens: totalGreen,
    boss: boss && { ...boss, room: 0, y: boss.y - TOP } }; };`);
const [out, ...lvs] = process.argv.slice(2), per = 5, cw = 372, ch = 440;
const body = lvs.map((lv, n) => {
  const m = g.sb.__map(+lv), C = m.CELL, p = [`<rect width="360" height="${m.ROWS * C + 22}" fill="${m.bg}"/><text x="4" y="16" fill="#fff" font-size="13" font-family="Helvetica">LV ${lv} ${m.kind} ${C}px ${m.greens}</text><g transform="translate(0,22)">`];
  m.cells.forEach((c, i) => { if (!c) return; const x = (i % m.COLS) * C, y = Math.floor(i / m.COLS) * C;
    p.push(c === "BOMB" ? `<rect x="${x}" y="${y}" width="${C}" height="${C}" fill="#ffd400"/><rect x="${x + 1.5}" y="${y + 1.5}" width="${C - 3}" height="${C - 3}" fill="#161616"/>`
      : `<rect x="${x}" y="${y}" width="${C}" height="${C}" fill="${m.line}"/><rect x="${x + 1}" y="${y + 1}" width="${C - 2}" height="${C - 2}" fill="${c}"/>`); });
  if (m.boss){ const b = m.boss, d = b.dot; b.kind.rows.forEach((r, y) => { for (let x = 0; x < 12; x++){ const q = r[x < 6 ? x : 11 - x]; if (q !== ".") p.push(`<rect x="${b.x - b.w / 2 + x * d}" y="${b.y - b.h / 2 + y * d}" width="${d - .6}" height="${d - .6}" fill="${b.kind.colors[q]}"/>`); } }); }
  return `<g transform="translate(${(n % per) * cw},${Math.floor(n / per) * ch})">${p.join("")}</g></g>`;
}).join("");
const S = Math.max(per * cw, Math.ceil(lvs.length / per) * ch);
fs.writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><rect width="${S}" height="${S}" fill="#000"/>${body}</svg>`);
