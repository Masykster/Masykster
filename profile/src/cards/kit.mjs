// Shared pieces for cards: slot widths, captions, pills, the link arrow and the social glyphs.
import { text, measure } from "../render/text.mjs";
import { sq, n2 } from "../render/shapes.mjs";

// README widths are fractions of a 900-unit row: full 100%, half 50%, third 33.33%, quarter 25%.
// A tile's SVG is drawn at exactly its slot width, so it scales uniformly wherever it is placed.
export const SLOT = { full: 900, half: 450, third: 300, quarter: 225 };

/** Small lowercase mono caption. */
export const caption = (str, x, y, fill, { size = 12, anchor = "start" } = {}) => text("mono", str, x, y, size, { fill, anchor });

/** Pill sized to its text, drawn at (0,0). Returns { markup, w }. */
export function pill(str, { font = "textSemi", size = 12.5, h = 30, padX = 13, lead = 0, fill, color, stroke }) {
  const w = measure(font, str, size) + padX * 2 + lead;
  return {
    w,
    markup: sq(0, 0, w, h, { r: "pill", fill, stroke }) + text(font, str, padX + lead, h / 2 + size * 0.36, size, { fill: color }),
  };
}

/** Round badge with a diagonal arrow: the cue that a card is a link. */
export function arrowBadge(x, y, { s = 30, fill, color }) {
  const c = s / 2;
  const a = s * 0.17;
  return (
    `<circle cx="${n2(x + c)}" cy="${n2(y + c)}" r="${n2(c)}" fill="${fill}"/>` +
    `<path d="M${n2(x + c - a)} ${n2(y + c + a)}L${n2(x + c + a)} ${n2(y + c - a)}M${n2(x + c - a * 0.45)} ${n2(y + c - a)}H${n2(x + c + a)}V${n2(y + c + a * 0.45)}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
  );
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
