// Geometry: chamfered panels and seeded randomness. Freehand shapes are in draw.mjs.
// Everything is deterministic: the same seed always gives the same picture, so daily rebuilds
// only change when the data changes.

export const n2 = (v) => +(+v).toFixed(2);

/** Rectangle with chamfered corners: cut = { tl, tr, br, bl } in px, each at most half a side. */
export function cutPath(x, y, w, h, { tl = 0, tr = 0, br = 0, bl = 0 } = {}) {
  const lim = Math.min(w, h) / 2;
  [tl, tr, br, bl] = [tl, tr, br, bl].map((v) => Math.min(v, lim));
  const pts = [
    [x + tl, y], [x + w - tr, y], [x + w, y + tr], [x + w, y + h - br],
    [x + w - br, y + h], [x + bl, y + h], [x, y + h - bl], [x, y + tl],
  ].map(([a, b]) => `${n2(a)} ${n2(b)}`);
  return `M${pts.filter((p, i) => p !== pts[(i + 1) % 8]).join("L")}Z`;
}

/** Chamfered panel. */
export const cut = (x, y, w, h, corners, { fill = "none", stroke, sw = 2, opacity } = {}) =>
  `<path d="${cutPath(x, y, w, h, corners)}" fill="${fill}"` +
  (opacity != null ? ` fill-opacity="${n2(opacity)}"` : "") +
  (stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : "") +
  `/>`;

// ---------- seeded randomness (mulberry32 over an FNV-1a hash of the seed)
export function rng(seed) {
  let h = 0x811c9dc5;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
