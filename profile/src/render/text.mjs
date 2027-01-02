// Text is converted to SVG paths with opentype.js. An SVG loaded through <img> cannot fetch web
// fonts, so outlining the glyphs is what keeps the cards identical everywhere.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import opentype from "opentype.js";

const require = createRequire(import.meta.url);

// OFL fonts from @fontsource (woff). They are build-time inputs; nothing from here ships in the SVGs.
const SOURCES = {
  display: "@fontsource/saira-condensed/files/saira-condensed-latin-900-normal.woff", // names, headings, numerals
  text: "@fontsource/rajdhani/files/rajdhani-latin-600-normal.woff", // the typeface of the Cyberpunk 2077 interface
  textBold: "@fontsource/rajdhani/files/rajdhani-latin-700-normal.woff",
  jp: "@fontsource/dela-gothic-one/files/dela-gothic-one-japanese-400-normal.woff",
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
      if (ex === x && ey === y) continue; // rounded down to nothing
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

/** One line of text as a single <path>. y is the baseline. Without `fill`, each <use> of it picks one. */
export function text(key, str, x, y, size, { fill, anchor = "start", tracking = 0, opacity, id } = {}) {
  const w = measure(key, str, size, tracking);
  const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  const d = compactPath(font(key).getPath(str, x0, y, size, opts(tracking)).commands);
  const op = opacity == null ? "" : ` opacity="${opacity}"`;
  return `<path${id ? ` id="${id}"` : ""} d="${d}"${fill ? ` fill="${fill}"` : ""}${op}/>`;
}

/** Outline of a string as path commands, for lettering that is combined with other shapes. */
export const outline = (key, str, x, y, size) => font(key).getPath(str, x, y, size, opts(0)).commands;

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

/** Word wrap with lines of even length: the narrowest measure that needs no extra line. */
export function balance(key, str, size, maxW) {
  const n = wrap(key, str, size, maxW).length;
  let w = maxW;
  while (w > 40 && wrap(key, str, size, w - 4).length === n) w -= 4;
  return wrap(key, str, size, w);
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
