// Loud card, identical in light and dark: ink background, the name in two lines with a recurring
// shine on the second, a pulsing status pill, and a cluster of shapes on the right.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize, truncate } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco } from "../render/motion.mjs";
import { shape, sq, n2 } from "../render/shapes.mjs";
import { caption, pill } from "./kit.mjs";

const C = LOUD.hero;
const W = 900;
const H = 460;
const P = 40;
const TEXT_W = 520; // the left column; shapes own the right side

export function tiles({ profile }) {
  return [
    {
      key: "hero",
      slot: "full",
      group: "hero",
      href: profile.website,
      alt: `${profile.name}, ${profile.headline}`,
      draw: () => draw(profile),
    },
  ];
}

function statusPill(p) {
  const size = 12.5;
  const h = 30;
  const lead = 18;
  const w = measure("textSemi", p.status, size) + 13 * 2 + lead;
  const markup =
    sq(0, 0, w, h, { r: "pill", fill: PAL.butter }) +
    `<circle cx="17" cy="15" r="4" fill="${PAL.ink}"/>` +
    `<circle class="pulse" style="animation-delay:1.4s" cx="17" cy="15" r="4" fill="${PAL.ink}"/>` +
    text("textSemi", p.status, 13 + lead, h / 2 + size * 0.36, size, { fill: PAL.ink });
  return { w, markup };
}

function draw(p) {
  const { cw, ch } = inner(W, H);
  const c = canvas("hero");
  const m = motion();
  let b = "";

  b += m.rise(caption(`github.com/${p.handle.toLowerCase()}`, P, P + 14, C.accent));
  if (p.status) {
    const s = statusPill(p);
    b += m.pop(s.markup, { x: cw - P - s.w, y: P - 10, extra: 0.25 });
  }

  // Name in two lines. The second line is orange and a soft highlight sweeps across it every few
  // seconds: a gradient bar clipped to the glyph outlines.
  const [first, ...rest] = p.name.split(" ");
  const last = rest.join(" ");
  const size = Math.min(fitSize("display", first, 96, TEXT_W), last ? fitSize("display", last, 96, TEXT_W) : 96);
  const y1 = P + 34 + size * 0.78;
  const y2 = y1 + size * 0.9;
  b += m.rise(text("display", first, P - 3, y1, size, { fill: C.fg }));
  if (last) {
    // The clip reuses the visible outline through <use> instead of a second copy of the path.
    const nameId = c.id("last");
    const lastPath = text("display", last, P - 3, y2, size, { fill: C.accent, id: nameId });
    const lw = measure("display", last, size);
    const clip = c.id("name");
    const grad = c.id("shine");
    c.def(`<clipPath id="${clip}"><use href="#${nameId}"/></clipPath>`);
    c.def(
      `<linearGradient id="${grad}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/>` +
        `<stop offset=".5" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    );
    const sweep =
      `<g clip-path="url(#${clip})"><g transform="skewX(-18)">` +
      `<rect class="shine" style="--to:${n2(lw + 360)}px;animation-delay:1.3s" x="${n2(P - 140)}" y="${n2(y2 - size)}" width="130" height="${n2(size * 1.35)}" fill="url(#${grad})"/>` +
      `</g></g>`;
    b += m.rise(lastPath + sweep);
  }

  let y = y2 + 54;
  b += m.rise(text("displaySemi", p.headline, P, y, 26, { fill: C.fg }));
  y += 28;
  b += m.rise(text("text", truncate("text", p.tagline, 15, TEXT_W + 20), P, y, 15, { fill: C.sub }));

  y += 20;
  let px = P;
  for (const f of p.focus) {
    const chip = pill(f, { fill: PAL.ink2, color: C.fg, stroke: "#3A2E24" });
    if (px + chip.w > P + TEXT_W) break;
    b += m.rise(chip.markup, { x: px, y });
    px += chip.w + 8;
  }

  // Meta line pinned to the bottom, separated by orange dots.
  const metaY = ch - P + 4;
  let mx = P;
  [p.location, p.website.replace(/^https?:\/\//, "").replace(/\/$/, ""), p.email].forEach((item, i) => {
    if (i) {
      b += m.fade(`<circle cx="${n2(mx + 8)}" cy="${n2(metaY - 4)}" r="2.2" fill="${C.accent}"/>`);
      mx += 24;
    }
    b += m.fade(caption(item, mx, metaY, C.sub));
    mx += measure("mono", item, 12) + 8;
  });

  const code = text("monoBold", "</>", cw - 318, 126, 22, { fill: PAL.ink, anchor: "middle" });
  const decor =
    deco(shape.blob(c, cw - 150, 130, 170, PAL.cobalt, 0.6), "fade", 0) +
    deco(shape.disc(cw - 175, 205, 116, PAL.orange), "pop", 0.15, "float") +
    shape.rings(cw - 175, 205, 134, PAL.paper, { n: 3, gap: 16, sw: 1.3, opacity: 0.2, draw: 0.5 }) +
    deco(shape.block(cw - 290, 372, 100, -14, PAL.cobalt, 26), "spin", 0.3) +
    deco(shape.wedge(cw, ch, 160, PAL.butter, 180, 270), "drift", 0.4) +
    deco(shape.sparkle(cw - 62, 330, 30, PAL.paper), "spin", 0.6, "twirl") +
    deco(shape.capsule(cw - 318, 118, 112, 46, -12, PAL.paper, code), "pop", 0.75, "float2") +
    deco(shape.dots(cw - 440, 26, 5, 3, 14, PAL.paper, 1.8, 0.3), "fade", 0.5) +
    shape.grain(c, cw, ch, 0.06);

  return {
    h: H,
    body: b,
    decor,
    defs: c.defs(),
    bg: C.bg,
    stroke: "#2E251D", // keeps the card edge visible on GitHub's near-black dark theme
    title: `${p.name}, ${p.headline}. ${p.tagline}`,
  };
}
