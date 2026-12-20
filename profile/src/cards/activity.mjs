// Loud half card in butter: the longest streak on an odometer, a ring of active days, a sticker for
// the running streak, a full-year heatmap that pops in column by column, and the weekday rhythm.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, at, place, ring, rollNumber } from "../render/motion.mjs";
import { shape, sq, n2 } from "../render/shapes.mjs";
import { fmt, fmtDay } from "../stats/derive.mjs";
import { caption } from "./kit.mjs";

const C = LOUD.activity;
const W = 450;
const H = 560;
const P = 30;
const HEAT = [0.08, 0.3, 0.52, 0.76, 1]; // ink opacity per contribution level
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

function sticker(label) {
  const size = 12.5;
  const w = measure("textSemi", label, size) + 44;
  const h = 32;
  const body =
    sq(0, 0, w, h, { r: "pill", fill: C.fg }) +
    `<circle cx="18" cy="16" r="4.5" fill="${PAL.orange}"/>` +
    `<circle class="pulse" style="animation-delay:1.6s" cx="18" cy="16" r="4.5" fill="${PAL.orange}"/>` +
    text("textSemi", label, 31, h / 2 + size * 0.36, size, { fill: C.bg });
  return { w, h, body };
}

function draw(s) {
  const { cw, ch } = inner(W, H);
  const c = canvas("activity");
  const m = motion();
  const k = s.contrib;
  let b = "";

  b += m.rise(caption("streaks · last 12 months", P, P + 12, C.fg));
  if (k.currentStreak > 0) {
    const st = sticker(`${k.currentStreak}-${days(k.currentStreak).replace(/s$/, "")} streak running`);
    // outer: position, middle: spin entrance, inner: a slight tilt
    b += place(cw - P - st.w + 4, P - 12, at("spin", `<g transform="rotate(-5 ${n2(st.w / 2)} ${st.h / 2})">${st.body}</g>`, 0.55));
  }

  // Longest streak on an odometer.
  const bigY = P + 116;
  b += m.rise(rollNumber(c, P - 4, bigY, fmt(k.longestStreak), { size: 108, fill: C.fg, delay: 0.3 }));
  b += m.rise(text("displaySemi", `${days(k.longestStreak)} in a row.`, P, bigY + 34, 22, { fill: C.fg }));
  const ongoing = k.longestEnd && k.currentStreak === k.longestStreak;
  b += m.rise(caption(ongoing ? "longest streak, still going" : `longest streak, ended ${fmtDay(k.longestEnd)}`, P, bigY + 58, C.sub));

  // Active days in the last year as a ring that draws itself on.
  const rcx = cw - P - 54;
  const rcy = bigY - 22;
  const rr = 44;
  const pct = s.activeDays / 365;
  b += ring(rcx, rcy, rr, pct, { color: C.fg, track: C.fg, trackOpacity: 0.13, sw: 11, delay: 0.5 });
  b += at("pop", text("display", `${Math.round(pct * 100)}%`, rcx, rcy + 8, 23, { fill: C.fg, anchor: "middle" }), 0.9);
  const activeLabel = `${fmt(s.activeDays)} days active`;
  b += m.rise(caption(activeLabel, rcx, rcy + rr + 26, C.sub, { size: fitSize("mono", activeLabel, 11.5, 2 * (cw - P - rcx)), anchor: "middle" }));

  // Heatmap: 53 weeks, Sunday on top. Each column pops in a beat after the one before.
  const hTop = bigY + 104;
  b += m.rise(caption("last 12 months", P, hTop, C.sub, { size: 11 }));
  const lx = cw - P - 5 * 13 - 30;
  b += m.rise(
    caption("less", lx - 6, hTop, C.sub, { size: 11, anchor: "end" }) +
      HEAT.map((o, i) => sq(lx + i * 13, hTop - 9, 9, 9, { r: 2.5, fill: C.fg, opacity: o })).join("") +
      caption("more", lx + 5 * 13 + 2, hTop, C.sub, { size: 11 }),
  );
  // 371 cells: one shape in <defs>, reused with <use>, keeps this well inside the size budget.
  const gap = 1.6;
  const pitch = (cw - 2 * P + gap) / s.grid.length;
  const cell = c.id("cell");
  c.def(`<rect id="${cell}" width="${n2(pitch - gap)}" height="${n2(pitch - gap)}" rx="1.4"/>`);
  const gy = hTop + 12;
  let heat = "";
  s.grid.forEach((col, ci) => {
    let cells = "";
    col.forEach((d, ri) => {
      if (d) cells += `<use href="#${cell}" x="${n2(P + ci * pitch)}" y="${n2(gy + ri * pitch)}" fill-opacity="${HEAT[d.level]}"/>`;
    });
    if (cells) heat += at("pop", cells, 0.5 + ci * 0.014);
  });
  b += `<g fill="${C.fg}">${heat}</g>`;

  // Month initials under the column where each month begins (the first column is skipped so a
  // partial month never crowds the next label).
  const hBottom = gy + 7 * pitch;
  let months = "";
  let prevMonth = s.grid[0]?.[0]?.date.slice(5, 7);
  s.grid.forEach((col, ci) => {
    const mo = col[0]?.date.slice(5, 7);
    if (ci > 0 && mo && mo !== prevMonth) months += text("mono", "JFMAMJJASOND"[Number(mo) - 1], P + ci * pitch, hBottom + 15, 10, { fill: C.sub });
    prevMonth = mo ?? prevMonth;
  });
  b += m.fade(months);

  // Weekday rhythm, Sunday first: slim capsules, the busiest weekday solid with its total on top.
  const wTop = hBottom + 54;
  const best = s.weekday.indexOf(Math.max(...s.weekday));
  b += m.rise(caption("weekday rhythm", P, wTop, C.sub, { size: 11 }) + caption(`busiest: ${DAYS[best]}`, cw - P, wTop, C.fg, { size: 11, anchor: "end" }));
  const barsTop = wTop + 32;
  const barsH = ch - P - 20 - barsTop;
  const slot = (cw - 2 * P) / 7;
  const bw = 30;
  const wmax = Math.max(1, ...s.weekday);
  let letters = "";
  s.weekday.forEach((v, i) => {
    const h = Math.max(bw / 2, (v / wmax) * barsH);
    const cx = P + slot * (i + 0.5);
    b += at("grow", sq(cx - bw / 2, barsTop + barsH - h, bw, h, { r: "pill", fill: C.fg, opacity: i === best ? 1 : 0.16 }), 0.95 + i * 0.05);
    letters += text("mono", DAYS[i][0], cx, ch - P, 11, { fill: i === best ? C.fg : C.sub, anchor: "middle" });
    if (i === best) b += at("pop", text("monoBold", fmt(v), cx, barsTop + barsH - h - 9, 11.5, { fill: C.fg, anchor: "middle" }), 1.45);
  });
  b += at("fade", letters, 0.9);

  const decor = shape.grain(c, cw, ch, 0.09, 5);

  return {
    h: H,
    body: b,
    decor,
    defs: c.defs(),
    bg: C.bg,
    title:
      `Longest streak ${k.longestStreak} ${days(k.longestStreak)}, current streak ${k.currentStreak} ${days(k.currentStreak)}, ` +
      `${s.activeDays} active days in the last year, busiest on ${DAYS[best]}s`,
  };
}
