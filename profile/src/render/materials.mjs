// Y2K materials: moulded plastic, gel, chrome and backlit LCD glass, all built from plain vector
// gradients. `c` is the card canvas (ids and defs, see canvas.mjs); shared gradients are defined
// once per card through c.once().
import { GEL, PAL, R } from "./theme.mjs";
import { sq, squirclePath, n2 } from "./shapes.mjs";
import { text, inkBounds, GLYPH_UNITS } from "./text.mjs";

const stops = (list) =>
  list.map(([at, color, op]) => `<stop offset="${at}" stop-color="${color}"${op == null ? "" : ` stop-opacity="${op}"`}/>`).join("");

/** Top-to-bottom gradient over the shape it fills. Returns a fill value. */
export const vertical = (c, key, list) =>
  `url(#${c.once(key, (id) => `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">${stops(list)}</linearGradient>`)})`;

// ---------- plastic shell

/** Card plastic: light falls from (x, y) (fractions of the card) and fades from hi through bg to lo. */
export const plastic = (c, { hi, bg, lo }, { x = 0.3, y = 0, r = 1.05 } = {}) =>
  `url(#${c.once("plastic", (id) => `<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}">${stops([[0, hi], [0.5, bg], [1, lo]])}</radialGradient>`)})`;

/** Fine horizontal ribs, as on the iMac bezel and early Aqua windows. */
export function pinstripe(c, w, h, color = "#fff", opacity = 0.06) {
  const id = c.once(`pin${color}`, (i) => `<pattern id="${i}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.6" fill="${color}"/></pattern>`);
  return `<rect width="${n2(w)}" height="${n2(h)}" fill="url(#${id})" opacity="${opacity}"/>`;
}

/** Moulded edge: a lit line just inside the top of the card that turns into a shade at the bottom. */
export function rim(c, w, h, { r = R.card, light = 0.85, shade = 0.35 } = {}) {
  const g = vertical(c, `rim${light}${shade}`, [[0, "#fff", light], [0.35, "#fff", light * 0.25], [0.7, PAL.ink, 0], [1, PAL.ink, shade]]);
  return `<path d="${squirclePath(1.5, 1.5, w - 3, h - 3, r - 1.5)}" fill="none" stroke="${g}" stroke-width="3"/>`;
}

// ---------- gel

const gloss = (c) => vertical(c, "gloss", [[0, "#fff", 0.95], [1, "#fff", 0.18]]);
const gelFill = (c, tone) => vertical(c, `gel${tone}`, [[0, GEL[tone].deep], [0.5, GEL[tone].base], [1, GEL[tone].glow]]);

/** The soft highlight over the upper half of anything wet-looking. */
export const sheen = (c, x, y, w, h, { r = "pill", opacity = 1 } = {}) => {
  const inset = Math.min(h * 0.16, 6);
  const hh = h * 0.44;
  return `<g opacity="${opacity}">${sq(x + inset, y + Math.min(2, h * 0.07), w - inset * 2, hh, { r: r === "pill" ? "pill" : Math.max(2, r - 2), fill: gloss(c) })}</g>`;
};

/** Gel button body: saturated at the top, glowing at the bottom, with a highlight. */
export const gel = (c, tone, x, y, w, h, { r = "pill" } = {}) =>
  sq(x, y, w, h, { r, fill: gelFill(c, tone), stroke: GEL[tone].edge, sw: 1 }) + sheen(c, x, y, w, h, { r, opacity: 0.8 });

/** Gel for a whole card: fill, outline and highlight for svgCard. */
export const gelCard = (c, tone, w, h, r) => ({ bg: gelFill(c, tone), stroke: GEL[tone].edge, decor: sheen(c, 0, 0, w, h, { r: r >= h / 2 ? "pill" : r, opacity: 0.85 }) });

/** Glossy ball in any colour. */
export function orb(c, cx, cy, r, color, { edge = null } = {}) {
  const shade = c.once("orb", (id) => `<radialGradient id="${id}" cx=".5" cy=".86" r=".95">${stops([[0, "#fff", 0.75], [0.42, "#fff", 0], [0.75, PAL.ink, 0], [1, PAL.ink, 0.45]])}</radialGradient>`);
  const ring = edge ? ` stroke="${edge}" stroke-width="1"` : "";
  return (
    `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" fill="${color}"/>` +
    `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" fill="url(#${shade})"${ring}/>` +
    `<ellipse cx="${n2(cx)}" cy="${n2(cy - r * 0.48)}" rx="${n2(r * 0.64)}" ry="${n2(r * 0.4)}" fill="${gloss(c)}"/>`
  );
}

