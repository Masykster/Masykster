// Neutral full card (follows the GitHub theme): tech stack icons as a loadout of chamfered slots, in
// labelled groups, with a chrome hand projecting code. The icons are sanitised vector markup embedded
// inline (no <image>, no external URLs), one set per theme.
import { PAL } from "../render/theme.mjs";
import { text, wrap, measure } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, at, place } from "../render/motion.mjs";
import { cutPath, n2 } from "../render/shapes.mjs";
import { glow, halo, ramp } from "../render/scene.mjs";
import { hand } from "../render/chrome.mjs";
import { namespaceIds } from "../icons.mjs";
import { caption } from "./kit.mjs";

const W = 900;
const P = 32;
const SIZE = 44;
const GAP = 12;
const GROUP_GAP = 30;
const LABEL_W = 150;
const HEAD = 94; // first group starts here

export function tiles({ profile, icons }) {
  const all = Object.values(icons).flat();
  return [
    {
      key: "stack",
      slot: "full",
      group: "stack",
      href: `https://github.com/${profile.handle}?tab=repositories`,
      alt: `Tech stack: ${all.map((i) => i.id).join(", ")}`,
      draw: (t) => draw(t, icons),
    },
  ];
}

function draw(t, groups) {
  const c = canvas(`stack-${t.name}`);
  const m = motion();
  const { cw } = inner(W, 100);
  const night = t.name === "dark";
  const x0 = P + LABEL_W;
  const perRow = Math.floor((cw - P - x0 + GAP) / (SIZE + GAP));
  const total = Object.values(groups).flat().length;
  const tones = [PAL.yellow, PAL.cyan, PAL.magenta]; // one per group, like item tiers

  const title = "TECH STACK";
  let b =
    m.rise(
      `<g transform="translate(${n2((P + 28) * Math.tan(Math.PI / 20))} 0) skewX(-9)">${text("display", title, P - 1, P + 28, 44, { fill: t.text })}</g>` +
        text("jp", "技術", P + measure("display", title, 44) + 18, P + 27, 27, { fill: t.accent }),
    ) + m.rise(caption(`${total} tools`, cw - P, P + 22, t.muted, { size: 17, anchor: "end" }));

  // Every icon sits in the same slot: a chamfered clip, a hairline frame and a lit foot in the
  // colour of its group.
  const slot = cutPath(0, 0, SIZE, SIZE, { tr: 10, bl: 10 });
  const clip = c.id("slot");
  c.def(`<clipPath id="${clip}"><path d="${slot}"/></clipPath>`);
  let y = HEAD;
  let n = 0;
  Object.entries(groups).forEach(([name, list], gi) => {
    const tone = tones[gi % tones.length];
    const rows = Math.ceil(list.length / perRow);
    const lines = wrap("textBold", name, 17, LABEL_W - 16);
    b += at(
      "rise",
      `<path d="M${P - 12} ${y + 4}v${SIZE - 8}" stroke="${tone}" stroke-width="3"/>` +
        lines.map((ln, i) => caption(ln, P, y + 17 + i * 18, t.text, { size: 17 })).join("") +
        caption(`${list.length} ${list.length === 1 ? "tool" : "tools"}`, P, y + 17 + lines.length * 18, t.muted),
      0.1 + n * 0.035,
    );
    list.forEach((icon, i) => {
      const ix = x0 + (i % perRow) * (SIZE + GAP);
      const iy = y + Math.floor(i / perRow) * (SIZE + GAP);
      const svg = namespaceIds(icon[t.name], `i${n}-`).replace("<svg ", `<svg width="${SIZE}" height="${SIZE}" `);
      b += place(
        ix,
        iy,
        at(
          "pop",
          (night ? glow(c, SIZE / 2, SIZE, SIZE * 0.62, 13, tone, 0.6) : "") +
            `<path d="${slot}" fill="${t.slot}"/>` +
            `<g clip-path="url(#${clip})"><g transform="translate(-3 -3) scale(${n2((SIZE + 6) / SIZE)})">${svg}</g><path d="M0 0H${SIZE}V${n2(SIZE * 0.36)}L0 ${n2(SIZE * 0.62)}Z" fill="#fff" opacity=".1"/></g>` +
            `<path d="${slot}" fill="none" stroke="${t.stroke}" stroke-width="1.4"/>` +
            `<path d="M9 ${SIZE + 4}H${SIZE - 1}" stroke="${tone}" stroke-width="3"/>`,
          0.2 + n * 0.03,
        ),
      );
      n++;
    });
    y += rows * SIZE + (rows - 1) * GAP + GROUP_GAP;
  });
  const ch = y - GROUP_GAP + P + 4;

  // A hand out of the same workshop, showing what it can do, under the two shorter rows.
  const decor =
    `<rect width="${cw}" height="${ch}" fill="${ramp(c, [[0, t.top], [1, t.surface]])}"/>` +
    (night
      ? `<rect width="${cw}" height="${ch}" fill="${halo(c, [[0, "#3B1F8C", 0.7], [1, "#3B1F8C", 0]], [cw - 150, ch, 420])}"/>`
      : `<rect width="${cw}" height="${ch}" fill="${halo(c, [[0, "#CFF8FA", 0.9], [1, "#CFF8FA", 0]], [cw - 150, ch, 380])}"/>`) +
    at("rise", `<g transform="translate(${cw - 328} ${ch - 182})">${hand(c, night ? PAL.cyan : "#00A7B5", { glowing: night, trim: night ? PAL.magenta : "#FF2E88" })}</g>`, 0.35);

  return {
    h: ch + 16,
    body: b,
    decor,
    bg: t.surface,
    stroke: t.stroke,
    cut: { tr: 30, bl: 30 },
    title: `Tech stack: ${Object.values(groups).flat().map((i) => i.id).join(", ")}`,
    defs: c.defs(), // last: everything above may still add to it
  };
}
