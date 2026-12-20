// Loud full card in plum: the top language set large with its share on an odometer, a stacked bar
// whose segments sweep in one after another, and a legend that wraps when it has to.
// Segments use the card palette rather than GitHub's language colours, so they read on plum.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco, at, rollNumber } from "../render/motion.mjs";
import { shape, sq, squirclePath, n2 } from "../render/shapes.mjs";
import { caption } from "./kit.mjs";

const C = LOUD.languages;
const W = 900;
const P = 36;
const SWATCH = [PAL.butter, PAL.orange, PAL.mint, PAL.sky, PAL.rose, PAL.paper];
const OTHER = "#A58BBF";

export function tiles({ profile, stats }) {
  const top = stats.languages[0];
  return [
    {
      key: "languages",
      slot: "full",
      group: "languages",
      href: `https://github.com/${profile.handle}?tab=repositories`,
      alt: top ? `Top language: ${top.name}, ${top.pct}%` : "Languages",
      draw: () => draw(stats.languages, profile),
    },
  ];
}

const COLS = 4; // legend grid
const ROW = 30;

function draw(langs, profile) {
  const c = canvas("languages");
  const m = motion();
  const cw = W - 16;
  const colour = (l, i) => (l.name === "Other" ? OTHER : SWATCH[i % SWATCH.length]);

  const colW = (cw - 2 * P) / COLS;
  const legendTop = 232;
  const H = legendTop + (Math.max(1, Math.ceil(langs.length / COLS)) - 1) * ROW + P + 8 + 16;
  const { ch } = inner(W, H);

  const excluded = profile.languages.exclude;
  const note = excluded.length ? `, ${excluded.map((n) => n.toLowerCase()).join(" and ")} left out` : "";
  let b = m.rise(caption(`languages · public repos by code size${note}`, P, P + 12, C.accent));

  const top = langs[0];
  if (top) {
    const size = fitSize("display", top.name, 96, 430);
    const y = P + 112;
    b += m.rise(text("display", top.name, P - 4, y, size, { fill: C.fg }));
    b += m.rise(rollNumber(c, P + measure("display", top.name, size) + 16, y, `${top.pct}%`, { size: 46, fill: C.accent, delay: 0.35 }));
    b += m.rise(caption("top language", P + measure("display", top.name, size) + 18, y - 52, C.sub, { size: 11.5 }));
  }

  // Stacked bar clipped to one capsule; segments sweep in one after another.
  const barY = 172;
  const barH = 22;
  const barW = cw - 2 * P;
  const clip = c.id("bar");
  c.def(`<clipPath id="${clip}"><path d="${squirclePath(P, barY, barW, barH, barH / 2)}"/></clipPath>`);
  let x = P;
  let segs = at("fade", sq(P, barY, barW, barH, { r: "pill", fill: C.fg, opacity: 0.1 }), 0.3);
  langs.forEach((l, i) => {
    const w = (l.pct / 100) * barW;
    const last = i === langs.length - 1;
    segs += at("sweep", `<rect x="${n2(x)}" y="${barY}" width="${n2(Math.max(2, w - (last ? 0 : 3)))}" height="${barH}" fill="${colour(l, i)}"/>`, 0.45 + i * 0.12);
    x += w;
  });
  b += `<g clip-path="url(#${clip})">${segs}</g>`;

  langs.forEach((l, i) => {
    const lx = P + (i % COLS) * colW;
    const ly = legendTop + Math.floor(i / COLS) * ROW;
    const pct = `${l.pct}%`;
    const size = fitSize("textSemi", l.name, 15, colW - 20 - 8 - measure("mono", pct, 12) - 14);
    b += at(
      "rise",
      `<circle cx="${n2(lx + 6)}" cy="${ly - 5}" r="6" fill="${colour(l, i)}"/>` +
        text("textSemi", l.name, lx + 20, ly, size, { fill: C.fg }) +
        text("mono", pct, lx + 20 + measure("textSemi", l.name, size) + 8, ly, 12, { fill: C.sub }),
      0.6 + i * 0.06,
    );
  });

  const decor =
    deco(shape.disc(cw - 70, 4, 74, PAL.butter), "pop", 0.15, "float") +
    shape.rings(cw - 70, 4, 92, PAL.paper, { n: 2, gap: 16, sw: 1.3, opacity: 0.25, draw: 0.55 }) +
    deco(shape.block(cw - 232, 62, 46, 16, PAL.rose, 14), "spin", 0.35, "float2") +
    deco(shape.sparkle(cw - 158, 128, 13, PAL.paper), "spin", 0.7, "twirl") +
    deco(shape.dots(cw - 336, 38, 5, 3, 13, PAL.paper, 1.7, 0.3), "fade", 0.4) +
    shape.grain(c, cw, ch, 0.07, 3);

  return {
    h: H,
    body: b,
    decor,
    defs: c.defs(),
    bg: C.bg,
    title: `Languages across public repos by code size: ${langs.map((l) => `${l.name} ${l.pct}%`).join(", ")}`,
  };
}
