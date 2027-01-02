// Lettering and interface devices: blade-cut titles, leaning numbers, reticles and panels. `c` is the
// card canvas (ids and defs, see canvas.mjs).
import { PAL } from "./theme.mjs";
import { cut, n2 } from "./shapes.mjs";
import { text, measure, inkBounds } from "./text.mjs";
import { rollNumber } from "./motion.mjs";
import { ramp } from "./scene.mjs";

/** Targeting reticle: a broken ring, four ticks and a centre dot. */
export function reticle(cx, cy, r, color, sw = 2) {
  const C = 2 * Math.PI * r;
  return (
    `<g fill="none" stroke="${color}" stroke-width="${sw}"><circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" stroke-dasharray="${n2(C / 6)} ${n2(C / 12)}"/>` +
    `<path d="M${n2(cx - r - 7)} ${n2(cy)}h9M${n2(cx + r - 2)} ${n2(cy)}h9M${n2(cx)} ${n2(cy - r - 7)}v9M${n2(cx)} ${n2(cy + r - 2)}v9"/></g>`
  );
}

/**
 * Title lettering: heavy capitals leaning into the run, struck through by a blade. The cut is real:
 * each line is clipped into two halves that have slid apart, and the edges smear into speed lines.
 * A strip of the line jumps sideways every few seconds. Small sizes stay whole, so that they can
 * be read. Draws `str` with its baseline at y.
 */
export function slashed(c, str, x, y, size, { fill, shadow = PAL.ink, edge = PAL.cyan, slide = size * 0.07, tilt = -0.2, at = 0.5, lean = -9, font = "display", delay = 3, smear = true }) {
  const id = c.id("t");
  c.def(text(font, str, x, y, size, { id }));
  const w = measure(font, str, size);
  const cap = inkBounds(font, "H").top * size;
  const L = x - size;
  const R = x + w + size;
  const cut = (px) => y - cap * at + (px - (x + w / 2)) * tilt * (cap / w); // height of the blade at px
  const gap = size * 0.022;
  const half = (edgeL, edgeR, far) => {
    const clip = c.id("half");
    c.def(`<clipPath id="${clip}"><path d="M${n2(L)} ${n2(edgeL)}L${n2(R)} ${n2(edgeR)}V${n2(far)}H${n2(L)}Z"/></clipPath>`);
    return clip;
  };
  const top = half(cut(L) - gap, cut(R) - gap, y - size * 1.4);
  const low = half(cut(L) + gap, cut(R) + gap, y + size * 0.6);
  const use = (dx, dy, color) => `<use href="#${id}"${dx || dy ? ` x="${n2(dx)}" y="${n2(dy)}"` : ""} fill="${color}"/>`;
  const piece = (clip, dx) => `<g clip-path="url(#${clip})"><g transform="translate(${n2(dx)} 0)">${use(-size * 0.028, 0, edge)}${use(0, 0, fill)}</g></g>`;
  const band = c.id("band");
  c.def(`<clipPath id="${band}"><rect x="${n2(L)}" y="${n2(y - cap * 0.86)}" width="${n2(R - L)}" height="${n2(cap * 0.2)}"/></clipPath>`);
  const streak = (px, len, dy, t) => `M${n2(px)} ${n2(cut(px) + dy)}l${n2(len)} ${n2(len * tilt * (cap / w) - t / 2)}v${n2(t)}Z`;
  return (
    `<g transform="translate(${n2(y * Math.tan((-lean * Math.PI) / 180))} 0) skewX(${lean})">` +
    `<g transform="translate(${n2(size * 0.05)} ${n2(size * 0.055)})" opacity=".85">${use(0, 0, shadow)}</g>` +
    (size < 56 ? use(-size * 0.028, 0, edge) + use(0, 0, fill) : piece(top, -slide / 2) + piece(low, slide / 2)) +
    (smear && size >= 56 ? `<path d="${streak(x + w * 0.9, size * 0.95, gap * 2.4, size * 0.035)}${streak(x + w * 0.1, -size * 0.55, -gap * 2.4, size * 0.03)}" fill="${fill}"/>` : "") +
    `<g clip-path="url(#${band})"><g class="glitch" style="animation-delay:${delay}s">${use(0, 0, PAL.magenta)}</g></g></g>`
  );
}

/** Odometer in title lettering: leaning digits over a hard shadow, with one colour edge. */
export function leaningNumber(c, x, y, str, { fill, shadow = PAL.ink, edge = PAL.cyan, size, lean = -9, ...o }) {
  const roll = (dx, dy, color) => rollNumber(c, x + dx, y + dy, str, { ...o, size, fill: color });
  return (
    `<g transform="translate(${n2(y * Math.tan((-lean * Math.PI) / 180))} 0) skewX(${lean})">` +
    (shadow ? roll(size * 0.05, size * 0.05, shadow) : "") + (edge ? roll(-size * 0.03, 0, edge) : "") + roll(0, 0, fill) + `</g>`
  );
}

/** Interface panel: a dark chamfered plate with a hairline frame and bright corner ticks. */
export function plate(c, x, y, w, h, { k = 10, frame = PAL.red, tick = PAL.red, top = "#2A0A20", bottom = "#10060F" } = {}) {
  const len = Math.min(14, w * 0.16);
  return (
    cut(x, y, w, h, { tl: k, br: k }, { fill: ramp(c, [[0, top, 0.95], [1, bottom, 0.95]]), stroke: frame, sw: 1 }) +
    `<path d="M${n2(x)} ${n2(y + k + len)}V${n2(y + k)}L${n2(x + k)} ${n2(y)}h${n2(len)}M${n2(x + w)} ${n2(y + h - k - len)}v${n2(len)}l${-k} ${k}h${n2(-len)}" fill="none" stroke="${tick}" stroke-width="2.6"/>`
  );
}
