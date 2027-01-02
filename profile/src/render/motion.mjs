// Motion: CSS only, inside each SVG. Entrances play once; a few decorative loops (float, twirl,
// turn, twinkle, pulse, shine) keep going. `prefers-reduced-motion: reduce` switches every animation off.
//
// Rule that keeps this simple: the markup always holds the FINAL state and keyframes only describe
// where things come FROM. With no animation (reduced motion, a static renderer) the card is complete.
//
// Entrances use fill mode `backwards`: the "from" state holds during the delay and the effect is
// dropped the moment the animation ends. Keeping it applied (`both`) leaves Chrome compositing the
// element as a resampled layer for good, which visibly softens text after it has landed.
// Draw-on lines follow the same rule: the dash pattern exists only inside the keyframes, so once
// drawn, or when never animated, a line is an ordinary solid stroke. The pattern is one dash and a
// gap three times as long, started just past one full dash, so no sliver of the next dash can wrap
// onto the end of the path (with round caps that would show as a dot before drawing starts).
//
// CSS `transform` replaces an SVG element's transform attribute, so an animated element never
// carries its own transform: an outer <g> positions, an inner <g class> animates.
import { n2 } from "./shapes.mjs";
import { measure, inkBounds, GLYPH_UNITS } from "./text.mjs";

export const CSS = `
.rise{animation:rise .8s cubic-bezier(.22,1,.36,1) backwards}
.fade{animation:fade .9s ease-out backwards}
.pop{transform-box:fill-box;transform-origin:center;animation:pop .75s cubic-bezier(.34,1.56,.64,1) backwards}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 1s cubic-bezier(.34,1.4,.64,1) backwards}
.grow{transform-box:fill-box;transform-origin:50% 100%;animation:grow .8s cubic-bezier(.22,1,.36,1) backwards}
.sweep{transform-box:fill-box;transform-origin:0 50%;animation:sweep .9s cubic-bezier(.65,0,.35,1) backwards}
.roll{animation:roll 1.2s cubic-bezier(.16,1,.3,1) backwards}
.draw{animation:draw 1.3s cubic-bezier(.65,0,.35,1) backwards}
.float{animation:float 6.5s ease-in-out infinite alternate}
.float2{animation:float2 8s ease-in-out infinite alternate}
.twirl{transform-box:fill-box;transform-origin:center;animation:twirl 24s linear infinite}
.turn{transform-box:fill-box;transform-origin:center;transform:scaleX(var(--k));animation:turn 16s cubic-bezier(.364,0,.636,1) infinite}
.twinkle{transform-box:fill-box;transform-origin:center;animation:twinkle 3.6s ease-in-out infinite alternate}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.2s cubic-bezier(.2,.6,.4,1) infinite}
.shine{animation:shine 6.5s cubic-bezier(.45,0,.2,1) infinite}
@keyframes rise{from{opacity:0;transform:translateY(16px)}}
@keyframes fade{from{opacity:0}}
@keyframes pop{from{opacity:0;transform:scale(.3)}}
@keyframes spin{from{opacity:0;transform:rotate(-70deg) scale(.4)}}
@keyframes grow{from{transform:scaleY(0)}}
@keyframes sweep{from{transform:scaleX(0)}}
@keyframes roll{from{transform:translateY(var(--from))}}
@keyframes draw{from{stroke-dasharray:1 3;stroke-dashoffset:1.02}to{stroke-dasharray:1 3;stroke-dashoffset:0}}
@keyframes float{to{transform:translate(5px,-8px)}}
@keyframes float2{to{transform:translate(-7px,6px) rotate(5deg)}}
@keyframes twirl{to{transform:rotate(360deg)}}
@keyframes turn{from{transform:scaleX(1)}to{transform:scaleX(-1)}}
@keyframes twinkle{to{transform:scale(.6)}}
@keyframes pulse{0%{opacity:.6;transform:scale(1)}80%,100%{opacity:0;transform:scale(2.8)}}
@keyframes shine{0%{transform:translateX(0)}24%,100%{transform:translateX(var(--to))}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

const sec = (s) => `${s.toFixed(2)}s`;

/** Wrap content in one animation with an explicit delay. */
export const at = (kind, content, delay) => `<g class="${kind}" style="animation-delay:${sec(delay)}">${content}</g>`;

/** Translate without animating (animated groups must not carry a transform of their own). */
export const place = (x, y, content) => `<g transform="translate(${n2(x)} ${n2(y)})">${content}</g>`;

/**
 * Per-card stagger: every call takes the next slot, `gap` seconds apart, so reading order and
 * entrance order match. Optional x/y translate the content from an outer group.
 */
export function motion(start = 0.05, gap = 0.06) {
  let i = 0;
  const next = (extra = 0) => start + i++ * gap + extra;
  const make = (kind) => (content, { x = 0, y = 0, delay = null, extra = 0 } = {}) => {
    const inner = at(kind, content, delay ?? next(extra));
    return x || y ? place(x, y, inner) : inner;
  };
  return {
    next,
    rise: make("rise"),
    fade: make("fade"),
    pop: make("pop"),
    spin: make("spin"),
  };
}

/**
 * Decorative shape: an entrance, then optionally a loop on an inner group (float, float2, twirl)
 * that starts once the entrance has settled.
 */
export function deco(content, kind, delay, loop = null) {
  const inner = loop ? `<g class="${loop}" style="animation-delay:${sec(delay + 1.1)}">${content}</g>` : content;
  return at(kind, inner, delay);
}

/** Attributes that make a stroked path or circle draw itself on (see the note at the top). */
export const drawOn = (delay) => ` pathLength="1" class="draw" style="animation-delay:${sec(delay)}"`;

/** Progress ring: a real arc from 12 o'clock clockwise to pct (0..1) that draws itself on. */
export function ring(cx, cy, r, pct, { color, track, trackOpacity = 1, sw = 10, delay = 0.4 }) {
  const p = Math.max(0, Math.min(1, pct));
  const top = `M${n2(cx)} ${n2(cy - r)}`;
  let d = null;
  if (p >= 0.9999) d = `${top}A${n2(r)} ${n2(r)} 0 1 1 ${n2(cx)} ${n2(cy + r)}A${n2(r)} ${n2(r)} 0 1 1 ${n2(cx)} ${n2(cy - r)}`;
  else if (p > 0) {
    const a = 2 * Math.PI * p;
    d = `${top}A${n2(r)} ${n2(r)} 0 ${p > 0.5 ? 1 : 0} 1 ${n2(cx + r * Math.sin(a))} ${n2(cy - r * Math.cos(a))}`;
  }
  return (
    at("fade", `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" fill="none" stroke="${track}" stroke-width="${sw}"${trackOpacity !== 1 ? ` stroke-opacity="${n2(trackOpacity)}"` : ""}/>`, Math.max(0, delay - 0.3)) +
    (d ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"${drawOn(delay)}/>` : "")
  );
}

