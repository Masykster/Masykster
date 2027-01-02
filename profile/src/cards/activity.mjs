// Loud half card at dusk: the longest streak with its afterimages running off to the vanishing
// point, a targeting ring of active days, a tag for the running streak, a full-year heatmap as the lit
// windows of a megabuilding, and the weekday rhythm as the towers in front of it.
import { LOUD, PAL, TRAIL } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, at, ring } from "../render/motion.mjs";
import { n2, rng } from "../render/shapes.mjs";
import { reticle } from "../render/ink.mjs";
import { flyer, glow, halo, ramp, skyline, streak, tube } from "../render/scene.mjs";
import { fmt, fmtDay } from "../stats/derive.mjs";
import { caption, tag } from "./kit.mjs";

const C = LOUD.activity;
const W = 450;
const H = 676;
const P = 30;
const HEAT = ["#281A3A", "#7A3C12", "#C96A0A", "#FFB300", PAL.yellow]; // window light per contribution level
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

// ---------- the view: sun going down behind a megabuilding

function dusk(c, cw, ch, roofY) {
  const sx = cw * 0.64;
  const sy = roofY - 30;
  const rays = [-62, -48, -33, -20, 14, 27, 41, 58].map((deg, i) => {
    const a = ((deg - 90) * Math.PI) / 180;
    const spread = 0.022 + (i % 3) * 0.012;
    const far = 420;
    return `M${n2(sx)} ${n2(sy)}L${n2(sx + far * Math.cos(a - spread))} ${n2(sy + far * Math.sin(a - spread))}L${n2(sx + far * Math.cos(a + spread))} ${n2(sy + far * Math.sin(a + spread))}Z`;
  });
  return [
    `<rect width="${cw}" height="${ch}" fill="${ramp(c, [[0, "#120730"], [0.14, "#2C0C56"], [0.28, "#6E1569"], [0.38, "#C62C6E"], [0.45, "#FF7449"], [0.5, "#FFC56E"], [0.56, "#8C2A6A"], [0.66, "#250C40"]], [0, 0, 0, ch])}"/>`,
    `<path d="${rays.join("")}" fill="${halo(c, [[0, "#FFD27A", 0.5], [1, "#FFD27A", 0]], [sx, sy, 330])}"/>`,
    glow(c, sx, sy, 250, 190, "#FFB45E", 0.9),
    `<circle cx="${n2(sx)}" cy="${n2(sy)}" r="58" fill="${ramp(c, [[0, "#FFFBE0"], [0.5, "#FFE08A"], [1, "#FF7A4A"]])}"/>`,
    streak(-30, roofY - 104, 240, 13, "#3E1064", 0.85), streak(210, roofY - 84, 260, 11, "#7A1A6C", 0.85), streak(60, roofY - 66, 210, 9, "#A3246E", 0.8), streak(230, roofY - 44, 230, 8, "#FF9A5A", 0.75), streak(-40, roofY - 48, 200, 9, "#D23A6C", 0.8),
    skyline(c, "dusk-3", -10, cw + 10, roofY + 34, { n: 17, min: 46, max: 124, color: "#C43A6E", haze: "#FFAE6A", windows: "#FFE7A8", lit: 0.12 }),
    skyline(c, "dusk-2", -10, cw + 10, roofY + 40, { n: 12, min: 36, max: 92, color: "#7A1E66", haze: "#F0685A", windows: "#FFD98F", lit: 0.2, rim: "#FF9A6A" }),
    flyer(c, sx + 22, sy - 26, 0.55, { body: "#2A0A3E", glass: "#FFB45E" }),
  ].join("");
}

