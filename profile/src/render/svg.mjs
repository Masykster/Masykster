// SVG shell shared by every card.
//
// Each file carries 8px of transparent padding on every side, so tiles placed side by side or
// stacked in the README meet with an even 16px gap. Card drawings use their own coordinates:
// (0,0) is the card's top-left corner and the card is (w-16) x (h-16).
import { R } from "./theme.mjs";

export const PAD = 8;

export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Motion is CSS only, plays once, and is switched off entirely for prefers-reduced-motion.
// Elements hold their final state when no animation runs, so nothing stays hidden.
const MOTION = `
@media (prefers-reduced-motion: no-preference) {
  .rise { animation: rise .7s cubic-bezier(.2,.7,.2,1) both; animation-delay: var(--d, 0s); }
  .grow { transform-box: fill-box; transform-origin: left center; animation: grow .9s cubic-bezier(.2,.7,.2,1) both; animation-delay: var(--d, 0s); }
  .pop  { transform-box: fill-box; transform-origin: center; animation: pop .45s cubic-bezier(.2,.9,.3,1.25) both; animation-delay: var(--d, 0s); }
  .fade { animation: fade .9s ease-out both; animation-delay: var(--d, 0s); }
  @keyframes rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  @keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes pop  { from { opacity: 0; transform: scale(.4); } to { opacity: 1; transform: scale(1); } }
  @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
}`;

/** Inline style that staggers an animation. */
export const delay = (seconds) => `style="--d:${seconds.toFixed(2)}s"`;

/**
 * @param w,h     full SVG size including the 16px of padding
 * @param body    drawing in card coordinates
 * @param title   accessible name
 * @param o.bg    card fill ("none" for a transparent heading tile)
 * @param o.stroke card outline colour, or null
 * @param o.decor  decorative layer, clipped to the card shape
 * @param o.defs   gradients, patterns, masks
 */
export function svgCard(w, h, body, title, { bg, stroke = null, r = R.card, decor = "", defs = "", css = "" } = {}) {
  const cw = w - PAD * 2;
  const ch = h - PAD * 2;
  const outline = stroke ? ` stroke="${stroke}" stroke-width="1"` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">` +
    `<title id="t">${esc(title)}</title>` +
    `<defs><clipPath id="card"><rect width="${cw}" height="${ch}" rx="${r}"/></clipPath>${defs}</defs>` +
    `<style>${MOTION}${css}</style>` +
    `<g transform="translate(${PAD} ${PAD})">` +
    `<rect x=".5" y=".5" width="${cw - 1}" height="${ch - 1}" rx="${r}" fill="${bg}"${outline}/>` +
    (decor ? `<g clip-path="url(#card)">${decor}</g>` : "") +
    body +
    `</g></svg>\n`
  );
}

/** Card size in card coordinates for a given tile size. */
export const inner = (w, h) => ({ cw: w - PAD * 2, ch: h - PAD * 2 });
