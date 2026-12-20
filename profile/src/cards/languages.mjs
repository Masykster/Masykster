// Neutral full-width card: one stacked bar of language share across public, non-fork repos,
// weighted by bytes, with a legend underneath.
import { R } from "../render/theme.mjs";
import { text, measure } from "../render/text.mjs";
import { delay, inner } from "../render/svg.mjs";
import { caption, PADX } from "./kit.mjs";

const W = 900;
const COLS = 4;
const BAR_Y = 62;
const BAR_H = 14;
const SEG_GAP = 3;

export function tiles({ profile, stats }) {
  const top = stats.languages[0];
  return [
    {
      key: "languages",
      slot: "full",
      group: "languages",
      href: `https://github.com/${profile.handle}?tab=repositories`,
      alt: top ? `Top language: ${top.name}, ${top.pct}%` : "Languages",
      draw: (t) => draw(t, stats.languages, profile),
    },
  ];
}

function draw(t, langs, profile) {
  const rows = Math.max(1, Math.ceil(langs.length / COLS));
  const H = 16 + 118 + (rows - 1) * 40 + 30;
  const { cw } = inner(W, H);
  const barW = cw - PADX * 2;
  const colW = barW / COLS;
  const excluded = profile.languages.exclude;

  // Segments: widths proportional to share, 3px apart, the whole bar clipped to one pill.
  let x = PADX;
  const segs = langs
    .map((l, i) => {
      const w = (l.pct / 100) * barW;
      const rect = `<rect class="grow" ${delay(0.1 + i * 0.07)} x="${x.toFixed(1)}" y="${BAR_Y}" width="${Math.max(2, w - (i < langs.length - 1 ? SEG_GAP : 0)).toFixed(1)}" height="${BAR_H}" fill="${l.color}"/>`;
      x += w;
      return rect;
    })
    .join("");

  const legend = langs
    .map((l, i) => {
      const lx = PADX + (i % COLS) * colW;
      const ly = 118 + Math.floor(i / COLS) * 40;
      const nameW = measure("textSemi", l.name, 15);
      return (
        `<g class="rise" ${delay(0.25 + i * 0.05)}>` +
        `<circle cx="${lx + 5}" cy="${ly - 5}" r="5" fill="${l.color}"/>` +
        text("textSemi", l.name, lx + 18, ly, 15, { fill: t.text }) +
        text("mono", `${l.pct}%`, lx + 18 + nameW + 8, ly, 12, { fill: t.muted }) +
        `</g>`
      );
    })
    .join("");

  const note = excluded.length ? `, ${excluded.map((n) => n.toLowerCase()).join(" and ")} left out` : "";
  return {
    h: H,
    defs: `<clipPath id="bar"><rect x="${PADX}" y="${BAR_Y}" width="${barW}" height="${BAR_H}" rx="${BAR_H / 2}"/></clipPath>`,
    body:
      caption(t, `languages, public repos by code size${note}`) +
      `<rect x="${PADX}" y="${BAR_Y}" width="${barW}" height="${BAR_H}" rx="${BAR_H / 2}" fill="${t.track}"/>` +
      `<g clip-path="url(#bar)">${segs}</g>` +
      legend,
    bg: t.surface,
    stroke: t.stroke,
    r: R.panel,
    title: `Languages across public repos: ${langs.map((l) => `${l.name} ${l.pct}%`).join(", ")}`,
  };
}
