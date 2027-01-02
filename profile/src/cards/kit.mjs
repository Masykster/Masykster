// Shared pieces for cards: slot widths, captions, pills, the link arrow and the social glyphs.
import { PAL } from "../render/theme.mjs";
import { text, measure } from "../render/text.mjs";
import { n2 } from "../render/shapes.mjs";
import { gel, orb } from "../render/materials.mjs";

// README widths are fractions of a 900-unit row: full 100%, half 50%, third 33.33%, quarter 25%.
// A tile's SVG is drawn at exactly its slot width, so it scales uniformly wherever it is placed.
export const SLOT = { full: 900, half: 450, third: 300, quarter: 225 };

/** Small pixel-type label. */
export const caption = (str, x, y, fill, { size = 12, anchor = "start" } = {}) => text("pixel", str, x, y, size, { fill, anchor });

/** Gel pill sized to its text, drawn at (0,0). `led` adds a pulsing lamp in front. Returns { markup, w, h }. */
export function pill(c, str, { tone = "aqua", size = 13.5, h = 30, padX = 15, led = null } = {}) {
  const lead = led ? 16 : 0;
  const w = measure("textSemi", str, size) + padX * 2 + lead;
  const lamp = led
    ? `<circle class="pulse" style="animation-delay:1.4s" cx="${padX + 4}" cy="${h / 2}" r="5" fill="${led}"/>` + orb(c, padX + 4, h / 2, 5, led, { edge: PAL.ink })
    : "";
  return { w, h, markup: gel(c, tone, 0, 0, w, h) + lamp + text("textSemi", str, padX + lead, h / 2 + size * 0.34, size, { fill: PAL.ink }) };
}

/** Round chrome badge with a diagonal arrow: the cue that a card is a link. */
export function arrowBadge(c, s = 32) {
  const m = s / 2;
  const a = s * 0.15;
  return (
    gel(c, "silver", 0, 0, s, s) +
    `<path d="M${n2(m - a)} ${n2(m + a)}L${n2(m + a)} ${n2(m - a)}M${n2(m - a * 0.6)} ${n2(m - a)}H${n2(m + a)}V${n2(m + a * 0.6)}" fill="none" stroke="${PAL.ink}" stroke-width="2.4"/>`
  );
}

/** Contact line on a silver dock: items separated by small gel beads. */
export function dockLine(c, items, x, y, size = 14) {
  let out = "";
  items.forEach((item, i) => {
    if (i) {
      out += orb(c, x + 11, y - size * 0.33, 4, PAL.tangerine, { edge: PAL.ink });
      x += 22;
    }
    out += text("textSemi", item, x, y, size, { fill: PAL.ink });
    x += measure("textSemi", item, size);
  });
  return out;
}

// Social glyphs, drawn here as plain strokes on a 24-unit grid (no brand artwork).
const GLYPH = {
  mail: `<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.8 7.6 12 13.4l8.2-5.8"/>`,
  linkedin: `<rect x="3" y="3" width="18" height="18" rx="4.5"/><path d="M8 10.5v6M8 7.5v.01M12 16.5v-6m0 3c0-1.7 1-2.6 2.4-2.6s2.1.9 2.1 2.6v3"/>`,
  instagram: `<rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><path d="M17.3 6.7v.01"/>`,
  globe: `<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.4 3.9 5.4 3.9 9s-1.3 6.6-3.9 9c-2.6-2.4-3.9-5.4-3.9-9S9.4 5.4 12 3Z"/>`,
};

export const glyph = (name, color, x, y, size) =>
  `<g transform="translate(${n2(x)} ${n2(y)}) scale(${n2(size / 24)})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${GLYPH[name]}</g>`;
