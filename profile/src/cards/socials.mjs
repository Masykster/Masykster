// Neutral tiles (follow the GitHub theme): the "Connect" heading plus one small card per social
// link, each its own SVG so the README can wrap it in <a href>.
import { GEL, PAL } from "../render/theme.mjs";
import { text, fitSize, measure } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { at, drawOn } from "../render/motion.mjs";
import { n2 } from "../render/shapes.mjs";
import { vertical, rim, pinstripe, orb } from "../render/materials.mjs";
import { caption, glyph } from "./kit.mjs";

const TONES = ["tangerine", "aqua", "berry", "lime"];

export function tiles({ profile }) {
  const heading = {
    key: "h-connect",
    slot: "full",
    group: "h-connect",
    alt: "Connect",
    draw: (t) => {
      const c = canvas("h-connect");
      const note = "find me around the web";
      const lineX = 52 + measure("display", "Connect", 28) + 20;
      const lineEnd = 884 - 20 - measure("pixel", note, 12) - 20;
      return {
        h: 68,
        body:
          at("pop", orb(c, 30, 30, 11, PAL.tangerine, { edge: GEL.tangerine.edge }), 0.05) +
          at("rise", text("display", "Connect", 52, 40, 28, { fill: t.text }), 0.1) +
          `<path d="M${n2(lineX)} 30H${n2(lineEnd)}" stroke="${t.stroke}" stroke-width="2"${drawOn(0.2)}/>` +
          at("pop", orb(c, lineEnd, 30, 5, PAL.aqua, { edge: GEL.aqua.edge }), 0.9) +
          at("fade", caption(note, 884 - 20, 34, t.muted, { anchor: "end" }), 0.35),
        bg: "none",
        r: 0,
        title: "Connect",
        defs: c.defs(), // last: everything above may still add to it
      };
    },
  };

  const cards = profile.socials.map((s, i) => ({
    key: `social-${s.icon}`,
    slot: "quarter",
    group: "socials",
    href: s.url,
    alt: `${s.label}: ${s.handle}`,
    draw: (t) => {
      const c = canvas(`social-${s.icon}`);
      const { cw, ch } = inner(225, 96);
      const r = 24;
      const tone = TONES[i % TONES.length];
      const size = fitSize("text", s.handle, 13.5, cw - 70 - 12);
      const d = 0.1 + i * 0.08;
      return {
        h: 96,
        body:
          at("pop", orb(c, 38, 40, 23, GEL[tone].base, { edge: GEL[tone].edge }) + glyph(s.icon, PAL.ink, 27, 29, 22), d) +
          at("rise", text("textSemi", s.label, 72, 38, 18, { fill: t.text }) + text("text", s.handle, 72, 56, size, { fill: t.muted }), d + 0.08),
        decor: pinstripe(c, cw, ch, t.stripe, 0.035) + rim(c, cw, ch, { r, light: t.name === "dark" ? 0.3 : 0.95, shade: 0.18 }),
        bg: vertical(c, "surface", [[0, t.top], [1, t.surface]]),
        stroke: t.stroke,
        r,
        title: `${s.label}: ${s.handle}`,
        defs: c.defs(), // last: everything above may still add to it
      };
    },
  }));

  return [heading, ...cards];
}
