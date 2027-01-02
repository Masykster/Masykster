// Loud half card in Tangerine: the longest streak on a chrome odometer, a gauge of active days, a
// pill for the running streak, a full-year LCD heatmap that pops in column by column, and the
// weekday rhythm as liquid in glass tubes.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco, at, place, ring, rollNumber } from "../render/motion.mjs";
import { n2 } from "../render/shapes.mjs";
import { plastic, pinstripe, rim, metalDigits, vertical, lcd, scanlines, bezel, tube, flare } from "../render/materials.mjs";
import { fmt, fmtDay } from "../stats/derive.mjs";
import { caption, pill } from "./kit.mjs";

const C = LOUD.activity;
const W = 450;
const H = 560;
const P = 30;
const HEAT = [0.1, 0.46, 0.66, 0.84, 1]; // opacity per contribution level
export const HEAT_COLOR = "#FFC23D";
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function tiles({ profile, stats }) {
  const c = stats.contrib;
  return [
    {
      key: "activity",
      slot: "half",
      group: "stats",
      href: `https://github.com/${profile.handle}`,
      alt: `Longest streak ${c.longestStreak} days, current streak ${c.currentStreak} days`,
      draw: () => draw(stats),
    },
  ];
}

const days = (n) => (n === 1 ? "day" : "days");