/** One glyph from the card's atlas, placed with its baseline at y. */
export const glyphUse = (c, font, ch, x, y, size, fill) =>
  `<use href="#${c.glyph(font, ch)}" transform="translate(${n2(x)} ${n2(y)}) scale(${n2(size / GLYPH_UNITS)})" fill="${fill}"/>`;

/**
 * Odometer: every digit is a 0-9 column clipped to the number's box. The column is laid out so the
 * real digit sits on the baseline (the final state); the animation starts it shifted by
 * --from = digit * pitch, which shows a 0, and rolls it up into place. Left digits land first.
 * The clip window hugs the measured ink of the glyphs involved, so a digit in transit never shows
 * over the text above or below the number. `attrs` goes on the group, so an outline given there is
 * inherited by every digit; `pad` (in em) widens the window to make room for it.
 */
export function rollNumber(c, x, y, str, { font = "display", size, fill, anchor = "start", delay = 0.25, stagger = 0.08, attrs = "", pad = 0.04 }) {
  const s = String(str);
  const total = measure(font, s, size);
  const x0 = anchor === "end" ? x - total : anchor === "middle" ? x - total / 2 : x;
  const pitch = size * 1.2;
  const ink = inkBounds(font, `0123456789${s}`);
  const top = y - (ink.top + pad) * size;
  const bottom = y - (ink.bottom - pad) * size;
  const clip = c.id("roll");
  c.def(`<clipPath id="${clip}"><rect x="${n2(x0 - size * 0.15)}" y="${n2(top)}" width="${n2(total + size * 0.3)}" height="${n2(bottom - top)}"/></clipPath>`);
  let out = `<g clip-path="url(#${clip})"${attrs}>`;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const cx = x0 + measure(font, s.slice(0, i), size);
    if (/\d/.test(ch)) {
      const d = Number(ch);
      const slot = measure(font, ch, size);
      let col = "";
      for (let k = 0; k <= 9; k++) col += glyphUse(c, font, String(k), cx + (slot - measure(font, String(k), size)) / 2, y + (k - d) * pitch, size, fill);
      out += `<g class="roll" style="--from:${n2(d * pitch)}px;animation-delay:${sec(delay + n++ * stagger)}">${col}</g>`;
    } else if (ch !== " ") out += glyphUse(c, font, ch, cx, y, size, fill);
  }
  return out + `</g>`;
}