/** The megabuilding: everything on its roof stands dark against the sun. */
function rooftop(x, w, y) {
  const d = [
    `M${x + 18} ${y}v-16h70v-12h40v28Z`, `M${x + 34} ${y - 14}v-30h2.6v30ZM${x + 30} ${y - 34}h11v2h-11ZM${x + 31} ${y - 28}h9v2h-9Z`,
    `M${x + 104} ${y - 27}l8-20 2 0 8 20Z`, `M${x + 150} ${y}v-9h30v9ZM${x + 154} ${y - 8}v-11h9v11ZM${x + 167} ${y - 8}v-8h9v8Z`,
    `M${x + 206} ${y}v-24l9-8h34v32ZM${x + 222} ${y - 31}v-34h2.4v34ZM${x + 238} ${y - 31}v-20h2v20Z`,
    `M${x + 272} ${y}v-12h22v12ZM${x + 283} ${y - 11}a12 12 0 0 1 11-17l-1 3a9 9 0 0 0-7 14Z`,
    `M${x + 318} ${y}v-20h58v20ZM${x + 326} ${y - 19}v-14h18v14ZM${x + 352} ${y - 19}v-26h2.4v26ZM${x + 360} ${y - 19}v-17h2v17Z`,
  ].join("");
  const lamp = (px, py) => `<path class="pulse" style="animation-delay:2s" d="M${px - 2} ${py - 2}h4v4h-4Z" fill="#FF3B57"/><path d="M${px - 2} ${py - 2}h4v4h-4Z" fill="#FF6A7E"/>`;
  return `<path d="${d}" fill="#170A30"/>` + lamp(x + 223, y - 66) + lamp(x + 353, y - 46);
}

/** One weekday as a tower. Its roof is exactly at the value; mast and lights are only dressing. */
function tower(c, x, top, w, base, hot, seed) {
  const rand = rng(`tower${seed}`);
  const body = hot ? ramp(c, [[0, "#FCEE0A"], [1, "#E08A00"]]) : ramp(c, [[0, "#2A1456"], [1, "#12082A"]]);
  let lit = "";
  let off = "";
  for (let y = top + 7; y < base - 5; y += 6.2)
    for (let px = x + 4; px < x + w - 5; px += 5.4) {
      const cell = `M${n2(px)} ${n2(y)}h3.2v3.4h-3.2Z`;
      if (rand() < 0.42) lit += cell;
      else off += cell;
    }
  return (
    (hot ? "" : `<path d="M${n2(x + w * 0.62)} ${n2(top + 1)}v-11h1.6v11Z" fill="#FF7A5C"/>`) +
    `<path d="M${n2(x)} ${base}V${n2(top)}H${n2(x + w)}V${base}Z" fill="${body}"/>` +
    `<path d="${off}" fill="${hot ? "#7A4300" : "#050212"}" opacity=".45"/><path d="${lit}" fill="${hot ? "#3A1C00" : "#FF8FB4"}" opacity="${hot ? 0.85 : 0.9}"/>` +
    `<path d="M${n2(x)} ${base}V${n2(top)}H${n2(x + w)}" fill="none" stroke="${hot ? "#FFFBC2" : "#FF7A5C"}" stroke-width="1.6"/>`
  );
}

