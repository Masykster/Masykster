// Loud half card in ink, red and yellow, after the game's interface: a cut-in stare, all-time
// contributions on an odometer (private work included, shown as one anonymous total next to the
// public part), twelve monthly bars, and six counters (commits, PRs and repos are public only, and
// labelled so). Same in light and dark.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, at, rollNumber } from "../render/motion.mjs";
import { cut, cutPath, n2 } from "../render/shapes.mjs";
import { leaningNumber, plate } from "../render/ink.mjs";
import { glow, halo, ramp } from "../render/scene.mjs";
import { stare } from "../render/stare.mjs";
import { fmt } from "../stats/derive.mjs";
import { caption, arrowBadge } from "./kit.mjs";

const C = LOUD.stats;
const W = 450;
const H = 676;
const P = 30;
const MONTH = "JFMAMJJASOND";
export const SLOT_FILL = "#240A1C"; // behind the counters; the tests check the text on it

export function tiles({ profile, stats }) {
  return [
    {
      key: "stats",
      slot: "half",
      group: "stats",
      href: `https://github.com/${profile.handle}`,
      alt:
        `${fmt(stats.contrib.allTime)} contributions on GitHub` +
        (stats.split.private > 0 ? `, ${fmt(stats.split.private)} of them private (counts only)` : "") +
        `, ${fmt(stats.contrib.last12)} in the last 12 months`,
      draw: () => draw(stats),
    },
  ];
}

