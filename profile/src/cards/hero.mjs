// Loud card, identical in light and dark: a media-player skin. The name in chrome with a recurring
// shine on the second line, a lime status pill, and a spinning wireframe globe set like a lens into
// the silver dock that carries the contact line.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize, truncate } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco } from "../render/motion.mjs";
import { shape, n2 } from "../render/shapes.mjs";
import { plastic, pinstripe, rim, metalText, silver, globe, bezel, swoosh, orb, gel, flare, grille } from "../render/materials.mjs";
import { caption, pill, dockLine } from "./kit.mjs";

const C = LOUD.hero;
const W = 900;
const H = 460;
const P = 40;
const TEXT_W = 520; // the left column; the globe owns the right side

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

function draw(p) {
  const { cw, ch } = inner(W, H);
  const c = canvas("hero");
  const m = motion();
  let b = "";

  b += m.rise(caption(`github.com/${p.handle.toLowerCase()}`, P, P + 12, C.accent, { size: 13 }));
  if (p.status) {
    const s = pill(c, p.status, { tone: "lime", led: "#1E9E3A" });
    b += m.pop(s.markup, { x: cw - 28 - s.w, y: 24, extra: 0.25 });
  }

  // Name in two lines. A soft highlight sweeps across the second every few seconds: a gradient bar
  // clipped to the glyph outlines.
  const [first, ...rest] = p.name.split(" ");
  const last = rest.join(" ");
  const size = Math.min(fitSize("display", first, 90, TEXT_W), last ? fitSize("display", last, 90, TEXT_W) : 90);
  const y1 = P + 36 + size * 0.74;
  const y2 = y1 + size * 0.98;
  b += m.rise(metalText(c, "display", first, P - 4, y1, size));
  if (last) {
    // The clip reuses the visible outline through <use> instead of a second copy of the path.
    const nameId = c.id("last");
    const lastPath = metalText(c, "display", last, P - 4, y2, size, { tone: "molten", id: nameId });
    const lw = measure("display", last, size);
    const clip = c.id("name");
    const grad = c.id("shine");
    c.def(`<clipPath id="${clip}"><use href="#${nameId}"/></clipPath>`);
    c.def(
      `<linearGradient id="${grad}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/>` +
        `<stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    );
    const sweep =
      `<g clip-path="url(#${clip})"><g transform="skewX(-18)">` +
      `<rect class="shine" style="--to:${n2(lw + 360)}px;animation-delay:1.3s" x="${n2(P - 140)}" y="${n2(y2 - size)}" width="110" height="${n2(size * 1.35)}" fill="url(#${grad})"/>` +
      `</g></g>`;
    b += m.rise(lastPath + sweep);
  }

  let y = y2 + 52;
  b += m.rise(text("wide", p.headline, P, y, fitSize("wide", p.headline, 25, TEXT_W), { fill: C.fg }));
  y += 27;
  b += m.rise(text("text", truncate("text", p.tagline, 16, TEXT_W), P, y, 16, { fill: C.sub }));

  y += 20;
  let px = P;
  for (const f of p.focus) {
    const chip = pill(c, f);
    if (px + chip.w > P + TEXT_W) break;
    b += m.rise(chip.markup, { x: px, y });
    px += chip.w + 8;
  }

  const site = p.website.replace(/^https?:\/\//, "").replace(/\/$/, "");
  b += m.fade(dockLine(c, [p.location, site, p.email], P, ch - 20));

  // The dock runs flat under the text, then swells up to hold the globe.
  const gx = cw - 178;
  const gy = 216;
  const gr = 122;
  const top = ch - 52;
  const dock = `M-4 ${top}H${gx - 210}C${gx - 130} ${top} ${gx - 150} ${ch - 138} ${gx - 62} ${ch - 138}H${cw + 4}V${ch + 4}H-4Z`;
  const orbit = swoosh(c, gx, gy, 176, 46, { tone: "tangerine", weight: 15, tilt: -20 });
  const code = gel(c, "aqua", gx - 74, ch - 68, 88, 38) + text("textSemi", "</>", gx - 30, ch - 42, 20, { fill: PAL.ink, anchor: "middle" });
  const decor =
    pinstripe(c, cw, ch) +
    shape.rings(gx, gy, gr + 34, C.accent, { n: 4, gap: 26, sw: 1.2, opacity: 0.35, draw: 0.4 }) +
    silver(c, dock, cw, ch) +
    grille(cw - 92, ch - 62, 5, 4, 13, 2.4) +
    deco(orbit.back + globe(c, gx, gy, gr) + bezel(c, gx, gy, gr + 6, 13) + orbit.front, "pop", 0.15) +
    deco(orb(c, gx - 166, 352, 19, PAL.aqua, { edge: PAL.ink }), "pop", 0.55, "float") +
    deco(orb(c, gx - 150, 92, 11, PAL.lime, { edge: PAL.ink }), "pop", 0.65, "float2") +
    deco(code, "pop", 0.7) +
    deco(flare(c, gx + 92, 122, 34), "spin", 0.8, "twinkle") +
    deco(flare(c, gx - 146, 150, 13), "spin", 0.95, "twinkle") +
    rim(c, cw, ch);

  return {
    h: H,
    body: b,
    decor,
    bg: plastic(c, C, { x: 0.72, y: 0.35, r: 0.8 }),
    stroke: PAL.ink,
    title: `${p.name}, ${p.headline}. ${p.tagline}`,
    defs: c.defs(), // last: everything above may still add to it
  };
}