function draw(s) {
  const { cw, ch } = inner(W, H);
  const c = canvas("activity");
  const m = motion();
  const k = s.contrib;
  let b = "";

  // The running-streak pill needs the right half of this line, so the label shortens to fit.
  b += m.rise(caption(k.currentStreak > 0 ? "streaks" : "streaks · last 12 months", P, P + 12, C.fg));
  if (k.currentStreak > 0) {
    const st = pill(c, `${k.currentStreak}-day streak running`, { tone: "lime", led: "#1E9E3A", h: 32 });
    // outer: position, middle: spin entrance, inner: a slight tilt
    b += place(cw - P - st.w + 8, P - 13, at("spin", `<g transform="rotate(-4 ${n2(st.w / 2)} ${st.h / 2})">${st.markup}</g>`, 0.55));
  }

  // Longest streak on a chrome odometer.
  const bigY = P + 110;
  const longest = fmt(k.longestStreak);
  b += m.rise(rollNumber(c, P - 4, bigY, longest, { size: fitSize("display", longest, 100, 220), delay: 0.3, ...metalDigits(c) }));
  b += m.rise(text("wide", `${days(k.longestStreak)} in a row.`, P, bigY + 35, 19, { fill: C.fg }));
  const ongoing = k.longestEnd && k.currentStreak === k.longestStreak;
  b += m.rise(caption(ongoing ? "longest streak, still going" : `longest streak, ended ${fmtDay(k.longestEnd)}`, P, bigY + 58, C.sub, { size: 11.5 }));

  // Active days in the last year on a gauge: a lit arc on an LCD face inside a polished bezel.
  const rcx = cw - P - 52;
  const rcy = bigY - 30;
  const pct = s.activeDays / 365;
  b += m.pop(lcd(c, rcx - 50, rcy - 50, 100, 100, { r: 50 }) + bezel(c, rcx, rcy, 53, 10));
  b += ring(rcx, rcy, 37, pct, { color: PAL.lime, track: PAL.aqua, trackOpacity: 0.18, sw: 9, delay: 0.5 });
  b += at("pop", text("display", `${Math.round(pct * 100)}%`, rcx, rcy + 6, 16, { fill: PAL.ice, anchor: "middle" }), 0.9);
  const activeLabel = `${fmt(s.activeDays)} days active`;
  b += m.rise(text("textSemi", activeLabel, rcx, rcy + 82, 14, { fill: C.fg, anchor: "middle" }));

  // Heatmap on an LCD panel: 53 weeks, Sunday on top. Each column pops in a beat after the one before.
  const lcdX = P - 12;
  const lcdW = cw - 2 * lcdX;
  const lcdY = bigY + 78;
  const hTop = lcdY + 24;
  // 371 cells: one shape in <defs>, reused with <use>, keeps this well inside the size budget.
  const gap = 1.4;
  const pitch = (cw - 2 * P + gap) / s.grid.length;
  const gy = hTop + 11;
  const hBottom = gy + 7 * pitch;
  const lcdH = hBottom + 26 - lcdY;
  b += lcd(c, lcdX, lcdY, lcdW, lcdH);
  b += m.rise(caption("last 12 months", P, hTop, PAL.aqua, { size: 11 }));
  const lx = cw - P - 5 * 12 - 36;
  b += m.rise(
    caption("less", lx - 6, hTop, PAL.aqua, { size: 11, anchor: "end" }) +
      HEAT.map((o, i) => `<rect x="${lx + i * 12}" y="${n2(hTop - 8)}" width="8.5" height="8.5" fill="${HEAT_COLOR}" fill-opacity="${o}"/>`).join("") +
      caption("more", cw - P, hTop, PAL.aqua, { size: 11, anchor: "end" }),
  );
  const cell = c.id("cell");
  c.def(`<rect id="${cell}" width="${n2(pitch - gap)}" height="${n2(pitch - gap)}"/>`);
  let heat = "";
  s.grid.forEach((col, ci) => {
    let cells = "";
    col.forEach((d, ri) => {
      if (d) cells += `<use href="#${cell}" x="${n2(P + ci * pitch)}" y="${n2(gy + ri * pitch)}" fill-opacity="${HEAT[d.level]}"/>`;
    });
    if (cells) heat += at("pop", cells, 0.5 + ci * 0.014);
  });
  b += `<g fill="${HEAT_COLOR}">${heat}</g>`;

  // Month initials under the column where each month begins (the first column is skipped so a
  // partial month never crowds the next label).
  let months = "";
  let prevMonth = s.grid[0]?.[0]?.date.slice(5, 7);
  s.grid.forEach((col, ci) => {
    const mo = col[0]?.date.slice(5, 7);
    if (ci > 0 && mo && mo !== prevMonth) months += caption("JFMAMJJASOND"[Number(mo) - 1], P + ci * pitch, hBottom + 14, PAL.aqua, { size: 11 });
    prevMonth = mo ?? prevMonth;
  });
  b += m.fade(months) + scanlines(c, lcdX, lcdY, lcdW, lcdH);

  // Weekday rhythm, Sunday first: liquid in glass tubes, the busiest weekday in blue with its total.
  const wTop = lcdY + lcdH + 26;
  const best = s.weekday.indexOf(Math.max(...s.weekday));
  b += m.rise(caption("weekday rhythm", P, wTop, C.sub, { size: 11.5 }) + caption(`busiest: ${DAYS[best]}`, cw - P, wTop, C.fg, { size: 11.5, anchor: "end" }));
  const tubeTop = wTop + 30;
  const tubeH = ch - P - 15 - tubeTop;
  const slot = (cw - 2 * P) / 7;
  const bw = 30;
  const wmax = Math.max(1, ...s.weekday);
  const blue = vertical(c, "liquid", [[0, "#46B4FF"], [1, "#0B3FC4"]]);
  const milk = vertical(c, "milk", [[0, "#FFF6E6", 0.95], [1, "#FFD9A0", 0.95]]);
  let letters = "";
  s.weekday.forEach((v, i) => {
    const h = (v / wmax) * tubeH;
    const cx = P + slot * (i + 0.5);
    const hot = i === best;
    const liquid = at("grow", `<rect x="${n2(cx - bw / 2)}" y="${n2(tubeTop + tubeH - h)}" width="${bw}" height="${n2(h)}" fill="${hot ? blue : milk}"/>`, 0.95 + i * 0.05);
    b += tube(c, cx - bw / 2, tubeTop, bw, tubeH, liquid, { backOpacity: 0.2, edgeOpacity: hot ? 0.9 : 0.4 });
    letters += caption(DAYS[i][0], cx, ch - P + 2, C.fg, { anchor: "middle" });
    if (hot) b += at("pop", caption(fmt(v), cx, tubeTop - 6, C.fg, { anchor: "middle" }), 1.45);
  });
  b += at("fade", letters, 0.9);

  const decor = pinstripe(c, cw, ch, "#fff", 0.12) + deco(flare(c, rcx + 43, rcy - 42, 17), "spin", 0.9, "twinkle") + rim(c, cw, ch);

  return {
    h: H,
    body: b,
    decor,
    bg: plastic(c, C),
    stroke: PAL.ink,
    title:
      `Longest streak ${k.longestStreak} ${days(k.longestStreak)}, current streak ${k.currentStreak} ${days(k.currentStreak)}, ` +
      `${s.activeDays} active days in the last year, busiest on ${DAYS[best]}s`,
    defs: c.defs(), // last: everything above may still add to it
  };
}