function draw(s) {
  const { cw, ch } = inner(W, H);
  const c = canvas("stats");
  const m = motion();
  let b = "";

  // Cut-in: a stare across the top of the card. The implant locks on, and a leader runs from its
  // reticle down to the number it has just read.
  const sh = 160;
  const frame = `M0 0H${cw}V${sh - 26}L0 ${sh}Z`;
  const clip = c.id("stare");
  c.def(`<clipPath id="${clip}"><path d="${frame}"/></clipPath>`);
  const [ex, ey] = [246, 86];
  const lx = ex + 72;
  const bigY = sh + 116;
  const total = fmt(s.contrib.allTime);
  const size = fitSize("display", total, 116, cw - 2 * P - 12);
  const numR = P + measure("display", total, size) + size * 0.14; // right edge, lean and shadow included
  const cutIn =
    `<g clip-path="url(#${clip})"><g transform="scale(.25)">${stare(c)}</g></g>` +
    `<path d="M0 ${sh}L${cw} ${sh - 26}" stroke="${PAL.red}" stroke-width="3"/>` +
    glow(c, cw * 0.5, sh - 8, cw * 0.6, 26, PAL.red, 0.5);
  const lock =
    `<g fill="none" stroke="${PAL.cyan}">` +
    `<circle cx="${ex}" cy="${ey}" r="43" stroke-width="1.4" stroke-dasharray="40 27.5"/>` +
    `<path d="M${ex - 58} ${ey - 34}v-14h14M${ex + 58} ${ey - 34}v-14h-14M${ex - 58} ${ey + 34}v14h14M${ex + 58} ${ey + 34}v14h-14" stroke-width="2"/>` +
    // it points at the side of the number, or at its top once the number has grown past it
    (numR < lx - 24
      ? `<path d="M${ex + 58} ${ey + 48}l14 24V${bigY - 42}H${n2(numR + 8)}" stroke-width="1.4"/></g><path d="M${n2(numR + 4)} ${bigY - 42}l7-4.5v9Z" fill="${PAL.cyan}"/>`
      : `<path d="M${ex + 58} ${ey + 48}l14 24V${n2(bigY - size * 0.72 - 9)}" stroke-width="1.4"/></g><path d="M${lx} ${n2(bigY - size * 0.72 - 4)}l-4.5-7h9Z" fill="${PAL.cyan}"/>`);
  b += at("pop", lock, 0.7);

  b += m.rise(caption(`github · since ${s.user.createdAt.slice(0, 4)}`, P, sh + 24, C.accent));
  b += m.pop(arrowBadge({ fill: PAL.yellow, color: PAL.ink }), { x: cw - P - 34, y: sh - 4 });

  // Headline number on an odometer.
  b += m.rise(leaningNumber(c, P - 2, bigY, total, { size, fill: PAL.yellow, shadow: "#4A0F2A", delay: 0.3 }));
  b += m.rise(text("textBold", "CONTRIBUTIONS, ALL TIME", P, bigY + 35, 21, { fill: C.fg }));
  b += m.rise(caption(`+${fmt(s.contrib.last12)} in the last 12 months`, P, bigY + 55, C.accent));

  // The headline already includes private work (GitHub reports it as anonymous counts), so say so:
  // one bar split into private and public, with the two numbers underneath. Skipped when nothing is
  // private, and the chart below then takes the room back.
  const { private: priv, public: pub } = s.split;
  const hasSplit = priv > 0;
  if (hasSplit) {
    const barY = bigY + 67;
    const barH = 10;
    const barW = cw - 2 * P;
    const wPriv = (priv / (priv + pub)) * barW;
    const bar = c.id("split");
    c.def(`<clipPath id="${bar}"><path d="${cutPath(P, barY, barW, barH, { tl: 5, br: 5 })}"/></clipPath>`);
    b +=
      glow(c, P + wPriv / 2, barY + 5, wPriv * 0.6, 20, PAL.yellow, 0.28) +
      `<g clip-path="url(#${bar})">` +
      at("sweep", `<rect x="${P}" y="${barY}" width="${n2(Math.max(2, wPriv - (pub ? 3 : 0)))}" height="${barH}" fill="${PAL.yellow}"/>`, 0.5) +
      (pub ? at("sweep", `<rect x="${n2(P + wPriv)}" y="${barY}" width="${n2(barW - wPriv)}" height="${barH}" fill="${PAL.cyan}"/>`, 0.62) : "") +
      `</g>`;
    const ly = barY + barH + 18;
    const key = (x, color) => `<path d="M${n2(x)} ${ly - 5}l5-5 5 5-5 5Z" fill="${color}"/>`;
    const privLabel = `${fmt(priv)} private`;
    const pubX = P + 16 + measure("textBold", privLabel, 14) + 18;
    b += m.rise(
      key(P, PAL.yellow) +
        caption(privLabel, P + 16, ly, C.fg, { size: 14 }) +
        key(pubX, PAL.cyan) +
        caption(`${fmt(pub)} public`, pubX + 16, ly, C.fg, { size: 14 }) +
        caption("counts only", cw - P, ly, C.sub, { size: 14, anchor: "end" }),
      { extra: 0.2 },
    );
  }

  // Twelve months of contributions as columns of light. The busiest month is yellow and labelled.
  const months = s.monthly;
  const chartTop = bigY + (hasSplit ? 129 : 92);
  const chartH = hasSplit ? 66 : 104;
  const base = chartTop + chartH;
  const gap = 7;
  const bw = (cw - 2 * P - gap * 11) / 12;
  const max = Math.max(1, ...months.map((mo) => mo.count));
  const peak = months.findIndex((mo) => mo.count === max);
  const beam = (color) => ramp(c, [[0, color], [1, color, 0.28]]);
  let grid = "";
  for (let i = 0; i <= 3; i++) grid += `M${P} ${n2(base - (chartH * i) / 3)}H${cw - P}`;
  let letters = "";
  let bars = "";
  months.forEach((mo, i) => {
    const h = Math.max(3, (mo.count / max) * chartH);
    const x = P + i * (bw + gap);
    const hot = i === peak && mo.count > 0;
    const color = hot ? PAL.yellow : PAL.cyan;
    if (hot) bars += glow(c, x + bw / 2, base - h / 2, 34, h * 0.75, PAL.yellow, 0.5);
    bars += at("grow", cut(x, base - h, bw, h, { tr: Math.min(7, h / 2) }, { fill: beam(color) }), 0.45 + i * 0.04);
    letters += caption(MONTH[Number(mo.month.slice(5, 7)) - 1], x + bw / 2, base + 17, hot ? PAL.yellow : C.sub, { size: 14, anchor: "middle" });
    if (hot) bars += at("pop", caption(fmt(mo.count), x + bw / 2, base - h - 6, PAL.yellow, { anchor: "middle" }), 1);
  });
  b += `<path d="${grid}" stroke="${PAL.red}" stroke-opacity=".22"/>` + bars + `<path d="M${P} ${n2(base + 1)}H${cw - P}" stroke="${PAL.red}" stroke-width="2"/>` + at("fade", letters, 0.4);

  // Six counters in interface panels, each on its own odometer.
  const cells = [
    [s.contrib.publicCommits, "public commits"],
    [s.contrib.publicPRs, "public PRs"],
    [s.user.publicRepos, "public repos"],
    [s.user.followers, "followers"],
    [s.activeDays, "active days"],
    [s.bestDay.count, "best day"],
  ];
  const gridTop = base + 30;
  const g = 8;
  const tw = (cw - 2 * P - 2 * g) / 3;
  const th = (ch - P - gridTop - g) / 2;
  cells.forEach(([value, label], i) => {
    const tx = P + (i % 3) * (tw + g);
    const ty = gridTop + Math.floor(i / 3) * (th + g);
    const delay = 0.7 + i * 0.06;
    b += at(
      "rise",
      plate(c, tx, ty, tw, th, { top: SLOT_FILL }) +
        rollNumber(c, tx + 14, ty + th / 2 + 2, fmt(value), { size: fitSize("display", fmt(value), 32, tw - 26), fill: C.fg, delay: delay + 0.1, stagger: 0.06 }) +
        caption(label, tx + 14, ty + th - 11, C.sub),
      delay,
    );
  });

  const decor =
    `<rect width="${cw}" height="${ch}" fill="${halo(c, [[0, "#7A0F35", 0.75], [1, "#7A0F35", 0]], [cw * 0.9, ch + 20, 420])}"/>` +
    `<rect width="${cw}" height="${ch}" fill="${halo(c, [[0, "#0E5A66", 0.5], [1, "#0E5A66", 0]], [0, sh + 120, 300])}"/>` +
    text("jp", "貢献", cw + 6, bigY + 34, 128, { fill: "#FF3B57", anchor: "end", opacity: 0.11 }) +
    cutIn;

  return {
    h: H,
    body: b,
    decor,
    bg: C.bg,
    stroke: PAL.red,
    cut: { tr: 30, bl: 30 },
    title:
      `${fmt(s.contrib.allTime)} contributions since joining GitHub` +
      (hasSplit ? `, ${fmt(priv)} of them private (counts only) and ${fmt(pub)} public` : "") +
      `; ${fmt(s.contrib.last12)} in the last 12 months. ` +
      cells.map(([v, l]) => `${fmt(v)} ${l}`).join(", "),
    defs: c.defs(), // last: everything above may still add to it
  };
}
