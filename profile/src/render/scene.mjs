// Places and light: skies, skylines, signs, rain and glow.
//
// Light is drawn with gradients, never with blur filters: a card that animates repaints as a whole,
// and a gradient costs next to nothing to repaint.
import { text, measure } from "./text.mjs";
import { rng } from "./shapes.mjs";

const n1 = (v) => +v.toFixed(1);
const stop = ([at, color, alpha]) => `<stop offset="${at}" stop-color="${color}"${alpha == null ? "" : ` stop-opacity="${alpha}"`}/>`;

/** Linear gradient fill. Default direction is top to bottom over the shape; pass [x1,y1,x2,y2] for user space. */
export const ramp = (c, stops, line = null) =>
  `url(#${c.once(`ramp${JSON.stringify([stops, line])}`, (id) =>
    line
      ? `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n1(line[0])}" y1="${n1(line[1])}" x2="${n1(line[2])}" y2="${n1(line[3])}">${stops.map(stop).join("")}</linearGradient>`
      : `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(stop).join("")}</linearGradient>`)})`;

/** Radial gradient fill, centred on the shape unless `at` gives [cx, cy, r] in user space. */
export const halo = (c, stops, at = null) =>
  `url(#${c.once(`halo${JSON.stringify([stops, at])}`, (id) =>
    `<radialGradient id="${id}"${at ? ` gradientUnits="userSpaceOnUse" cx="${n1(at[0])}" cy="${n1(at[1])}" r="${n1(at[2])}"` : ""}>${stops.map(stop).join("")}</radialGradient>`)})`;

/** Soft pool of light. */
export const glow = (c, x, y, rx, ry, color, strength = 0.7) =>
  `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${halo(c, [[0, color, 0.95], [0.3, color, 0.42], [0.65, color, 0.1], [1, color, 0]])}" opacity="${strength}"/>`;

/** Glowing tube: wide faint strokes under a bright narrow one. */
export const tube = (d, color, w = 2, core = "#fff") =>
  `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="${color}" stroke-width="${w * 5}" stroke-opacity=".12"/><path d="${d}" stroke="${color}" stroke-width="${w * 2.6}" stroke-opacity=".3"/><path d="${d}" stroke="${color}" stroke-width="${w * 1.3}"/><path d="${d}" stroke="${core}" stroke-width="${w * 0.5}"/></g>`;

/** Lit sign with Japanese characters, stacked when it is taller than wide. Haloed, white-hot glyphs. */
export function sign(c, x, y, w, h, str, color, { spill = 1, ink = "#fff" } = {}) {
  const chars = [...str];
  let glyph = "";
  if (h > w) {
    const cell = h / chars.length;
    const size = Math.min(w * 0.82, cell * 0.92);
    chars.forEach((ch, i) => (glyph += text("jp", ch, x + w / 2, y + cell * (i + 0.5) + size * 0.36, size, { fill: ink, anchor: "middle" })));
  } else {
    const size = Math.min(h * 0.74, (w * 0.88) / measure("jp", str, 1));
    glyph = text("jp", str, x + w / 2, y + h / 2 + size * 0.36, size, { fill: ink, anchor: "middle" });
  }
  return (
    glow(c, x + w / 2, y + h / 2, w * 1.7 + 16, h * 0.9 + 16, color, 0.8 * spill) +
    `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${color}"/>` +
    `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${ramp(c, [[0, "#fff", 0.3], [0.5, "#fff", 0], [1, "#000", 0.25]])}"/>` +
    `<rect x="${n1(x + 1)}" y="${n1(y + 1)}" width="${n1(w - 2)}" height="${n1(h - 2)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".8"/>` +
    glyph
  );
}

/**
 * Rain standing still, the way the world does for someone running this fast: slanted drops with a lit
 * edge. `keep(x, y)` can leave areas dry.
 */
export function stillRain(seed, w, h, n, color, keep = () => true) {
  const rand = rng(seed);
  let d = "";
  for (let i = 0; i < n; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = rand();
    if (!keep(x, y)) continue;
    const l = 3 + r * r * 12;
    const t = 0.45 + r * 1.1;
    d += `M${n1(x)} ${n1(y)}l${n1(t)} ${n1(l * 0.7)} ${n1(-t * 0.4)} ${n1(l * 0.3)} ${n1(-t * 1.4)} ${n1(-l * 0.35)}Z`;
  }
  return `<path d="${d}" fill="${color}" opacity=".85"/>`;
}

/**
 * A layer of city along `base` between x0 and x1: stepped towers with masts, tanks and cranes, their
 * feet dissolving into the haze. Returns the silhouettes and a scatter of lit windows.
 */
