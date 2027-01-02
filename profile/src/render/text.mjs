// Text is converted to SVG paths with opentype.js. An SVG loaded through <img> cannot fetch web
// fonts, so outlining the glyphs is what keeps the cards identical everywhere.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import opentype from "opentype.js";

const require = createRequire(import.meta.url);

// OFL fonts from @fontsource (woff). They are build-time inputs; nothing from here ships in the SVGs.
const SOURCES = {
  display: "@fontsource/zen-dots/files/zen-dots-latin-400-normal.woff", // names, headings, numerals
  wide: "@fontsource/michroma/files/michroma-latin-400-normal.woff", // subheads, in the Eurostile Extended tradition
  text: "@fontsource/chakra-petch/files/chakra-petch-latin-500-normal.woff",
  textSemi: "@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff",
  pixel: "@fontsource/silkscreen/files/silkscreen-latin-400-normal.woff", // small labels and LCD readouts
};

const fonts = {};

export function loadFonts() {
  for (const [key, spec] of Object.entries(SOURCES)) {
    if (fonts[key]) continue;
    const buf = readFileSync(require.resolve(spec));
    fonts[key] = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  }
}

const opts = (tracking) => ({ kerning: true, letterSpacing: tracking });

function font(key) {
  const f = fonts[key];
  if (!f) throw new Error(`font "${key}" not loaded (call loadFonts() first)`);
  return f;
}

export const measure = (key, str, size, tracking = 0) => font(key).getAdvanceWidth(str, size, opts(tracking));

/**
 * Glyph outlines as compact path data: coordinates snapped to 0.1px, written relative to the
 * previous point, with leading zeros and repeated command letters dropped. Snapping the absolute
 * position first and then taking differences means rounding never accumulates along a contour.
 */
export function compactPath(cmds) {
  const T = (v) => Math.round(v * 10); // whole tenths
  const num = (t) => {
    if (t === 0) return "0";
    const a = Math.abs(t);
    const s = a % 10 === 0 ? String(a / 10) : `${a >= 10 ? Math.floor(a / 10) : ""}.${a % 10}`;
    return t < 0 ? `-${s}` : s;
  };
  let out = "";
  let cmd = "";
  let prev = "";
  let x = 0, y = 0, sx = 0, sy = 0;
  const put = (letter, nums) => {
    if (letter !== cmd || letter === "m" || letter === "z") {
      out += letter;
      cmd = letter;
      prev = "";
    }
    for (const t of nums) {
      const s = num(t);
      if (prev && s[0] !== "-" && !(s[0] === "." && prev.includes("."))) out += " ";
      out += s;
      prev = s;
    }
  };
  for (const c of cmds) {
    if (c.type === "Z") {
      put("z", []);
      x = sx;
      y = sy;
      continue;
    }
    const ex = T(c.x);
    const ey = T(c.y);
    if (c.type === "M") {
      put("m", [ex - x, ey - y]);
      sx = ex;
      sy = ey;
    } else if (c.type === "L") {
      if (ey === y) put("h", [ex - x]);
      else if (ex === x) put("v", [ey - y]);
      else put("l", [ex - x, ey - y]);
    } else if (c.type === "Q") put("q", [T(c.x1) - x, T(c.y1) - y, ex - x, ey - y]);
    else if (c.type === "C") put("c", [T(c.x1) - x, T(c.y1) - y, T(c.x2) - x, T(c.y2) - y, ex - x, ey - y]);
    x = ex;
    y = ey;
  }
  return out;
}

/** One line of text as a single <path>. y is the baseline; attrs is extra markup for the element. */
export function text(key, str, x, y, size, { fill, anchor = "start", tracking = 0, opacity, id, attrs = "" } = {}) {
  const w = measure(key, str, size, tracking);
  const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  const d = compactPath(font(key).getPath(str, x0, y, size, opts(tracking)).commands);
  const op = opacity == null ? "" : ` opacity="${opacity}"`;
  return `<path${id ? ` id="${id}"` : ""} d="${d}" fill="${fill}"${op}${attrs}/>`;
}

/** Greedy word wrap by measured width. */
export function wrap(key, str, size, maxW, tracking = 0) {
  const lines = [];
  let line = "";
  for (const word of String(str).split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(key, next, size, tracking) > maxW) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Cut str to fit maxW, ending in an ellipsis when it had to be shortened. */
export function truncate(key, str, size, maxW) {
  let s = String(str);
  if (measure(key, s, size) <= maxW) return s;
  while (s.length > 1 && measure(key, `${s}…`, size) > maxW) s = s.slice(0, -1).trimEnd();
  return `${s}…`;
}

/** Vertical ink extent of the given characters, in em with y up: { top, bottom } (bottom <= 0). */
export function inkBounds(key, chars) {
  const f = font(key);
  let top = 0;
  let bottom = 0;
  for (const ch of new Set(chars)) {
    if (!ch.trim()) continue;
    const bb = f.charToGlyph(ch).getBoundingBox();
    if (!Number.isFinite(bb.y1) || !Number.isFinite(bb.y2)) continue;
    top = Math.max(top, bb.y2 / f.unitsPerEm);
    bottom = Math.min(bottom, bb.y1 / f.unitsPerEm);
  }
  return { top, bottom };
}

// Glyph atlas: a glyph outlined once at GLYPH_UNITS px and reused with <use> + scale. Odometers
// draw each digit column 0-9, so reusing ten shapes keeps those cards small.
export const GLYPH_UNITS = 100;
export const glyphPath = (key, ch) => compactPath(font(key).charToGlyph(ch).getPath(0, 0, GLYPH_UNITS).commands);

/** Largest size <= size at which str fits in maxW. Throws below min so overflow never ships silently. */
export function fitSize(key, str, size, maxW, min = 9, tracking = 0) {
  let s = size;
  while (measure(key, str, s, tracking) > maxW) {
    s -= 0.5;
    if (s < min) throw new Error(`"${str}" does not fit in ${maxW}px even at ${min}px`);
  }
  return s;
}
