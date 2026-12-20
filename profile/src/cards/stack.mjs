// Neutral full card (follows the GitHub theme): tech stack icons in labelled groups. The icons are
// sanitised vector markup embedded inline (no <image>, no external URLs), one set per theme.
import { text, wrap } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco, at } from "../render/motion.mjs";
import { shape } from "../render/shapes.mjs";
import { namespaceIds } from "../icons.mjs";
import { caption } from "./kit.mjs";

const W = 900;
const P = 32;
const SIZE = 44;
const GAP = 12;
const GROUP_GAP = 26;
const LABEL_W = 160;
const HEAD = 96; // first group starts here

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
  const x0 = P + LABEL_W;
  const perRow = Math.floor((cw - P - x0 + GAP) / (SIZE + GAP));
  const total = Object.values(groups).flat().length;

  let b =
    m.rise(text("display", "Tech stack", P, P + 26, 28, { fill: t.text })) +
    m.rise(caption(`${total} tools`, cw - P, P + 22, t.muted, { anchor: "end" }));

  let y = HEAD;
  let n = 0;
  let maxX = 0;
  for (const [name, list] of Object.entries(groups)) {
    const rows = Math.ceil(list.length / perRow);
    const lines = wrap("mono", name, 12, LABEL_W - 16);
    b += at(
      "rise",
      lines.map((ln, i) => caption(ln, P, y + 17 + i * 16, t.accent)).join("") +
        caption(`${list.length} ${list.length === 1 ? "tool" : "tools"}`, P, y + 17 + lines.length * 16 + 2, t.muted, { size: 11 }),
      0.1 + n * 0.035,
    );
    list.forEach((icon, i) => {
      const ix = x0 + (i % perRow) * (SIZE + GAP);
      const iy = y + Math.floor(i / perRow) * (SIZE + GAP);
      maxX = Math.max(maxX, ix + SIZE);
      const svg = namespaceIds(icon[t.name], `i${n}-`).replace("<svg ", `<svg x="${ix}" y="${iy}" width="${SIZE}" height="${SIZE}" `);
      b += at("pop", svg, 0.2 + n * 0.035);
      n++;
    });
    y += rows * SIZE + (rows - 1) * GAP + GROUP_GAP;
  }
  const ch = y - GROUP_GAP + P;

  // Shapes in the empty corner bottom right, in the theme's soft accent.
  const cx = cw - 96;
  const cy = ch - 34;
  const decor =
    deco(shape.disc(cx, cy, 70, t.soft), "pop", 0.3, "float") +
    shape.rings(cx, cy, 88, t.accent, { n: 2, gap: 16, sw: 1.2, opacity: 0.22, draw: 0.6 }) +
    deco(shape.sparkle(cx - 120, cy - 52, 11, t.accent), "spin", 0.9, "twirl");

  return {
    h: ch + 16,
    body: b,
    decor,
    defs: c.defs(),
    bg: t.surface,
    stroke: t.stroke,
    title: `Tech stack: ${Object.values(groups).flat().map((i) => i.id).join(", ")}`,
  };
}
