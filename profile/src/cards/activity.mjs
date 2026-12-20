// Neutral half-width card: current and longest streak next to a 16-week contribution heatmap.
import { R } from "../render/theme.mjs";
import { text, measure } from "../render/text.mjs";
import { delay } from "../render/svg.mjs";
import { fmt } from "../stats/derive.mjs";
import { caption, rule, PADX } from "./kit.mjs";

const CELL = 11;
const GAP = 3;
const HX = 190; // heatmap left edge
const HY = 62;

export function tiles({ profile, stats }) {
  const c = stats.contrib;
  return [
    {
      key: "activity",
      slot: "half",
      group: "stats",
      href: `https://github.com/${profile.handle}`,
      alt: `${c.currentStreak}-day current streak, ${c.longestStreak}-day longest streak`,
      draw: (t) => draw(t, stats),
    },
  ];
}

const days = (n) => (n === 1 ? "day" : "days");

function stat(t, value, size, y, d) {
  const v = fmt(value);
  const w = measure("display", v, size);
  return (
    `<g class="rise" ${delay(d)}>` +
    text("display", v, PADX, y, size, { fill: t.text }) +
    text("textSemi", days(value), PADX + w + 7, y, 14, { fill: t.muted }) +
    `</g>`
  );
}

function draw(t, { contrib, grid }) {
  const cells = [];
  grid.forEach((col, c) =>
    col.forEach((cell, r) => {
      if (!cell) return;
      cells.push(
        `<rect class="pop" ${delay(0.15 + (c + r) * 0.02)} x="${HX + c * (CELL + GAP)}" y="${HY + r * (CELL + GAP)}" width="${CELL}" height="${CELL}" rx="3" fill="${t.heat[cell.level]}"/>`,
      );
    }),
  );

  const lx = HX + 30;
  const legend =
    text("mono", "less", HX, 207, 11, { fill: t.muted }) +
    t.heat.map((f, i) => `<rect x="${lx + i * 12}" y="198" width="9" height="9" rx="2.5" fill="${f}"/>`).join("") +
    text("mono", "more", lx + 5 * 12 + 4, 207, 11, { fill: t.muted });

  const body =
    caption(t, "streak") +
    stat(t, contrib.currentStreak, 60, 106, 0) +
    text("mono", "current", PADX, 128, 12, { fill: t.muted }) +
    rule(t, PADX, 150, 150) +
    stat(t, contrib.longestStreak, 28, 188, 0.1) +
    text("mono", "longest", PADX, 208, 12, { fill: t.muted }) +
    cells.join("") +
    text("mono", `last ${grid.length} weeks`, HX, 184, 11, { fill: t.muted }) +
    legend;

  return {
    h: 240,
    body,
    bg: t.surface,
    stroke: t.stroke,
    r: R.panel,
    title: `Current streak ${contrib.currentStreak} ${days(contrib.currentStreak)}, longest ${contrib.longestStreak} ${days(contrib.longestStreak)}`,
  };
}