// ---------- glass

/** Recessed LCD panel with a lit lower lip. */
export function lcd(c, x, y, w, h, { r = 16 } = {}) {
  const fill = vertical(c, "lcd", [[0, "#030A1C"], [0.25, PAL.lcd], [1, "#0C2A55"]]);
  const lip = vertical(c, "lip", [[0, "#000", 0.55], [0.5, "#fff", 0.1], [1, "#fff", 0.75]]);
  return sq(x - 1.5, y - 1.5, w + 3, h + 3, { r: r + 1.5, fill: lip }) + sq(x, y, w, h, { r, fill });
}

/** Scanlines over an LCD panel; drawn last, over the readout. */
export function scanlines(c, x, y, w, h, { r = 16 } = {}) {
  const id = c.once("scan", (i) => `<pattern id="${i}" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1" fill="#000" fill-opacity=".22"/></pattern>`);
  return sq(x, y, w, h, { r, fill: `url(#${id})` });
}

/** Glass tube around `fill` (markup in card coordinates, clipped to the tube). */
export function tube(c, x, y, w, h, fill, { back = "#fff", backOpacity = 0.22, edge = PAL.ink, edgeOpacity = 0.45, r = "pill" } = {}) {
  const rr = r === "pill" ? Math.min(w, h) / 2 : r;
  const clip = c.id("tube");
  c.def(`<clipPath id="${clip}"><path d="${squirclePath(x, y, w, h, rr)}"/></clipPath>`);
  const tall = h > w;
  const shine = tall
    ? sq(x + w * 0.16, y + w * 0.2, w * 0.26, h - w * 0.4, { r: w * 0.13, fill: "#fff", opacity: 0.5 })
    : sq(x + h * 0.3, y + h * 0.12, w - h * 0.6, h * 0.36, { r: h * 0.18, fill: "#fff", opacity: 0.5 });
  return (
    sq(x, y, w, h, { r: rr, fill: back, opacity: backOpacity }) +
    `<g clip-path="url(#${clip})">${fill}</g>` +
    shine +
    `<path d="${squirclePath(x, y, w, h, rr)}" fill="none" stroke="${edge}" stroke-opacity="${edgeOpacity}" stroke-width="1.2"/>`
  );
}

// ---------- chrome

// The reflection of a horizon: sky, a bright line, dark ground, bounce light.
const METAL = {
  chrome: [[0, "#FFFFFF"], [0.3, "#D3E5FF"], [0.47, "#86ABEC"], [0.5, "#FFFFFF"], [0.54, "#31479E"], [0.7, "#86A4E6"], [0.9, "#EAF3FF"], [1, "#FFFFFF"]],
  molten: [[0, "#FFF6DE"], [0.3, "#FFD08A"], [0.47, "#FFA436"], [0.5, "#FFF4DC"], [0.54, "#D65200"], [0.7, "#FF8A1E"], [0.9, "#FFCB7D"], [1, "#FFE9C4"]],
};
const metalFill = (c, tone, key, y1, y2) =>
  `url(#${c.once(key, (id) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${n2(y1)}" y2="${n2(y2)}">${stops(METAL[tone])}</linearGradient>`)})`;
const outline = (color, sw) => ` stroke="${color}" stroke-width="${n2(sw)}" stroke-linejoin="round" paint-order="stroke"`;
const capHeight = (font) => inkBounds(font, "H").top;

/** Chrome lettering: the metal gradient runs from cap height to baseline, over a dark outline. */
export const metalText = (c, font, str, x, y, size, { tone = "chrome", edge = PAL.ink, sw = size * 0.085, ...o } = {}) =>
  text(font, str, x, y, size, { ...o, fill: metalFill(c, tone, `metal${tone}${n2(y)}${n2(size)}`, y - capHeight(font) * size, y), attrs: outline(edge, sw) });

/** Options that turn rollNumber() into chrome. Digits come from the glyph atlas, hence atlas units. */
export const metalDigits = (c, font = "display", { tone = "chrome", edge = PAL.ink, sw = 0.085 } = {}) => ({
  fill: metalFill(c, tone, `digits${tone}${font}`, -capHeight(font) * GLYPH_UNITS, 0),
  attrs: outline(edge, sw * GLYPH_UNITS),
  pad: 0.04 + sw / 2,
});

/** Polished ring: a dark-edged band whose reflection flips between its outer and inner lip. */
export function bezel(c, cx, cy, r, sw = 12) {
  const a = vertical(c, "bezelA", [[0, "#FFFFFF"], [0.3, "#B9C9DE"], [0.5, "#5A6C8C"], [0.56, "#E9F0F8"], [1, "#8596B2"]]);
  const b = vertical(c, "bezelB", [[0, "#7788A5"], [0.5, "#F4F8FC"], [1, "#FFFFFF"]]);
  const ring = (rr, w, s) => `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(rr)}" fill="none" stroke="${s}" stroke-width="${n2(w)}"/>`;
  return ring(r, sw + 2, PAL.ink) + ring(r, sw, a) + ring(r - sw * 0.32, sw * 0.3, b);
}

