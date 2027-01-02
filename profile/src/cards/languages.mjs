// Loud full card in a dark clinic: the top language in title lettering with its share on an odometer,
// and a spine implant on the table whose lit core is the stacked language bar, seen through a window
// in every vertebra. A surgical rig is still welding on it. The legend wraps when it has to.
// Segments use the card palette rather than GitHub's language colours, so they read as light.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, at, rollNumber } from "../render/motion.mjs";
import { cutPath, n2, rng } from "../render/shapes.mjs";
import { slashed } from "../render/ink.mjs";
import { glow, halo, ramp } from "../render/scene.mjs";
import { hose, rig, sparks, spine } from "../render/chrome.mjs";
import { caption } from "./kit.mjs";

const C = LOUD.languages;
const W = 900;
const P = 36;
const SWATCH = [PAL.yellow, PAL.magenta, PAL.cyan, PAL.orange, PAL.mint, PAL.paper];
const OTHER = PAL.purple;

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
const ROW = 32;
const VERTEBRAE = 22;

function draw(langs, profile) {
  const c = canvas("languages");
  const m = motion();
  const cw = W - 16;
  const colour = (l, i) => (l.name === "Other" ? OTHER : SWATCH[i % SWATCH.length]);

  const colW = (cw - 2 * P) / COLS;
  const legendTop = 324;
  const H = legendTop + (Math.max(1, Math.ceil(langs.length / COLS)) - 1) * ROW + P + 12;
  const { ch } = inner(W, H);

  const excluded = profile.languages.exclude;
  const note = excluded.length ? `, ${excluded.map((n) => n.toLowerCase()).join(" and ")} left out` : "";
  let b = m.rise(caption(`languages · public repos by code size${note}`, P, P + 8, C.accent, { size: 16 }));

  const top = langs[0];
  if (top) {
    const name = top.name.toUpperCase();
    const size = fitSize("display", name, 128, 360);
    const y = P + 112;
    const x = P + measure("display", name, size) + 34;
    b += m.rise(slashed(c, name, P - 2, y, size, { fill: PAL.yellow, shadow: "#020810", at: 0.45, delay: 3.5, smear: false }));
    b += m.rise(caption("top language", x, y - 46, C.sub, { size: 17 }));
    b += m.rise(rollNumber(c, x - 1, y, `${top.pct}%`, { size: 56, fill: C.fg, delay: 0.35 }));
  }

  // The stacked bar is the lit core of the implant; segments switch on one after another.
  const barX = P;
  const barY = 222;
  const barH = 20;
  const barW = cw - 2 * P;
  let x = barX;
  let segs = "";
  let light = "";
  langs.forEach((l, i) => {
    const w = (l.pct / 100) * barW;
    const last = i === langs.length - 1;
    const color = colour(l, i);
    light += at("fade", glow(c, x + w / 2, barY + barH / 2, w * 0.62 + 20, 62, color, 0.55), 0.5 + i * 0.1);
    segs += at("sweep", `<rect x="${n2(x)}" y="${barY - 2}" width="${n2(Math.max(2, w - (last ? 0 : 2)))}" height="${barH + 4}" fill="${color}"/>`, 0.45 + i * 0.1);
    x += w;
  });
  const wave = (dy, amp, n) => `M${barX - 50} ${barY + dy}` + Array.from({ length: n }, (_, i) => `q${n2((barW + 100) / n / 2)} ${i % 2 ? -amp : amp} ${n2((barW + 100) / n)} 0`).join("");
  b +=
    light +
    `<g clip-path="url(#card)">${hose(wave(49, 11, 11), 7)}${hose(wave(54, -9, 9), 4, { sheath: "#5A0F34", sheen: "#FF7FAE" })}</g>` +
    `<rect x="${barX}" y="${barY - 2}" width="${barW}" height="${barH + 4}" fill="#04070F"/>` + segs +
    spine(c, barX, barY, barW, barH, VERTEBRAE);

  langs.forEach((l, i) => {
    const lx = P + (i % COLS) * colW;
    const ly = legendTop + Math.floor(i / COLS) * ROW;
    const pct = `${l.pct}%`;
    const size = fitSize("textBold", l.name, 21, colW - 26 - 8 - measure("textBold", pct, 16) - 14);
    b += at(
      "rise",
      glow(c, lx + 9, ly - 7, 20, 20, colour(l, i), 0.55) +
        `<path d="${cutPath(lx + 2, ly - 14, 14, 14, { tl: 4, br: 4 })}" fill="${colour(l, i)}"/>` +
        text("textBold", l.name, lx + 26, ly, size, { fill: C.fg }) +
        caption(pct, lx + 26 + measure("textBold", l.name, size) + 8, ly, C.sub, { size: 16 }),
      0.6 + i * 0.05,
    );
  });

  const weld = [barX + barW * 0.713, barY - 16];
  const decor =
    `<rect width="${cw}" height="${ch}" fill="${ramp(c, [[0, "#0A2C3C"], [0.45, "#061722"], [1, "#02080F"]])}"/>` +
    `<rect width="${cw}" height="${ch}" fill="${halo(c, [[0, "#1B7F8C", 0.75], [1, "#1B7F8C", 0]], [cw - 90, 60, 420])}"/>` +
    text("jp", "言語", cw - 8, 176, 196, { fill: "#8DEBFF", anchor: "end", opacity: 0.07 }) +
    // the table: an edge of light and its sheen
    `<path d="M-4 286H${cw + 4}V${ch + 4}H-4Z" fill="#03101A"/><path d="M0 286H${cw}" stroke="#3FF3EA" stroke-opacity=".4"/>` +
    `<rect y="286" width="${cw}" height="40" fill="${ramp(c, [[0, "#3FF3EA", 0.16], [1, "#3FF3EA", 0]])}"/>` +
    rig(c, weld, cw);
  b += at("pop", sparks(c, ...weld, rng("weld")), 1.1);

  return {
    h: H,
    body: b,
    decor,
    bg: C.bg,
    stroke: PAL.ink,
    cut: { tl: 30, br: 30 },
    title: `Languages across public repos by code size: ${langs.map((l) => `${l.name} ${l.pct}%`).join(", ")}`,
    defs: c.defs(), // last: everything above may still add to it
  };
}