export function skyline(c, seed, x0, x1, base, { n = 12, min = 40, max = 90, color, haze, windows = null, lit = 0.2, rim = null }) {
  const rand = rng(seed);
  let d = "";
  let w = "";
  let edge = "";
  const step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const bw = step * (0.6 + rand() * 0.65);
    const x = x0 + i * step + (rand() - 0.5) * step * 0.3;
    const h = min + rand() ** 1.6 * (max - min);
    const tiers = 1 + Math.floor(rand() * 3);
    let [tx, tw, ty] = [x, bw, base];
    for (let t = 0; t < tiers; t++) {
      const th = (h / tiers) * (t ? 0.55 + rand() * 0.5 : 1.25);
      const top = ty - th;
      d += `M${n1(tx)} ${n1(ty)}V${n1(top)}h${n1(tw)}V${n1(ty)}Z`;
      if (rim) edge += `M${n1(tx)} ${n1(ty)}V${n1(top)}h${n1(tw)}`;
      if (windows) for (let y = top + 4; y < ty - 2; y += 4.6) for (let px = tx + 2.4; px < tx + tw - 2; px += 3.8) if (rand() < lit) w += `M${n1(px)} ${n1(y)}h1.6v2h-1.6Z`;
      ty = top;
      const inset = tw * (0.1 + rand() * 0.22);
      tx += inset;
      tw -= inset * (1.3 + rand() * 0.7);
      if (tw < 5) break;
    }
    const cx = tx + tw / 2;
    const r = rand();
    if (r < 0.45) d += `M${n1(cx)} ${n1(ty)}v${n1(-6 - rand() * 16)}h1.2V${n1(ty)}ZM${n1(cx - 3)} ${n1(ty - 5)}h7v1h-7Z`;
    else if (r < 0.6) d += `M${n1(cx - 1)} ${n1(ty)}v-15h1.6v15ZM${n1(cx - 9)} ${n1(ty - 15)}h26v1.4h-26Z`;
    else if (r < 0.75) d += `M${n1(cx - 5)} ${n1(ty)}v-5h9v5Z`;
  }
  return (
    `<path d="${d}" fill="${haze ? ramp(c, [[0, color], [1, haze]], [0, base - max * 0.9, 0, base]) : color}"/>` +
    (rim ? `<path d="${edge}" fill="none" stroke="${rim}" stroke-width=".9"/>` : "") +
    (w ? `<path d="${w}" fill="${windows}" opacity=".85"/>` : "")
  );
}

/** Long thin cloud. */
export const streak = (x, y, w, h, color, opacity = 1) =>
  `<path d="M${n1(x)} ${n1(y)}q${n1(w * 0.3)} ${n1(-h)} ${n1(w * 0.55)} ${n1(-h * 0.55)}q${n1(w * 0.2)} ${n1(h * 0.1)} ${n1(w * 0.45)} ${n1(h * 0.6)}q${n1(-w * 0.35)} ${n1(h * 0.1)} ${n1(-w * 0.5)} ${n1(h * 0.28)}q${n1(-w * 0.25)} ${n1(h * 0.1)} ${n1(-w * 0.5)} ${n1(-h * 0.33)}Z" fill="${color}" opacity="${opacity}"/>`;

/** A passing flyer, caught mid-air with its lamps on. `dir` is -1 when it heads left. */
export const flyer = (c, x, y, k, { body = "#04202B", glass = "#6FE9DA", dir = -1 } = {}) =>
  glow(c, x + 30 * k * dir, y + 3 * k, 46 * k, 20 * k, "#FFF3C4", 0.9) + glow(c, x - 32 * k * dir, y + 2 * k, 22 * k, 12 * k, "#FF2E5E", 0.9) +
  `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(-k * dir * 10) / 10} ${k})"><path d="M-34 3L-26-5L-8-8L6-15L20-13L33-4L35 4L22 8H-24Z" fill="${body}"/><path d="M-5-8L7-13L17-11L21-6Z" fill="${glass}"/><path d="M-36 1h7v3h-7Z" fill="#FFF9DC"/><path d="M31-1h5v3h-5Z" fill="#FF5A7E"/><path d="M-18 8h10v3h-10ZM12 8h10v3h-10Z" fill="#8DFFF2"/></g>`;

/** Comic halftone: rows of dots that shrink from `r` to nothing going up (or down) from y. */
export function halftone(x, y, w, rows, color, { gap = 9, r = 3.4, up = true } = {}) {
  let out = "";
  for (let j = 0; j < rows; j++) {
    let d = "";
    for (let px = x + (j % 2 ? gap / 2 : 0); px <= x + w; px += gap) d += `M${n1(px)} ${n1(y + (up ? -j : j) * gap * 0.87)}h0`;
    out += `<path d="${d}" stroke-width="${n1(r * 2 * (1 - j / rows))}"/>`;
  }
  return `<g stroke="${color}" stroke-linecap="round">${out}</g>`;
}
