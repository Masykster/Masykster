// Neutral full-width card: tech stack icons in labelled groups. The icons are sanitised vector
// markup embedded inline (no <image>, no external URLs), one set per theme.
import { R } from "../render/theme.mjs";
import { text, wrap } from "../render/text.mjs";
import { delay, inner } from "../render/svg.mjs";
import { namespaceIds } from "../icons.mjs";
import { PADX } from "./kit.mjs";

const W = 900;
const SIZE = 44;
const GAP = 12;
const GROUP_GAP = 24;
const LABEL_W = 150;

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
  const x0 = PADX + LABEL_W;
  const { cw } = inner(W, 100);
  const perRow = Math.floor((cw - PADX - x0 + GAP) / (SIZE + GAP));

  let y = PADX;
  let n = 0;
  let body = "";
  for (const [name, list] of Object.entries(groups)) {
    const rows = Math.ceil(list.length / perRow);
    wrap("mono", name, 12, LABEL_W - 12).forEach((ln, i) => {
      body += text("mono", ln, PADX, y + 17 + i * 16, 12, { fill: t.muted });
    });
    list.forEach((icon, i) => {
      const ix = x0 + (i % perRow) * (SIZE + GAP);
      const iy = y + Math.floor(i / perRow) * (SIZE + GAP);
      const svg = namespaceIds(icon[t.name], `i${n}-`).replace("<svg ", `<svg x="${ix}" y="${iy}" width="${SIZE}" height="${SIZE}" `);
      body += `<g class="pop" ${delay(0.05 + n * 0.03)}>${svg}</g>`;
      n++;
    });
    y += rows * SIZE + (rows - 1) * GAP + GROUP_GAP;
  }
  const ch = y - GROUP_GAP + PADX;
  return {
    h: ch + 16,
    body,
    bg: t.surface,
    stroke: t.stroke,
    r: R.panel,
    title: `Tech stack: ${Object.values(groups).flat().map((i) => i.id).join(", ")}`,
  };
}
