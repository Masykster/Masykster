// Shared pieces for cards: slot widths, captions, tags, the link arrow and the social glyphs.
import { PAL } from "../render/theme.mjs";
import { text, measure } from "../render/text.mjs";
import { cut, n2 } from "../render/shapes.mjs";

// README widths are fractions of a 900-unit row: full 100%, half 50%, third 33.33%, quarter 25%.
// A tile's SVG is drawn at exactly its slot width, so it scales uniformly wherever it is placed.
export const SLOT = { full: 900, half: 450, third: 300, quarter: 225 };

/** Small interface label. */
export const caption = (str, x, y, fill, { size = 14.5, anchor = "start" } = {}) => text("textBold", str, x, y, size, { fill, anchor });

/** Chamfered tag sized to its text, drawn at (0,0). `led` adds a pulsing lamp. Returns { markup, w, h }. */
export function tag(str, { bg = PAL.ink, color = PAL.yellow, stroke, size = 16, h = 32, padX = 15, led = null } = {}) {
  const lead = led ? 17 : 0;
  const w = measure("textBold", str, size) + padX * 2 + lead;
  const lamp = (cls) => `<path${cls} d="M${padX} ${h / 2}l5-5 5 5-5 5Z" fill="${led}"/>`;
  return {
    w,
    h,
    markup:
      cut(0, 0, w, h, { tl: 9, br: 9 }, { fill: bg, stroke, sw: 2 }) +
      (led ? lamp(' class="pulse" style="animation-delay:1.4s"') + lamp("") : "") +
      text("textBold", str, padX + lead, h / 2 + size * 0.33, size, { fill: color }),
  };
}

/** Chamfered badge with a diagonal arrow: the cue that a card is a link. */
export function arrowBadge({ s = 34, fill, color }) {
  const m = s / 2;
  const a = s * 0.17;
  return (
    cut(0, 0, s, s, { tl: 9, br: 9 }, { fill }) +
    `<path d="M${n2(m - a)} ${n2(m + a)}L${n2(m + a)} ${n2(m - a)}M${n2(m - a * 0.8)} ${n2(m - a)}H${n2(m + a)}V${n2(m + a * 0.8)}" fill="none" stroke="${color}" stroke-width="3"/>`
  );
}

/** Contact line: items separated by slashes. */
export function metaLine(items, x, y, color, slash, size = 15.5) {
  let out = "";
  items.forEach((item, i) => {
    if (i) {
      out += `<path d="M${n2(x + 9)} ${n2(y + 2)}l6-14h3.5l-6 14Z" fill="${slash}"/>`;
      x += 27;
    }
    out += text("textBold", item, x, y, size, { fill: color });
    x += measure("textBold", item, size);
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
  `<g transform="translate(${n2(x)} ${n2(y)}) scale(${n2(size / 24)})" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${GLYPH[name]}</g>`;
