// Neutral tiles (follow the GitHub theme): the "Connect" heading plus one small card per social
// link, each its own SVG so the README can wrap it in <a href>.
import { PAL } from "../render/theme.mjs";
import { text, fitSize, measure } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { at, drawOn } from "../render/motion.mjs";
import { cut, cutPath, n2 } from "../render/shapes.mjs";
import { glow, ramp, tube } from "../render/scene.mjs";
import { caption, glyph } from "./kit.mjs";

const TONES = [PAL.yellow, PAL.cyan, PAL.magenta, PAL.mint];

export function tiles({ profile }) {
  const heading = {
    key: "h-connect",
    slot: "full",
    group: "h-connect",
    alt: "Connect",
    draw: (t) => {
      const c = canvas(`h-connect-${t.name}`);
      const note = "find me around the web";
      const jpX = 20 + measure("display", "CONNECT", 46) + 18;
      const x0 = jpX + measure("jp", "接続", 28) + 22;
      const x1 = 884 - 20 - measure("textBold", note, 17) - 22;
      const wire = `M${n2(x0)} 42h${n2((x1 - x0) * 0.3)}l14-14h${n2((x1 - x0) * 0.34)}l14 14H${n2(x1)}`;
      const hue = t.name === "dark" ? PAL.cyan : t.text;
      return {
        h: 76,
        body:
          at("rise", `<g transform="translate(${n2(48 * Math.tan(Math.PI / 20))} 0) skewX(-9)">${text("display", "CONNECT", 20, 48, 46, { fill: t.text })}</g>` + text("jp", "接続", jpX, 46, 28, { fill: t.accent }), 0.1) +
          (t.name === "dark" ? at("fade", tube(wire, hue, 1.2), 0.8) : "") +
          `<path d="${wire}" fill="none" stroke="${hue}" stroke-width="1.8"${drawOn(0.25)}/>` +
          at("pop", glow(c, x1, 42, 16, 16, PAL.magenta, 0.8) + `<path d="M${n2(x1 - 6)} 42l6-6 6 6-6 6Z" fill="${PAL.magenta}"/>`, 1) +
          at("fade", caption(note, 884 - 20, 47, t.muted, { size: 17, anchor: "end" }), 0.35),
        bg: "none",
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
      const c = canvas(`social-${s.icon}-${t.name}`);
      const { cw, ch } = inner(225, 96);
      const night = t.name === "dark";
      const tone = TONES[i % TONES.length];
      const size = fitSize("text", s.handle, 15.5, cw - 78 - 10);
      const d = 0.1 + i * 0.08;
      const tile = cutPath(14, 16, 48, 48, { tl: 13, br: 13 });
      return {
        h: 96,
        body:
          at(
            "pop",
            night
              ? glow(c, 38, 40, 46, 42, tone, 0.55) + `<path d="${tile}" fill="#0D0819"/>` + tube(tile, tone, 1.4) + glyph(s.icon, tone, 25, 27, 26)
              : cut(14, 16, 48, 48, { tl: 13, br: 13 }, { fill: PAL.ink }) + glyph(s.icon, tone, 25, 27, 26),
            d,
          ) + at("rise", text("textBold", s.label, 76, 38, 22, { fill: t.text }) + text("text", s.handle, 76, 57, size, { fill: t.muted }), d + 0.08),
        decor: `<rect width="${cw}" height="${ch}" fill="${ramp(c, [[0, t.top], [1, t.surface]])}"/><path d="M${cw - 22} ${ch}L${cw} ${ch - 22}V${ch}Z" fill="${tone}"/>`,
        bg: t.surface,
        stroke: t.stroke,
        cut: { tr: 18, bl: 18 },
        title: `${s.label}: ${s.handle}`,
        defs: c.defs(), // last: everything above may still add to it
      };
    },
  }));

  return [heading, ...cards];
}
