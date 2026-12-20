// Text is converted to SVG paths with opentype.js. An SVG loaded through <img> cannot fetch web
// fonts, so outlining the glyphs is what keeps the cards identical everywhere.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import opentype from "opentype.js";

const require = createRequire(import.meta.url);

// OFL fonts from @fontsource (woff). They are build-time inputs; nothing from here ships in the SVGs.
const SOURCES = {
  display: "@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff",
  displaySemi: "@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-600-normal.woff",
  text: "@fontsource/inter/files/inter-latin-400-normal.woff",
  textSemi: "@fontsource/inter/files/inter-latin-600-normal.woff",
  mono: "@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff",
  monoBold: "@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff",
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

/** One line of text as a single <path>. y is the baseline. */
export function text(key, str, x, y, size, { fill, anchor = "start", tracking = 0, opacity } = {}) {
  const w = measure(key, str, size, tracking);
  const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  const d = font(key).getPath(str, x0, y, size, opts(tracking)).toPathData(1);
  const op = opacity == null ? "" : ` opacity="${opacity}"`;
  return `<path d="${d}" fill="${fill}"${op}/>`;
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

/** Largest size <= size at which str fits in maxW. Throws below min so overflow never ships silently. */
export function fitSize(key, str, size, maxW, min = 9, tracking = 0) {
  let s = size;
  while (measure(key, str, s, tracking) > maxW) {
    s -= 0.5;
    if (s < min) throw new Error(`"${str}" does not fit in ${maxW}px even at ${min}px`);
  }
  return s;
}
