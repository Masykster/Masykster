// Geometry: continuous-corner rectangles, seeded randomness and the rings behind card content.
// Everything is deterministic: the same seed always gives the same picture, so daily rebuilds
// only change when the data changes.

export const n2 = (v) => +(+v).toFixed(2);
const rad = (deg) => (deg * Math.PI) / 180;

// ---------- squircle
// Corner smoothing as described in Figma's "Desperately seeking squircles": the corner starts
// (1 + s)·r from the edge, a circular arc covers 90·(1 − s) degrees in the middle, and two cubic
// segments ease the curvature in and out on either side. s = 0 is a plain rounded rectangle; any
// r at or above half the short side becomes a capsule with true semicircle ends.
function corner(r, s, budget) {
  r = Math.min(r, budget);
  if (r <= 0) return null;
  s = Math.max(0, Math.min(s, budget / r - 1));
  const p = Math.min((1 + s) * r, budget);
  const arcDeg = 90 * (1 - s);
  const arc = Math.sin(rad(arcDeg / 2)) * r * Math.SQRT2;
  const alpha = (90 - arcDeg) / 2;
  const p34 = r * Math.tan(rad(alpha / 2));
  const beta = 45 * s;
  const c = p34 * Math.cos(rad(beta));
  const d = c * Math.tan(rad(beta));
  const b = (p - arc - c - d) / 3;
  const a = 2 * b;
  return { r, p, a, b, c, d, arc };
}

export function squirclePath(x, y, w, h, r, smoothing = 0.6) {
  const k = corner(r, smoothing, Math.min(w, h) / 2);
  if (!k) return `M${n2(x)} ${n2(y)}h${n2(w)}v${n2(h)}h${n2(-w)}Z`;
  const { r: rr, p, a, b, c, d, arc } = k;
  const ab = a + b, abc = a + b + c, bc = b + c;
  // Each corner: ease-in cubic, arc, ease-out cubic (all relative). Degenerate cubics are skipped.
  const ease = abc > 0.01 || d > 0.01;
  const tr = (ease ? `c${n2(a)} 0 ${n2(ab)} 0 ${n2(abc)} ${n2(d)}` : "") + `a${n2(rr)} ${n2(rr)} 0 0 1 ${n2(arc)} ${n2(arc)}` + (ease ? `c${n2(d)} ${n2(c)} ${n2(d)} ${n2(bc)} ${n2(d)} ${n2(abc)}` : "");
  const br = (ease ? `c0 ${n2(a)} 0 ${n2(ab)} ${n2(-d)} ${n2(abc)}` : "") + `a${n2(rr)} ${n2(rr)} 0 0 1 ${n2(-arc)} ${n2(arc)}` + (ease ? `c${n2(-c)} ${n2(d)} ${n2(-bc)} ${n2(d)} ${n2(-abc)} ${n2(d)}` : "");
  const bl = (ease ? `c${n2(-a)} 0 ${n2(-ab)} 0 ${n2(-abc)} ${n2(-d)}` : "") + `a${n2(rr)} ${n2(rr)} 0 0 1 ${n2(-arc)} ${n2(-arc)}` + (ease ? `c${n2(-d)} ${n2(-c)} ${n2(-d)} ${n2(-bc)} ${n2(-d)} ${n2(-abc)}` : "");
  const tl = (ease ? `c0 ${n2(-a)} 0 ${n2(-ab)} ${n2(d)} ${n2(-abc)}` : "") + `a${n2(rr)} ${n2(rr)} 0 0 1 ${n2(arc)} ${n2(-arc)}` + (ease ? `c${n2(c)} ${n2(-d)} ${n2(bc)} ${n2(-d)} ${n2(abc)} ${n2(-d)}` : "");
  return (
    `M${n2(x + w - p)} ${n2(y)}${tr}` +
    `L${n2(x + w)} ${n2(y + h - p)}${br}` +
    `L${n2(x + p)} ${n2(y + h)}${bl}` +
    `L${n2(x)} ${n2(y + p)}${tl}Z`
  );
}

/** Squircle shape. r = "pill" gives a capsule. */
export function sq(x, y, w, h, { r = 12, fill = "none", stroke, sw = 1, opacity, cls, style } = {}) {
  const rr = r === "pill" ? h / 2 : r;
  return (
    `<path d="${squirclePath(x, y, w, h, rr)}" fill="${fill}"` +
    (stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : "") +
    (opacity != null ? ` fill-opacity="${n2(opacity)}"` : "") +
    (cls ? ` class="${cls}"` : "") +
    (style ? ` style="${style}"` : "") +
    `/>`
  );
}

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

// ---------- decorative shapes (the glossy ones live in materials.mjs)
export const shape = {
  /** Concentric outlines. With `draw`, each ring strokes itself on, one after another. */
  rings(cx, cy, r, color, { n = 3, gap = 14, sw = 1.4, opacity = 0.3, draw = null } = {}) {
    let out = "";
    for (let i = 0; i < n; i++) {
      const anim = draw == null ? "" : ` pathLength="1" class="draw" style="animation-delay:${(draw + i * 0.12).toFixed(2)}s"`;
      out += `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r + i * gap)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-opacity="${n2(opacity)}"${anim}/>`;
    }
    return out;
  },
};
