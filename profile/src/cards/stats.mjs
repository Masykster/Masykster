// Loud half card in cobalt: all-time contributions on an odometer (private work included, shown as
// one anonymous total next to the public part), twelve monthly bars that grow in, and six counters
// (commits, PRs and repos are public only, and labelled so). Same in light and dark.
import { LOUD, PAL, R } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco, at, rollNumber } from "../render/motion.mjs";
import { shape, sq, squirclePath, n2 } from "../render/shapes.mjs";
import { fmt } from "../stats/derive.mjs";
import { caption, arrowBadge } from "./kit.mjs";

const C = LOUD.stats;
const W = 450;
const H = 560;
const P = 30;
const MONTH = "JFMAMJJASOND";

export function tiles({ profile, stats }) {
  return [
    {
      key: "stats",
      slot: "half",
      group: "stats",
      href: `https://github.com/${profile.handle}`,
      alt:
        `${fmt(stats.contrib.allTime)} contributions on GitHub` +
        (stats.split.private > 0 ? `, ${fmt(stats.split.private)} of them private (counts only)` : "") +
        `, ${fmt(stats.contrib.last12)} in the last 12 months`,
      draw: () => draw(stats),
    },
  ];
}

function draw(s) {
  const { cw, ch } = inner(W, H);
  const c = canvas("stats");
  const m = motion();
  let b = "";

  b += m.rise(caption(`github · since ${s.user.createdAt.slice(0, 4)}`, P, P + 12, C.accent));
  b += m.pop(arrowBadge(0, 0, { s: 30, fill: C.fg, color: C.bg }), { x: cw - P - 30, y: P - 9 });

  // Headline number on an odometer.
  const bigY = P + 104;
  b += m.rise(rollNumber(c, P - 3, bigY, fmt(s.contrib.allTime), { size: 100, fill: C.fg, delay: 0.3 }));
  b += m.rise(text("textSemi", "contributions, all time", P, bigY + 32, 17, { fill: C.fg }));
  b += m.rise(caption(`+${fmt(s.contrib.last12)} in the last 12 months`, P, bigY + 56, C.accent));

  // The headline already includes private work (GitHub reports it as anonymous counts), so say so:
  // one capsule split into private and public, with the two numbers underneath. Skipped when
  // nothing is private, and the chart below then takes the room back.
  const { private: priv, public: pub } = s.split;
  const hasSplit = priv > 0;
  if (hasSplit) {
    const barY = bigY + 72;
    const barH = 12;
    const barW = cw - 2 * P;
    const clip = c.id("split");
    c.def(`<clipPath id="${clip}"><path d="${squirclePath(P, barY, barW, barH, barH / 2)}"/></clipPath>`);
    const wPriv = (priv / (priv + pub)) * barW;
    b +=
      `<g clip-path="url(#${clip})">` +
      at("sweep", `<rect x="${n2(P)}" y="${barY}" width="${n2(Math.max(2, wPriv - (pub ? 3 : 0)))}" height="${barH}" fill="${C.accent}"/>`, 0.5) +
      (pub ? at("sweep", `<rect x="${n2(P + wPriv)}" y="${barY}" width="${n2(barW - wPriv)}" height="${barH}" fill="${C.fg}" fill-opacity=".3"/>`, 0.62) : "") +
      `</g>`;
    const ly = barY + barH + 22;
    const privLabel = `${fmt(priv)} private`;
    const pubLabel = `${fmt(pub)} public`;
    const pubX = P + 14 + measure("mono", privLabel, 11) + 20;
    b += m.rise(
      `<circle cx="${n2(P + 4)}" cy="${n2(ly - 4)}" r="4" fill="${C.accent}"/>` +
        caption(privLabel, P + 14, ly, C.fg, { size: 11 }) +
        `<circle cx="${n2(pubX + 4)}" cy="${n2(ly - 4)}" r="4" fill="${C.fg}" fill-opacity=".3"/>` +
        caption(pubLabel, pubX + 14, ly, C.fg, { size: 11 }) +
        caption("counts only", cw - P, ly, C.sub, { size: 11, anchor: "end" }),
      { extra: 0.2 },
    );
  }

  // Twelve months of contributions. The busiest month is butter and labelled.
  const months = s.monthly;
  const chartTop = bigY + (hasSplit ? 136 : 94);
  const chartH = hasSplit ? 60 : 92;
  const base = chartTop + chartH;
  const gap = 8;
  const bw = (cw - 2 * P - gap * 11) / 12;
  const max = Math.max(1, ...months.map((mo) => mo.count));
  const peak = months.findIndex((mo) => mo.count === max);
  let letters = "";
  months.forEach((mo, i) => {
    const h = Math.max(5, (mo.count / max) * chartH);
    const x = P + i * (bw + gap);
    const hot = i === peak && mo.count > 0;
    b += at("grow", sq(x, base - h, bw, h, { r: Math.min(7, bw / 2, h / 2), fill: hot ? C.accent : C.fg, opacity: hot ? 1 : 0.3 }), 0.45 + i * 0.045);
    letters += text("mono", MONTH[Number(mo.month.slice(5, 7)) - 1], x + bw / 2, base + 19, 11, { fill: C.sub, anchor: "middle" });
    if (hot) b += at("pop", text("monoBold", fmt(mo.count), x + bw / 2, base - h - 8, 11.5, { fill: C.accent, anchor: "middle" }), 1.05);
  });
  b += at("fade", letters, 0.4);

  // Six counters in translucent tiles, each on its own odometer.
  const cells = [
    [s.contrib.publicCommits, "public commits"],
    [s.contrib.publicPRs, "public PRs"],
    [s.user.publicRepos, "public repos"],
    [s.user.followers, "followers"],
    [s.activeDays, "active days"],
    [s.bestDay.count, "best day"],
  ];
  const gridTop = base + (hasSplit ? 34 : 40);
  const g = 10;
  const tw = (cw - 2 * P - 2 * g) / 3;
  const th = (ch - P - gridTop - g) / 2;
  cells.forEach(([value, label], i) => {
    const tx = P + (i % 3) * (tw + g);
    const ty = gridTop + Math.floor(i / 3) * (th + g);
    const delay = 0.75 + i * 0.07;
    b += at(
      "rise",
      sq(tx, ty, tw, th, { r: R.tile, fill: C.fg, opacity: 0.1 }) +
        rollNumber(c, tx + 15, ty + th / 2 + 6, fmt(value), { size: 30, fill: C.fg, delay: delay + 0.1, stagger: 0.06 }) +
        text("mono", label, tx + 15, ty + th - 15, fitSize("mono", label, 11, tw - 26), { fill: C.sub }),
      delay,
    );
  });

  const decor =
    deco(shape.disc(cw - 52, 96, 96, PAL.sky, 0.22), "pop", 0.1, "float") +
    shape.rings(cw - 52, 96, 112, PAL.paper, { n: 2, gap: 18, sw: 1.3, opacity: 0.22, draw: 0.5 }) +
    deco(shape.sparkle(cw - 112, 168, 15, PAL.butter), "spin", 0.8, "twirl") +
    shape.grain(c, cw, ch, 0.07, 11);

  return {
    h: H,
    body: b,
    decor,
    defs: c.defs(),
    bg: C.bg,
    title:
      `${fmt(s.contrib.allTime)} contributions since joining GitHub` +
      (hasSplit ? `, ${fmt(priv)} of them private (counts only) and ${fmt(pub)} public` : "") +
      `; ${fmt(s.contrib.last12)} in the last 12 months. ` +
      cells.map(([v, l]) => `${fmt(v)} ${l}`).join(", "),
  };
}
