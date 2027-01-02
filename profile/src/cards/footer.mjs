// Loud closing banner (the hero's twin: chrome lettering over a silver dock) and three gel buttons.
// Same in light and dark.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco, at, place } from "../render/motion.mjs";
import { shape } from "../render/shapes.mjs";
import { plastic, pinstripe, rim, metalText, silver, gel, gelCard, orb, swoosh, flare } from "../render/materials.mjs";
import { caption, glyph, dockLine } from "./kit.mjs";

const C = LOUD.footer;
const W = 900;
const H = 310;
const P = 40;
const TEXT_W = 560;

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
  const size1 = fitSize("display", line1, 62, TEXT_W);
  const size2 = 74;

  let b = m.rise(caption("what's next", P, P + 12, C.accent, { size: 13 }));
  const y1 = P + 38 + size1 * 0.74;
  const y2 = y1 + 20 + size2 * 0.74;
  b += m.rise(metalText(c, "display", line1, P - 2, y1, size1));
  b += m.rise(metalText(c, "display", line2, P - 4, y2, size2, { tone: "molten" }));

  // On the dock: contact details on the left, a live "auto-updated" note on the right.
  const by = ch - 20;
  const site = p.website.replace(/^https?:\/\//, "").replace(/\/$/, "");
  b += m.fade(dockLine(c, [p.email, site], P, by));
  const note = "auto-updated daily via GitHub Actions";
  const noteX = cw - P - measure("textSemi", note, 14) - 14;
  const led = "#1E9E3A";
  b += m.fade(
    `<circle class="pulse" style="animation-delay:1.8s" cx="${noteX.toFixed(1)}" cy="${by - 5}" r="5" fill="${led}"/>` +
      orb(c, noteX, by - 5, 5, led, { edge: PAL.ink }) +
      text("textSemi", note, cw - P, by, 14, { fill: PAL.ink, anchor: "end" }),
  );

  const gx = cw - 152;
  const gy = 124;
  const orbit = swoosh(c, gx, gy, 128, 34, { tone: "aqua", weight: 13, tilt: -20 });
  const decor =
    pinstripe(c, cw, ch) +
    shape.rings(gx, gy, 96, C.accent, { n: 4, gap: 24, sw: 1.2, opacity: 0.35, draw: 0.4 }) +
    silver(c, `M-4 ${ch - 52}H${cw + 4}V${ch + 4}H-4Z`, cw, ch) +
    deco(orbit.back + orb(c, gx, gy, 74, PAL.tangerine, { edge: PAL.ink }) + orbit.front, "pop", 0.2, "float") +
    deco(orb(c, gx - 138, 176, 15, PAL.lime, { edge: PAL.ink }), "pop", 0.5, "float2") +
    deco(orb(c, gx - 112, 52, 9, PAL.berry, { edge: PAL.ink }), "pop", 0.6, "float") +
    deco(flare(c, gx + 60, 66, 28), "spin", 0.8, "twinkle") +
    rim(c, cw, ch);

  return {
    h: H,
    body: b,
    decor,
    bg: plastic(c, C, { x: 0.8, y: 0.3, r: 0.8 }),
    stroke: PAL.ink,
    title: `${line1} ${line2} ${p.email}, ${site}. Auto-updated daily via GitHub Actions.`,
    defs: c.defs(), // last: everything above may still add to it
  };
}

function drawButton(label, icon, primary, i) {
  const { cw, ch } = inner(300, 92);
  const c = canvas(`cta-${icon}`);
  const d = 0.1 + i * 0.1;
  const cap =
    gel(c, primary ? "silver" : "tangerine", 0, 0, 52, 36) +
    `<path d="M17 18h17M27.5 11.5l6.5 6.5-6.5 6.5" fill="none" stroke="${PAL.ink}" stroke-width="2.4"/>`;
  const body =
    at("rise", glyph(icon, PAL.ink, 28, ch / 2 - 12, 24) + text("textSemi", label, 64, ch / 2 + 7, 21, { fill: PAL.ink }), d) +
    place(cw - 20 - 52, ch / 2 - 18, at("pop", cap, d + 0.15));
  return { h: 92, body, r: ch / 2, title: label, ...gelCard(c, primary ? "tangerine" : "silver", cw, ch, ch / 2), defs: c.defs() };
}
