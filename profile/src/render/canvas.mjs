// Per-card drawing context: unique ids, the <defs> collected while drawing (clip paths, filters,
// gradients, glyphs) and a seeded random source. One canvas per card file, never shared, so ids
// stay unique within a document and output is deterministic.
import { rng } from "./shapes.mjs";
import { glyphPath } from "./text.mjs";

export function canvas(seed) {
  let uid = 0;
  const defs = [];
  const glyphs = new Map();
  const shared = new Map();
  const c = {
    id: (prefix = "u") => `${prefix}${++uid}`,
    def: (markup) => void defs.push(markup),
    defs: () => defs.join(""),
    /** id of a definition made once per card: make(id) returns its markup the first time. */
    once(key, make) {
      if (!shared.has(key)) {
        const id = c.id("d");
        shared.set(key, id);
        defs.push(make(id));
      }
      return shared.get(key);
    },
    rand: rng(seed),
    /** id of a glyph defined once at GLYPH_UNITS size; use it via <use href="#id">. */
    glyph(font, ch) {
      const key = `${font}:${ch}`;
      if (!glyphs.has(key)) {
        const id = c.id("g");
        glyphs.set(key, id);
        defs.push(`<path id="${id}" d="${glyphPath(font, ch)}"/>`);
      }
      return glyphs.get(key);
    },
  };
  return c;
}
