// Loud closing shot: two people and a cat on a rooftop, watching the moon over the city; and three lit
// buttons. Same in light and dark.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, at, place } from "../render/motion.mjs";
import { cut, cutPath, n2 } from "../render/shapes.mjs";
import { slashed } from "../render/ink.mjs";
import { glow, ramp, tube } from "../render/scene.mjs";
import { moonrise } from "../render/moonrise.mjs";
import { caption, glyph, metaLine } from "./kit.mjs";

const C = LOUD.footer;
const W = 900;
const H = 400;
const P = 40;
const TEXT_W = 440;

export function tiles({ profile }) {
  const mail = `mailto:${profile.email}`;
  const social = (icon) => profile.socials.find((s) => s.icon === icon)?.url;

  const footer = {
    key: "footer",
    slot: "full",
    group: "footer",
    href: mail,
    alt: "Let's build something together",
    draw: () => drawFooter(profile),
  };

  const buttons = [
    ["cta-email", "Email me", mail, "mail"],
    ["cta-website", "Website", profile.website, "globe"],
    ["cta-linkedin", "LinkedIn", social("linkedin"), "linkedin"],
  ].map(([key, label, href, icon], i) => ({
    key,
    slot: "third",
    group: "cta",
    href,
    alt: label,
    draw: () => drawButton(label, icon, i),
  }));

  return [footer, ...buttons];
}

function drawFooter(p) {
  const { cw, ch } = inner(W, H);
  const c = canvas("footer");
  const m = motion();
  const line1 = "Let's build something";
  const line2 = "together.";
  const deck = ch - 48; // the roof edge; the contact line sits on its face
  const size1 = fitSize("display", line1.toUpperCase(), 62, TEXT_W);
  const size2 = fitSize("display", line2.toUpperCase(), 134, TEXT_W - 14);

  let b = m.rise(caption("what's next", P, P + 6, PAL.cyan, { size: 16 }));
  const y1 = P + 30 + size1 * 0.72;
  const y2 = y1 + 20 + size2 * 0.72;
  b += m.rise(`<g transform="translate(${n2(y1 * Math.tan(Math.PI / 20))} 0) skewX(-9)">${text("display", line1.toUpperCase(), P - 1, y1, size1, { fill: C.fg })}</g>`);
  b += m.rise(slashed(c, line2.toUpperCase(), P - 2, y2, size2, { fill: C.accent, shadow: "#07051C", at: 0.5, delay: 4 }));

  const by = ch - 17;
  const site = p.website.replace(/^https?:\/\//, "").replace(/\/$/, "");
  b += m.fade(metaLine([p.email, site], P, by, C.fg, PAL.magenta));
  const note = "auto-updated daily via GitHub Actions";
  const lamp = cw - P - measure("textBold", note, 15.5) - 20;
  const diamond = `d="M${lamp.toFixed(1)} ${by - 5}l5-5 5 5-5 5Z" fill="${PAL.mint}"`;
  b += m.fade(`<path class="pulse" style="animation-delay:1.8s" ${diamond}/><path ${diamond}/>` + caption(note, cw - P, by, C.sub, { size: 15.5, anchor: "end" }));

  const decor =
    moonrise(c, cw, ch, deck) +
    `<rect width="${cw}" height="${deck}" fill="${ramp(c, [[0, "#07051C", 0.62], [0.5, "#07051C", 0.2], [0.6, "#07051C", 0]], [0, 0, cw, 0])}"/>` +
    `<path d="M0 ${deck}H${cw}V${ch}H0Z" fill="${ramp(c, [[0, "#1A1040"], [0.2, "#0D0826"], [1, "#07041A"]])}"/><path d="M0 ${deck}H${cw}" stroke="#B9A6FF" stroke-opacity=".7" stroke-width="1.6"/>`;

  return {
    h: H,
    body: b,
    decor,
    bg: C.bg,
    stroke: PAL.ink,
    cut: { tr: 34, bl: 34 },
    title: `${line1} ${line2} ${p.email}, ${site}. Auto-updated daily via GitHub Actions.`,
    defs: c.defs(), // last: everything above may still add to it
  };
}

/** Lit plate. The first is solid yellow, the other two are dark glass edged in neon. */
function drawButton(label, icon, i) {
  const { cw, ch } = inner(300, 92);
  const c = canvas(`cta-${icon}`);
  const color = [PAL.yellow, PAL.cyan, PAL.magenta][i];
  const solid = i === 0;
  const d = 0.1 + i * 0.1;
  const ink = solid ? PAL.ink : PAL.paper;
  const arrow =
    cut(0, 0, 54, 38, { tl: 11, br: 11 }, { fill: solid ? PAL.ink : color }) +
    `<path d="M16 19h19M28 11.5l7.5 7.5-7.5 7.5" fill="none" stroke="${solid ? PAL.yellow : PAL.ink}" stroke-width="3.2"/>`;
  const edge = cutPath(5, 5, cw - 10, ch - 10, { tl: 20, br: 20 });
  const decor = solid
    ? `<rect width="${cw}" height="${ch}" fill="${ramp(c, [[0, "#FFF86B"], [0.5, PAL.yellow], [1, "#F0B400"]])}"/><path d="M-10 ${ch}L70 0H112L32 ${ch}ZM124 0H136L56 ${ch}H44Z" fill="#fff" opacity=".28"/>`
    : `<rect width="${cw}" height="${ch}" fill="${ramp(c, [[0, "#12203A"], [1, "#0A0618"]])}"/>` + glow(c, 40, ch / 2, 120, 70, color, 0.42) + glow(c, cw - 46, ch / 2, 90, 60, color, 0.3) + tube(edge, color, 1.5);
  return {
    h: 92,
    bg: solid ? PAL.yellow : "#0E1428",
    stroke: PAL.ink,
    cut: { tl: 24, br: 24 },
    decor,
    body:
      at("rise", glyph(icon, solid ? ink : color, 26, ch / 2 - 14, 28) + `<g transform="translate(${n2((ch / 2 + 9) * Math.tan(Math.PI / 20))} 0) skewX(-9)">${text("display", label.toUpperCase(), 66, ch / 2 + 10, 28, { fill: ink })}</g>`, d) +
      place(cw - 20 - 54, ch / 2 - 19, at("pop", arrow, d + 0.15)),
    title: label,
    defs: c.defs(), // last: everything above may still add to it
  };
}