/** Brushed silver panel, used for the docks along the bottom of the hero and footer. */
export function silver(c, d, w, h) {
  const fill = vertical(c, "silver", [[0, "#FFFFFF"], [0.12, "#DFE7F0"], [0.6, "#C3CEDC"], [1, "#A3B1C5"]]);
  const clip = c.id("dock");
  c.def(`<clipPath id="${clip}"><path d="${d}"/></clipPath>`);
  return (
    `<path d="${d}" fill="${fill}" stroke="${PAL.ink}" stroke-width="2"/>` +
    `<g clip-path="url(#${clip})">${pinstripe(c, w, h, PAL.ink, 0.05)}<path d="${d}" fill="none" stroke="#fff" stroke-width="5" stroke-opacity=".85"/></g>`
  );
}

// ---------- objects

/** Wireframe globe behind glass. Meridians are ellipses squeezed by cos(longitude); .turn spins them. */
export function globe(c, cx, cy, r, { line = PAL.aqua, tilt = -16 } = {}) {
  const sky = c.once("globe", (id) => `<radialGradient id="${id}" cx=".5" cy=".95" r="1">${stops([[0, "#35B6FF"], [0.45, "#0B46C8"], [1, "#030B33"]])}</radialGradient>`);
  const clip = c.id("globe");
  c.def(`<clipPath id="${clip}"><circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}"/></clipPath>`);
  let lat = "";
  for (const deg of [-60, -40, -20, 0, 20, 40, 60]) {
    const a = (deg * Math.PI) / 180;
    lat += `M${n2(cx - r * Math.cos(a))} ${n2(cy + r * Math.sin(a))}h${n2(2 * r * Math.cos(a))}`;
  }
  const n = 6;
  let mer = "";
  for (let i = 0; i < n; i++) {
    const k = Math.cos(((i + 0.5) / n) * Math.PI);
    mer += `<circle class="turn" style="--k:${n2(k)};animation-delay:${n2((-16 * (i + 0.5)) / n)}s" cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" vector-effect="non-scaling-stroke"/>`;
  }
  return (
    `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" fill="url(#${sky})"/>` +
    `<g clip-path="url(#${clip})"><g transform="rotate(${tilt} ${n2(cx)} ${n2(cy)})" fill="none" stroke="${line}" stroke-width="1.5" stroke-opacity=".85"><path d="${lat}"/>${mer}</g></g>` +
    `<ellipse cx="${n2(cx)}" cy="${n2(cy - r * 0.5)}" rx="${n2(r * 0.74)}" ry="${n2(r * 0.42)}" fill="${gloss(c)}" opacity=".5"/>`
  );
}

/**
 * Dot-com swoosh: an orbit whose band swells at the front. Returns { back, front } so an object can
 * sit inside it: draw back, then the object, then front.
 */
