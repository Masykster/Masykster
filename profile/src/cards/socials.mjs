// "Connect" heading plus one small card per social link. Glyphs are drawn here as plain strokes
// (no brand artwork), so each link is its own SVG wrapped in <a href> by the README generator.
import { R } from "../render/theme.mjs";
import { text, fitSize, measure } from "../render/text.mjs";
import { delay } from "../render/svg.mjs";

const GLYPH = {
  mail: `<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.8 7.6 12 13.4l8.2-5.8"/>`,
  linkedin: `<rect x="3" y="3" width="18" height="18" rx="4.5"/><path d="M8 10.5v6M8 7.5v.01M12 16.5v-6m0 3c0-1.7 1-2.6 2.4-2.6s2.1.9 2.1 2.6v3"/>`,
  instagram: `<rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><path d="M17.3 6.7v.01"/>`,
  globe: `<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.4 3.9 5.4 3.9 9s-1.3 6.6-3.9 9c-2.6-2.4-3.9-5.4-3.9-9S9.4 5.4 12 3Z"/>`,
};

export const glyph = (name, color, x, y, size) =>
  `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${GLYPH[name]}</g>`;

export function tiles({ profile }) {
  const heading = {
    key: "h-connect",
    slot: "full",
    group: "h-connect",
    alt: "Connect",
    draw: (t) => {
      const w = measure("display", "Connect", 30);
      return {
        h: 64,
        body:
          `<g class="rise">${text("display", "Connect", 20, 38, 30, { fill: t.text })}</g>` +
          `<rect class="grow" ${delay(0.1)} x="${20 + w + 18}" y="29" width="${884 - 20 - (20 + w + 18)}" height="2" rx="1" fill="${t.stroke}"/>`,
        bg: "none",
        stroke: null,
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
      const size = fitSize("mono", s.handle, 11.5, cw - 68 - 14);
      return {
        h: 96,
        body:
          `<rect x="16" y="20" width="40" height="40" rx="12" fill="${t.soft}"/>` +
          glyph(s.icon, t.accent, 25, 29, 22) +
          `<g class="rise" ${delay(0.05 + i * 0.07)}>` +
          text("textSemi", s.label, 68, 38, 15, { fill: t.text }) +
          text("mono", s.handle, 68, 58, size, { fill: t.muted }) +
          `</g>`,
        bg: t.surface,
        stroke: t.stroke,
        r: R.tile,
        title: `${s.label}: ${s.handle}`,
      };
    },
  }));

  return [heading, ...cards];
}
