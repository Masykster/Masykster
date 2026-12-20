// Loud closing banner on ink and three capsule buttons. Same in light and dark.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco, at, place } from "../render/motion.mjs";
import { shape, sq, n2 } from "../render/shapes.mjs";
import { caption, glyph } from "./kit.mjs";

const C = LOUD.footer;
const W = 900;
const H = 310;
const P = 40;
const TEXT_W = 590;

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
    ["cta-email", "Email me", mail, "mail", true],
    ["cta-website", "Website", profile.website, "globe", false],
    ["cta-linkedin", "LinkedIn", social("linkedin"), "linkedin", false],
  ].map(([key, label, href, icon, primary], i) => ({
    key,
    slot: "third",
    group: "cta",
    href,
    alt: label,
    draw: () => drawButton(label, icon, primary, i),
  }));

  return [footer, ...buttons];
}

function drawFooter(p) {
  const { cw, ch } = inner(W, H);
  const c = canvas("footer");
  const m = motion();
  const line1 = "Let's build something";
  const line2 = "together.";
  const size = Math.min(fitSize("display", line1, 62, TEXT_W), fitSize("display", line2, 62, TEXT_W));

  let b = m.rise(caption("what's next", P, P + 12, C.accent));
  const y1 = P + 30 + size * 0.76;
  const y2 = y1 + size * 0.98;
  b += m.rise(text("display", line1, P - 3, y1, size, { fill: C.fg }));
  b += m.rise(text("display", line2, P - 3, y2, size, { fill: C.accent }));

  // Bottom line: contact details on the left, a live "auto-updated" note on the right.
  const by = ch - P + 4;
  const site = p.website.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const metaW = measure("mono", p.email, 12);
  b += m.fade(
    caption(p.email, P, by, C.sub) + `<circle cx="${n2(P + metaW + 12)}" cy="${n2(by - 4)}" r="2.2" fill="${C.accent}"/>` + caption(site, P + metaW + 24, by, C.sub),
  );
  const note = "auto-updated daily via GitHub Actions";
  const noteX = cw - P - measure("mono", note, 11);
  b += m.fade(
    `<circle cx="${n2(noteX - 12)}" cy="${n2(by - 4)}" r="3.5" fill="${PAL.mint}"/>` +
      `<circle class="pulse" style="animation-delay:1.8s" cx="${n2(noteX - 12)}" cy="${n2(by - 4)}" r="3.5" fill="${PAL.mint}"/>` +
      caption(note, cw - P, by, C.sub, { size: 11, anchor: "end" }),
  );

  const decor =
    deco(shape.blob(c, cw - 110, 70, 130, PAL.plum, 0.75), "fade", 0) +
    deco(shape.disc(cw - 128, 112, 64, PAL.orange), "pop", 0.2, "float") +
    shape.rings(cw - 128, 112, 82, PAL.paper, { n: 3, gap: 15, sw: 1.2, opacity: 0.18, draw: 0.55 }) +
    deco(shape.block(cw - 250, 176, 54, 14, PAL.cobalt, 15), "spin", 0.4, "float2") +
    deco(shape.sparkle(cw - 48, 196, 20, PAL.butter), "spin", 0.7, "twirl") +
    deco(shape.squiggle(cw - 252, 38, 86, 5, PAL.mint, { waves: 3, sw: 3.5, draw: 0.8 }), "fade", 0.8) +
    shape.grain(c, cw, ch, 0.06, 9);

  return {
    h: H,
    body: b,
    decor,
    defs: c.defs(),
    bg: C.bg,
    stroke: "#2E251D", // keeps the card edge visible on GitHub's near-black dark theme
    title: `${line1} ${line2} ${p.email}, ${site}. Auto-updated daily via GitHub Actions.`,
  };
}

function drawButton(label, icon, primary, i) {
  const { cw, ch } = inner(300, 92);
  const bg = primary ? PAL.orange : PAL.ink;
  const fg = primary ? PAL.ink : PAL.paper;
  const pop = primary ? PAL.ink : PAL.orange;
  const d = 0.1 + i * 0.1;
  const cap = `${sq(0, 0, 50, 34, { r: "pill", fill: pop })}<path d="M17 17h16M27 11l6 6-6 6" fill="none" stroke="${bg}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return {
    h: 92,
    bg,
    stroke: primary ? null : "#3B3027", // keeps the dark capsule visible on GitHub's dark theme
    r: ch / 2,
    body:
      at("rise", glyph(icon, primary ? PAL.ink : PAL.orange, 26, ch / 2 - 11, 22) + text("textSemi", label, 60, ch / 2 + 6, 17, { fill: fg }), d) +
      place(cw - 22 - 50, ch / 2 - 17, at("pop", cap, d + 0.15)),
    title: label,
  };
}