function draw(s) {
  const { cw, ch } = inner(W, H);
  const c = canvas("activity");
  const m = motion();
  const k = s.contrib;
  let b = "";

  // The running-streak tag needs the right half of this line, so the label shortens to fit.
  b += m.rise(caption(k.currentStreak > 0 ? "streaks" : "streaks · last 12 months", P + 4, P + 10, C.accent));
  if (k.currentStreak > 0) {
    const st = tag(`${k.currentStreak}-day streak running`, { led: PAL.mint, h: 32 });
    b += m.pop(st.markup, { x: cw - 20 - st.w, y: 18, extra: 0.3 });
  }

  // Longest streak. Like the logo in the hero, every digit drags its last moments behind it,
  // here shrinking towards a vanishing point on the right.
  const bigY = P + 148;
  const longest = fmt(k.longestStreak);
  const size = fitSize("display", longest, 184, 215);
  const num = c.id("num");
  const numY = longest.includes(",") ? bigY - 9 : bigY; // a thousands comma hangs below the line
  c.def(text("display", longest, P - 4, numY, size, { id: num }));
  const [vx, vy] = [cw + 30, bigY - 92];
  let trail = "";
  for (let i = TRAIL.length; i >= 1; i--) {
    const z = 0.9 ** i;
    trail +=
      `<g class="echo" style="animation-delay:${n2(0.45 + i * 0.05)}s"><use href="#${num}" transform="translate(${n2(vx * (1 - z))} ${n2(vy * (1 - z))}) scale(${n2(z)})" fill="${TRAIL[i - 1]}" fill-opacity="${n2(0.92 - i * 0.09)}" stroke="#1B0A3A" stroke-width="2.5"/></g>`;
  }
  const lean = `translate(${n2(bigY * Math.tan((9 * Math.PI) / 180))} 0) skewX(-9)`;
  b += `<g transform="${lean}">${trail}${m.rise(`<use href="#${num}" x="5" y="5" fill="#1B0A3A"/><use href="#${num}" fill="${PAL.paper}"/>`)}</g>`;
  b += m.rise(text("textBold", `${days(k.longestStreak).toUpperCase()} IN A ROW.`, P, bigY + 33, 29, { fill: C.fg }));
  const ongoing = k.longestEnd && k.currentStreak === k.longestStreak;
  b += m.rise(caption(ongoing ? "longest streak, still going" : `longest streak, ended ${fmtDay(k.longestEnd)}`, P, bigY + 53, C.fg, { size: 15 }));

  // Active days in the last year, on a targeting ring.
  const rcx = cw - P - 46;
  const rcy = bigY - 62;
  const pct = s.activeDays / 365;
  b += m.pop(glow(c, rcx, rcy, 86, 86, "#12061F", 0.95) + `<circle cx="${rcx}" cy="${rcy}" r="46" fill="#12061F" fill-opacity=".88"/>` + reticle(rcx, rcy, 46, PAL.cyan, 1.8));
  b += ring(rcx, rcy, 34, pct, { color: PAL.yellow, track: "#4A2A78", sw: 8, delay: 0.5 });
  b += at("pop", text("display", `${Math.round(pct * 100)}%`, rcx, rcy + 7.5, 22, { fill: PAL.paper, anchor: "middle" }), 0.9);
  b += m.rise(caption(`${fmt(s.activeDays)} days active`, rcx, rcy + 70, C.fg, { size: 14.5, anchor: "middle" }));

  // Heatmap: the lit windows of the megabuilding, 53 weeks across, Sunday on top. Each column
  // switches on a beat after the one before.
  const bx = P - 16;
  const bwid = cw - 2 * bx;
  const top = bigY + 130;
  const hTop = top + 25;
  // 371 cells: one shape in <defs>, reused with <use>, keeps this well inside the size budget.
  const cg = 1.5;
  const pitch = (cw - 2 * P + cg) / s.grid.length;
  const gy = hTop + 12;
  const hBottom = gy + 7 * pitch;
  const facade =
    `<path d="M${bx} ${ch}V${top}H${bx + bwid}V${ch}Z" fill="${ramp(c, [[0, "#1B0C38"], [0.45, "#150929"], [1, "#3A1040"]])}"/>` +
    // pilasters, floor bands and the neon that outlines the block
    `<path d="M${bx + 7} ${top + 6}V${ch}M${bx + bwid - 7} ${top + 6}V${ch}" stroke="#3B1D66" stroke-width="5"/>` +
    `<path d="M${bx} ${n2(hBottom + 23)}h${bwid}M${bx} ${n2(hBottom + 27)}h${bwid}" stroke="#3B1D66" stroke-width="1.6"/>` +
    tube(`M${bx} ${ch}V${top}H${bx + bwid}V${ch}`, "#FF4F8B", 1.6, "#FFD3E2");
  b += m.rise(caption("last 12 months", P, hTop, PAL.cyan, { size: 14.5 }));
  const more = measure("textBold", "more", 14.5);
  const lx = cw - P - more - 6 - 5 * 12;
  b += m.rise(
    caption("less", lx - 6, hTop, PAL.cyan, { size: 14.5, anchor: "end" }) +
      HEAT.map((f, i) => `<rect x="${n2(lx + i * 12)}" y="${n2(hTop - 9)}" width="9" height="9" fill="${f}"/>`).join("") +
      caption("more", cw - P, hTop, PAL.cyan, { size: 14.5, anchor: "end" }),
  );
  const cell = c.id("cell");
  c.def(`<rect id="${cell}" width="${n2(pitch - cg)}" height="${n2(pitch - cg)}"/>`);
  let heat = "";
  s.grid.forEach((col, ci) => {
    let cells = "";
    let halos = "";
    col.forEach((d, ri) => {
      if (!d) return;
      const [px, py] = [P + ci * pitch, gy + ri * pitch];
      if (d.level === 4) halos += glow(c, px + 3, py + 3, 9, 9, PAL.yellow, 0.7);
      cells += `<use href="#${cell}" x="${n2(px)}" y="${n2(py)}" fill="${HEAT[d.level]}"/>`;
    });
    if (cells) heat += at("pop", halos + cells, 0.5 + ci * 0.012);
  });
  b += heat;

  // Month initials under the column where each month begins (the first column is skipped so a
  // partial month never crowds the next label).
  let months = "";
  let prevMonth = s.grid[0]?.[0]?.date.slice(5, 7);
  s.grid.forEach((col, ci) => {
    const mo = col[0]?.date.slice(5, 7);
    if (ci > 0 && mo && mo !== prevMonth) months += caption("JFMAMJJASOND"[Number(mo) - 1], P + ci * pitch, hBottom + 15, PAL.cyan, { size: 13.5 });
    prevMonth = mo ?? prevMonth;
  });
  b += m.fade(months);

  // Weekday rhythm, Sunday first: seven towers, as tall as their totals. The busiest is lit up.
  const wTop = hBottom + 46;
  const best = s.weekday.indexOf(Math.max(...s.weekday));
  b += m.rise(caption("weekday rhythm", P, wTop, C.sub, { size: 15 }) + caption(`busiest: ${DAYS[best]}`, cw - P, wTop, PAL.yellow, { size: 15, anchor: "end" }));
  const street = ch - 38;
  const roof = wTop + 32;
  const slot = (cw - 2 * P) / 7;
  const bw = 40;
  const wmax = Math.max(1, ...s.weekday);
  let letters = "";
  let towers = "";
  s.weekday.forEach((v, i) => {
    const h = Math.max(4, (v / wmax) * (street - roof));
    const cx = P + slot * (i + 0.5);
    const hot = i === best;
    if (hot) towers += glow(c, cx, street - h / 2, 52, h * 0.75, PAL.yellow, 0.55);
    towers += at("grow", tower(c, cx - bw / 2, street - h, bw, street, hot, i), 0.9 + i * 0.05);
    letters += caption(DAYS[i][0], cx, ch - 17, hot ? PAL.yellow : C.fg, { size: 16, anchor: "middle" });
    if (hot) towers += at("pop", caption(fmt(v), cx, street - h - 7, PAL.yellow, { size: 17, anchor: "middle" }), 1.4);
  });
  b += towers + at("fade", letters, 0.9);

  const decor =
    dusk(c, cw, ch, top) + rooftop(bx, bwid, top) + facade +
    glow(c, cw / 2, street + 6, cw * 0.72, 110, "#FF4F7A", 0.6) +
    `<rect y="${street}" width="${cw}" height="${ch - street}" fill="#0D0520"/><rect y="${street}" width="${cw}" height="2" fill="#FF7A5C"/>`;

  return {
    h: H,
    body: b,
    decor,
    bg: C.bg,
    stroke: PAL.ink,
    cut: { tl: 30, br: 30 },
    title:
      `Longest streak ${k.longestStreak} ${days(k.longestStreak)}, current streak ${k.currentStreak} ${days(k.currentStreak)}, ` +
      `${s.activeDays} active days in the last year, busiest on ${DAYS[best]}s`,
    defs: c.defs(), // last: everything above may still add to it
  };
}
