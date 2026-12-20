// Loud card: identical in light and dark. Ink background, one accent, a stylised code window.
import { LOUD } from "../render/theme.mjs";
import { text, wrap } from "../render/text.mjs";
import { delay, inner } from "../render/svg.mjs";

const W = 900;
const L = 44; // left text edge in card coordinates

export function tiles({ profile }) {
  return [
    {
      key: "hero",
      slot: "full",
      group: "hero",
      href: `https://github.com/${profile.handle}`,
      alt: `${profile.name}, ${profile.headline}`,
      draw: () => draw(profile),
    },
  ];
}

function draw(p) {
  const tag = wrap("text", p.tagline, 15, 500);
  const H = 340 + (tag.length - 1) * 22;
  const { cw, ch } = inner(W, H);
  const [first, ...rest] = p.name.split(" ");
  const last = rest.join(" ");
  const { ink, ink2, paper, paperMuted, accent, accent2 } = LOUD;

  const defs =
    `<radialGradient id="glow" cx=".8" cy=".9" r=".75"><stop offset="0" stop-color="${accent}" stop-opacity=".5"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>` +
    `<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#fff"/></pattern>` +
    `<linearGradient id="fadeX" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity=".3"/></linearGradient>` +
    `<mask id="dotMask"><rect width="${cw}" height="${ch}" fill="url(#fadeX)"/></mask>`;

  const decor =
    `<rect width="${cw}" height="${ch}" fill="url(#glow)"/>` +
    `<rect width="${cw}" height="${ch}" fill="url(#dots)" opacity=".16" mask="url(#dotMask)"/>`;

  // Code window, three layers deep. The back two tilt, the front one is level.
  const bars = [
    [0, 120, accent, 1],
    [24, 168, paper, 0.35],
    [24, 96, accent2, 0.85],
    [48, 140, paper, 0.35],
    [24, 72, paper, 0.35],
    [0, 150, accent, 1],
  ]
    .map(([dx, w, fill, op], i) => `<rect class="grow" ${delay(0.35 + i * 0.08)} x="${584 + dx}" y="${118 + i * 24}" width="${w}" height="8" rx="4" fill="${fill}" opacity="${op}"/>`)
    .join("");
  const win =
    `<g transform="rotate(5 700 165)"><rect x="574" y="56" width="276" height="212" rx="20" fill="${accent}" opacity=".14"/></g>` +
    `<g transform="rotate(-4 700 165)"><rect x="566" y="60" width="276" height="212" rx="20" fill="${accent2}" opacity=".09"/></g>` +
    `<g class="rise" ${delay(0.15)}>` +
    `<rect x="560" y="64" width="280" height="206" rx="18" fill="${ink2}" stroke="#fff" stroke-opacity=".12"/>` +
    `<circle cx="582" cy="90" r="4.5" fill="${accent}"/><circle cx="599" cy="90" r="4.5" fill="${accent2}"/><circle cx="616" cy="90" r="4.5" fill="#6B5F52"/>` +
    `</g>${bars}`;

  const body =
    win +
    `<circle cx="${L + 4}" cy="54" r="4" fill="${accent}"/>` +
    text("mono", p.location.toLowerCase(), L + 18, 58, 13, { fill: paperMuted }) +
    `<g class="rise" ${delay(0.05)}>${text("display", first, L, 142, 80, { fill: paper })}</g>` +
    (last ? `<g class="rise" ${delay(0.15)}>${text("display", last, L, 212, 80, { fill: paper })}</g>` : "") +
    `<g class="rise" ${delay(0.3)}>${text("displaySemi", p.headline, L, 268, 26, { fill: accent })}</g>` +
    `<g class="rise" ${delay(0.4)}>${tag.map((ln, i) => text("text", ln, L, 298 + i * 22, 15, { fill: paperMuted })).join("")}</g>`;

  return {
    h: H,
    body,
    decor,
    defs,
    bg: ink,
    stroke: "#2E251D", // keeps the card edge visible on GitHub's near-black dark theme
    title: `${p.name}, ${p.headline}. ${p.tagline}`,
  };
}