export function swoosh(c, cx, cy, rx, ry, { tone = "tangerine", weight = 12, tilt = -18 } = {}) {
  const arc = (sweepDown, x, y) => `A${n2(x)} ${n2(y)} 0 0 ${sweepDown ? 1 : 0} `;
  const L = n2(cx - rx), Rx = n2(cx + rx), Y = n2(cy);
  const band = (front) => {
    const s = front ? 0 : 1;
    const thin = front ? weight : weight * 0.28;
    return `M${L} ${Y}${arc(s, rx, ry)}${Rx} ${Y}${arc(!s, rx, Math.max(1, ry - thin))}${L} ${Y}Z`;
  };
  const wrap = (d) => `<g transform="rotate(${tilt} ${n2(cx)} ${n2(cy)})"><path d="${d}" fill="${gelFill(c, tone)}" stroke="${GEL[tone].edge}" stroke-width="1" stroke-linejoin="round"/></g>`;
  return { back: wrap(band(false)), front: wrap(band(true)) };
}

/** Compact disc: silver with two blurred fans of diffraction colour. */
export function cd(c, cx, cy, r) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const pt = (deg, rr) => `${n2(cx + rr * Math.cos(rad(deg)))} ${n2(cy + rr * Math.sin(rad(deg)))}`;
  const hub = r * 0.34;
  const base = c.once("cd", (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stops([[0, "#F7FAFF"], [0.35, "#AEBBD0"], [0.5, "#F2F6FC"], [0.68, "#98A7C0"], [1, "#E6EDF7"]])}</linearGradient>`);
  const blur = c.once("cdblur", (id) => `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${n2(r * 0.045)}"/></filter>`);
  const clip = c.id("cd");
  c.def(`<clipPath id="${clip}"><path clip-rule="evenodd" d="M${n2(cx - r)} ${n2(cy)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0ZM${n2(cx - hub)} ${n2(cy)}a${n2(hub)} ${n2(hub)} 0 1 0 ${n2(2 * hub)} 0a${n2(hub)} ${n2(hub)} 0 1 0 ${n2(-2 * hub)} 0Z"/></clipPath>`);
  const hues = ["#FF4F8B", "#FF9A2E", "#FFE94A", "#62F08A", "#3FD9FF", "#5A7BFF", "#B45CFF"];
  const step = 11;
  let fan = "";
  for (const start of [20, 200]) hues.forEach((h, i) => (fan += `<path d="M${n2(cx)} ${n2(cy)}L${pt(start + i * step, r * 1.1)}L${pt(start + (i + 1.3) * step, r * 1.1)}Z" fill="${h}"/>`));
  const ring = (rr, color, op, sw = 1) => `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(rr)}" fill="none" stroke="${color}" stroke-opacity="${op}" stroke-width="${sw}"/>`;
  return (
    `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" fill="url(#${base})"/>` +
    `<g clip-path="url(#${clip})"><g filter="url(#${blur})" opacity=".8">${fan}</g></g>` +
    ring(r - 1, "#fff", 0.9, 2) + ring(r, PAL.ink, 0.6) + ring(r * 0.94, "#fff", 0.6) + ring(hub, "#fff", 0.9, 1.5) +
    `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(hub - 2)}" fill="#DCE6F4"/>` + ring(r * 0.24, "#8C9BB5", 0.9) +
    `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r * 0.13)}" fill="${PAL.ink}"/>`
  );
}

/** Lens-flare star: a slim four-point sparkle with a hot core. */
export function flare(c, cx, cy, r, color = "#fff") {
  const g = c.once(`flare${color}`, (id) => `<radialGradient id="${id}">${stops([[0, color, 0.9], [0.4, color, 0.25], [1, color, 0]])}</radialGradient>`);
  const q = r * 0.05;
  const p = (x, y) => `${n2(cx + x)} ${n2(cy + y)}`;
  return (
    `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r * 0.7)}" fill="url(#${g})"/>` +
    `<path d="M${p(0, -r)}Q${p(q, -q)} ${p(r, 0)}Q${p(q, q)} ${p(0, r)}Q${p(-q, q)} ${p(-r, 0)}Q${p(-q, -q)} ${p(0, -r)}Z" fill="${color}"/>`
  );
}

/** Speaker holes drilled into a panel, each with a lit lower edge. */
export function grille(x, y, cols, rows, gap, r = 2) {
  let d = "";
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) d += `M${n2(x + i * gap + (j % 2 ? gap / 2 : 0))} ${n2(y + j * gap * 0.87)}h0`;
  const dots = (dy, color, op) => `<path transform="translate(0 ${dy})" d="${d}" stroke="${color}" stroke-opacity="${op}" stroke-width="${r * 2}" stroke-linecap="round"/>`;
  return dots(1, "#fff", 0.9) + dots(0, PAL.ink, 0.75);
}
