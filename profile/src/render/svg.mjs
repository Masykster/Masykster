// SVG shell shared by every card.
//
// Each file carries 8px of transparent padding on every side, so tiles placed side by side or
// stacked in the README meet with an even 16px gap. Card drawings use their own coordinates:
// (0,0) is the card's top-left corner and the card is (w-16) x (h-16).
import { R } from "./theme.mjs";
import { squirclePath } from "./shapes.mjs";
import { CSS } from "./motion.mjs";

export const PAD = 8;

export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * @param w,h      full SVG size including the 16px of padding
 * @param body     drawing in card coordinates
 * @param title    accessible name
 * @param o.bg     card fill ("none" for a transparent heading tile)
 * @param o.stroke card outline colour, or null
 * @param o.r      corner radius of the card squircle (h/2 or more gives a capsule)
 * @param o.decor  decorative layer, clipped to the card shape, drawn under the body
 * @param o.defs   clip paths, filters, gradients and glyphs collected by the card's canvas
 */
export function svgCard(w, h, body, title, { bg, stroke = null, r = R.card, decor = "", defs = "" } = {}) {
  const cw = w - PAD * 2;
  const ch = h - PAD * 2;
  const shape = squirclePath(0, 0, cw, ch, r);
  const edge = stroke ? squirclePath(0.5, 0.5, cw - 1, ch - 1, Math.max(0, r - 0.5)) : null;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">` +
    `<title id="t">${esc(title)}</title>` +
    `<defs><clipPath id="card"><path d="${shape}"/></clipPath>${defs}</defs>` +
    `<style>${CSS}</style>` +
    `<g transform="translate(${PAD} ${PAD})">` +
    `<path d="${shape}" fill="${bg}"/>` +
    (decor ? `<g clip-path="url(#card)">${decor}</g>` : "") +
    (edge ? `<path d="${edge}" fill="none" stroke="${stroke}" stroke-width="1"/>` : "") +
    body +
    `</g></svg>\n`
  );
}

/** Card size in card coordinates for a given tile size. */
export const inner = (w, h) => ({ cw: w - PAD * 2, ch: h - PAD * 2 });
