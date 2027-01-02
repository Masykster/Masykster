// Loud half card in Bondi blue: all-time contributions on a chrome odometer (private work included,
// shown as one anonymous total next to the public part), twelve months on an LCD spectrum analyser,
// and six counters (commits, PRs and repos are public only, and labelled so). Same in light and dark.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, measure, fitSize } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, deco, at, rollNumber } from "../render/motion.mjs";
import { shape, sq, n2 } from "../render/shapes.mjs";
import { plastic, pinstripe, rim, metalDigits, vertical, lcd, scanlines, tube, orb, flare } from "../render/materials.mjs";
import { fmt } from "../stats/derive.mjs";
import { caption, arrowBadge } from "./kit.mjs";

const C = LOUD.stats;
const W = 450;
const H = 560;
const P = 30;
const MONTH = "JFMAMJJASOND";
export const KEY_TINT = 0.1; // white over the plastic; the tests check the text on it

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
  b += m.pop(arrowBadge(c), { x: cw - P - 32, y: P - 10 });

  // Headline number on a chrome odometer.
  const bigY = P + 96;
  const total = fmt(s.contrib.allTime);
  b += m.rise(rollNumber(c, P - 3, bigY, total, { size: fitSize("display", total, 88, cw - 2 * P), delay: 0.3, ...metalDigits(c) }));
  b += m.rise(text("wide", "contributions, all time", P, bigY + 34, 16, { fill: C.fg }));
  b += m.rise(caption(`+${fmt(s.contrib.last12)} in the last 12 months`, P, bigY + 55, C.accent));

  // The headline already includes private work (GitHub reports it as anonymous counts), so say so:
  // one glass tube split into private and public, with the two numbers underneath. Skipped when
  // nothing is private, and the chart below then takes the room back.
  const { private: priv, public: pub } = s.split;
  const hasSplit = priv > 0;
  if (hasSplit) {
    const barY = bigY + 67;
    const barH = 16;
    const barW = cw - 2 * P;
    const wPriv = (priv / (priv + pub)) * barW;
    b += tube(
      c, P, barY, barW, barH,
      at("sweep", `<rect x="${n2(P)}" y="${barY}" width="${n2(Math.max(2, wPriv - (pub ? 2 : 0)))}" height="${barH}" fill="${PAL.lime}"/>`, 0.5) +
        (pub ? at("sweep", `<rect x="${n2(P + wPriv)}" y="${barY}" width="${n2(barW - wPriv)}" height="${barH}" fill="${PAL.aqua}"/>`, 0.62) : ""),
    );
    const ly = barY + barH + 20;
    const privLabel = `${fmt(priv)} private`;
    const pubX = P + 15 + measure("pixel", privLabel, 11) + 18;
    b += m.rise(
      orb(c, P + 5, ly - 4, 5, PAL.lime, { edge: PAL.ink }) +
        caption(privLabel, P + 15, ly, C.fg, { size: 11 }) +
        orb(c, pubX + 5, ly - 4, 5, PAL.aqua, { edge: PAL.ink }) +
        caption(`${fmt(pub)} public`, pubX + 15, ly, C.fg, { size: 11 }) +
        caption("counts only", cw - P, ly, C.sub, { size: 11, anchor: "end" }),
      { extra: 0.2 },
    );
  }

  // Twelve months of contributions on an LCD spectrum analyser. Bar heights are exact: the segments
  // are dark lines laid over solid bars. The busiest month is lime and labelled.
  const months = s.monthly;
  const lcdX = P - 12;
  const lcdW = cw - 2 * lcdX;
  const lcdY = bigY + (hasSplit ? 116 : 72);
  const lcdH = hasSplit ? 112 : 156;
  const base = lcdY + lcdH - 25;
  const chartH = lcdH - 25 - 26;
  const gap = 8;
  const bw = (cw - 2 * P - gap * 11) / 12;
  const max = Math.max(1, ...months.map((mo) => mo.count));
  const peak = months.findIndex((mo) => mo.count === max);
  const glow = vertical(c, "bar", [[0, "#8DF3FF"], [1, "#1E8BFF"]]);
  let bars = "";
  let letters = "";
  let top = "";
  months.forEach((mo, i) => {
    const h = Math.max(3, (mo.count / max) * chartH);
    const x = P + i * (bw + gap);
    const hot = i === peak && mo.count > 0;
    bars += `<rect x="${n2(x)}" y="${n2(base - chartH)}" width="${n2(bw)}" height="${n2(chartH)}" fill="${PAL.aqua}" fill-opacity=".09"/>`;
    bars += at("grow", `<rect x="${n2(x)}" y="${n2(base - h)}" width="${n2(bw)}" height="${n2(h)}" fill="${hot ? PAL.lime : glow}"/>`, 0.45 + i * 0.045);
    letters += caption(MONTH[Number(mo.month.slice(5, 7)) - 1], x + bw / 2, base + 16, hot ? PAL.lime : PAL.aqua, { size: 11, anchor: "middle" });
    if (hot) top = at("pop", caption(fmt(mo.count), x + bw / 2, base - h - 6, PAL.lime, { anchor: "middle" }), 1.05);
  });
  let cuts = "";
  for (let y = base - 4.5; y > base - chartH; y -= 5) cuts += `M${n2(P)} ${n2(y)}H${n2(cw - P)}`;
  b += lcd(c, lcdX, lcdY, lcdW, lcdH) + bars + `<path d="${cuts}" stroke="${PAL.lcd}" stroke-width="1.4"/>` + top + at("fade", letters, 0.4) + scanlines(c, lcdX, lcdY, lcdW, lcdH);

  // Six counters in moulded keys, each on its own odometer.
  const cells = [
    [s.contrib.publicCommits, "public commits"],
    [s.contrib.publicPRs, "public PRs"],
    [s.user.publicRepos, "public repos"],
    [s.user.followers, "followers"],
    [s.activeDays, "active days"],
    [s.bestDay.count, "best day"],
  ];
  const gridTop = lcdY + lcdH + 12;
  const g = 8;
  const tw = (lcdW - 2 * g) / 3;
  const th = (ch - lcdX - gridTop - g) / 2;
  const edge = vertical(c, "key", [[0, "#fff", 0.75], [0.5, "#fff", 0.15], [1, PAL.ink, 0.5]]);
  cells.forEach(([value, label], i) => {
    const tx = lcdX + (i % 3) * (tw + g);
    const ty = gridTop + Math.floor(i / 3) * (th + g);
    const delay = 0.75 + i * 0.07;
    b += at(
      "rise",
      sq(tx, ty, tw, th, { r: 14, fill: C.fg, opacity: KEY_TINT, stroke: edge, sw: 1.5 }) +
        rollNumber(c, tx + 13, ty + th / 2 + 6, fmt(value), { size: fitSize("display", fmt(value), 25, tw - 24), fill: C.fg, delay: delay + 0.1, stagger: 0.06 }) +
        text("text", label, tx + 13, ty + th - 13, fitSize("text", label, 13, tw - 22), { fill: C.sub }),
      delay,
    );
  });

  const decor =
    pinstripe(c, cw, ch) +
    shape.rings(cw - 46, 46, 44, C.accent, { n: 3, gap: 20, sw: 1.2, opacity: 0.35, draw: 0.5 }) +
    deco(flare(c, cw - 46, 122, 15), "spin", 0.8, "twinkle") +
    rim(c, cw, ch);

  return {
    h: H,
    body: b,
    decor,
    bg: plastic(c, C),
    stroke: PAL.ink,
    title:
      `${fmt(s.contrib.allTime)} contributions since joining GitHub` +
      (hasSplit ? `, ${fmt(priv)} of them private (counts only) and ${fmt(pub)} public` : "") +
      `; ${fmt(s.contrib.last12)} in the last 12 months. ` +
      cells.map(([v, l]) => `${fmt(v)} ${l}`).join(", "),
    defs: c.defs(), // last: everything above may still add to it
  };
}
