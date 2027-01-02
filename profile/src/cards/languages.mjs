// Loud full card in Grape: the top language in chrome with its share on an odometer, a glass tube
// whose segments sweep in one after another, and a legend that wraps when it has to.
// Segments use the card palette rather than GitHub's language colours, so they read on grape.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco, at, rollNumber } from "../render/motion.mjs";
import { shape, n2 } from "../render/shapes.mjs";
import { plastic, pinstripe, rim, metalText, metalDigits, tube, orb, cd, flare } from "../render/materials.mjs";
import { caption } from "./kit.mjs";

const C = LOUD.languages;
const W = 900;
const P = 36;
const SWATCH = [PAL.tangerine, PAL.aqua, PAL.lime, PAL.berry, "#FFE14A", PAL.ice];
const OTHER = "#9C86E0";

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
    const size = fitSize("display", top.name, 84, 405);
    const y = P + 104;
    const x = P + measure("display", top.name, size) + 22;
    b += m.rise(metalText(c, "display", top.name, P - 4, y, size));
    b += m.rise(rollNumber(c, x, y, `${top.pct}%`, { size: 38, delay: 0.35, ...metalDigits(c, "display", { tone: "molten" }) }));
    b += m.rise(caption("top language", x, y - 43, C.sub));
  }

  // Stacked bar inside one glass tube; segments sweep in one after another.
  const barY = 166;
  const barH = 30;
  const barW = cw - 2 * P;
  let x = P;
  let segs = "";
  langs.forEach((l, i) => {
    const w = (l.pct / 100) * barW;
    const last = i === langs.length - 1;
    segs += at("sweep", `<rect x="${n2(x)}" y="${barY}" width="${n2(Math.max(2, w - (last ? 0 : 2)))}" height="${barH}" fill="${colour(l, i)}"/>`, 0.45 + i * 0.12);
    x += w;
  });
  b += tube(c, P, barY, barW, barH, segs, { back: PAL.ink, backOpacity: 0.55, edgeOpacity: 0.9 });

  langs.forEach((l, i) => {
    const lx = P + (i % COLS) * colW;
    const ly = legendTop + Math.floor(i / COLS) * ROW;
    const pct = `${l.pct}%`;
    const size = fitSize("textSemi", l.name, 17, colW - 24 - 9 - measure("pixel", pct, 12) - 14);
    b += at(
      "rise",
      orb(c, lx + 8, ly - 5.5, 8, colour(l, i), { edge: PAL.ink }) +
        text("textSemi", l.name, lx + 24, ly, size, { fill: C.fg }) +
        caption(pct, lx + 24 + measure("textSemi", l.name, size) + 9, ly, C.sub),
      0.6 + i * 0.06,
    );
  });

  const decor =
    pinstripe(c, cw, ch) +
    shape.rings(cw - 128, 66, 130, C.sub, { n: 2, gap: 16, sw: 1.2, opacity: 0.3, draw: 0.5 }) +
    deco(cd(c, cw - 128, 66, 116), "spin", 0.15, "twirl") +
    deco(flare(c, cw - 206, 22, 26), "spin", 0.7, "twinkle") +
    deco(flare(c, cw - 52, 128, 15), "spin", 0.85, "twinkle") +
    rim(c, cw, ch);

  return {
    h: H,
    body: b,
    decor,
    bg: plastic(c, C),
    stroke: PAL.ink,
    title: `Languages across public repos by code size: ${langs.map((l) => `${l.name} ${l.pct}%`).join(", ")}`,
    defs: c.defs(), // last: everything above may still add to it
  };
}
