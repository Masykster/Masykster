// Neutral full card (follows the GitHub theme): tech stack icons in labelled groups, each under a
// wet highlight. The icons are sanitised vector markup embedded inline (no <image>, no external
// URLs), one set per theme.
import { text, wrap } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco, at } from "../render/motion.mjs";
import { shape, sq } from "../render/shapes.mjs";
import { GEL, PAL } from "../render/theme.mjs";
import { vertical, pinstripe, rim, sheen, orb, flare } from "../render/materials.mjs";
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
    m.rise(text("display", "Tech stack", P, P + 26, 27, { fill: t.text })) +
    m.rise(caption(`${total} tools`, cw - P, P + 22, t.muted, { anchor: "end" }));

  const edge = vertical(c, "icon", [[0, "#fff", 0.8], [0.5, "#fff", 0], [1, PAL.ink, 0.6]]);
  let y = HEAD;
  let n = 0;
  let maxX = 0;
  for (const [name, list] of Object.entries(groups)) {
    const rows = Math.ceil(list.length / perRow);
    const lines = wrap("pixel", name, 12, LABEL_W - 16);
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
      const wet = sheen(c, ix, iy, SIZE, SIZE, { r: 11, opacity: 0.42 });
      b += at("pop", svg + wet + sq(ix, iy, SIZE, SIZE, { r: 11, stroke: edge, sw: 1.2 }), 0.2 + n * 0.035);
      n++;
    });
    y += rows * SIZE + (rows - 1) * GAP + GROUP_GAP;
  }
  const ch = y - GROUP_GAP + P;

  // Gel beads in the empty corner bottom right.
  const cx = cw - 104;
  const cy = ch - 62;
  const decor =
    pinstripe(c, cw, ch, t.stripe, 0.035) +
    shape.rings(cx, cy, 58, t.accent, { n: 3, gap: 20, sw: 1.2, opacity: 0.3, draw: 0.6 }) +
    deco(orb(c, cx, cy, 40, PAL.aqua, { edge: GEL.aqua.edge }), "pop", 0.3, "float") +
    deco(orb(c, cx - 62, cy + 26, 17, PAL.tangerine, { edge: GEL.tangerine.edge }), "pop", 0.45, "float2") +
    deco(orb(c, cx - 50, cy - 36, 10, PAL.lime, { edge: GEL.lime.edge }), "pop", 0.55, "float") +
    deco(flare(c, cx + 30, cy - 32, 16, "#fff"), "spin", 0.9, "twinkle") +
    rim(c, cw, ch, { light: t.name === "dark" ? 0.3 : 0.95, shade: 0.18 });

  return {
    h: ch + 16,
    body: b,
    decor,
    bg: vertical(c, "surface", [[0, t.top], [0.45, t.surface], [1, t.surface]]),
    stroke: t.stroke,
    title: `Tech stack: ${Object.values(groups).flat().map((i) => i.id).join(", ")}`,
    defs: c.defs(), // last: everything above may still add to it
  };
}
