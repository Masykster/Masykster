// Neutral tiles (follow the GitHub theme): the "Connect" heading plus one small card per social
// link, each its own SVG so the README can wrap it in <a href>.
import { R } from "../render/theme.mjs";
import { text, fitSize, measure } from "../render/text.mjs";
import { at, drawOn } from "../render/motion.mjs";
import { shape, n2 } from "../render/shapes.mjs";
import { caption, glyph } from "./kit.mjs";

export function tiles({ profile }) {
  const heading = {
    key: "h-connect",
    slot: "full",
    group: "h-connect",
    alt: "Connect",
    draw: (t) => {
      const note = "find me around the web";
      const titleW = measure("display", "Connect", 30);
      const lineX = 52 + titleW + 18;
      const lineEnd = 884 - 20 - measure("mono", note, 12) - 18;
      return {
        h: 68,
        body:
          at("spin", shape.sparkle(30, 30, 11, t.accent), 0.05) +
          at("rise", text("display", "Connect", 52, 40, 30, { fill: t.text }), 0.1) +
          `<path d="M${n2(lineX)} 30H${n2(lineEnd)}" stroke="${t.stroke}" stroke-width="2" stroke-linecap="round"${drawOn(0.2)}/>` +
          at("fade", caption(note, 884 - 20, 34, t.muted, { anchor: "end" }), 0.35),
        bg: "none",
        r: 0,
        title: "Connect",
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
      const cw = 209;
      const size = fitSize("mono", s.handle, 11.5, cw - 70 - 14);
      const d = 0.1 + i * 0.08;
      return {
        h: 96,
        body:
          at("pop", `<circle cx="36" cy="40" r="21" fill="${t.accent}"/>` + glyph(s.icon, t.surface, 25, 29, 22), d) +
          at("rise", text("textSemi", s.label, 70, 37, 15.5, { fill: t.text }) + text("mono", s.handle, 70, 57, size, { fill: t.muted }), d + 0.08),
        bg: t.surface,
        stroke: t.stroke,
        r: 22,
        title: `${s.label}: ${s.handle}`,
      };
    },
  }));

  return [heading, ...cards];
}
