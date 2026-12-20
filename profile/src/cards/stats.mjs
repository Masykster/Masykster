// Neutral half-width card: public contributions over the last 12 months plus three profile counters.
import { R } from "../render/theme.mjs";
import { text } from "../render/text.mjs";
import { delay } from "../render/svg.mjs";
import { fmt } from "../stats/derive.mjs";
import { caption, rule, PADX } from "./kit.mjs";

export function tiles({ profile, stats }) {
  const c = stats.contrib;
  return [
    {
      key: "stats",
      slot: "half",
      group: "stats",
      href: `https://github.com/${profile.handle}`,
      alt: `GitHub: ${fmt(c.last12)} public contributions in the last 12 months`,
      draw: (t) => draw(t, stats),
    },
  ];
}

function draw(t, { user, contrib }) {
  // Zero stars says nothing useful, so the third counter becomes the join year until there are some.
  const cols = [
    [fmt(user.publicRepos), "public repos"],
    [fmt(user.followers), "followers"],
    user.stars > 0 ? [fmt(user.stars), "stars"] : [user.createdAt.slice(0, 4), "on github since"],
  ];
  const colW = 126;
  const body =
    caption(t, "contributions, last 12 months") +
    `<g class="rise">${text("display", fmt(contrib.last12), PADX, 108, 68, { fill: t.accent })}</g>` +
    `<g class="rise" ${delay(0.1)}>${text("text", `${fmt(contrib.allTime)} since joining`, PADX, 134, 14, { fill: t.muted })}</g>` +
    rule(t, PADX, 450 - 16 - PADX, 152) +
    cols
      .map(
        ([v, l], i) =>
          `<g class="rise" ${delay(0.2 + i * 0.08)}>` +
          text("display", v, PADX + i * colW, 188, 28, { fill: t.text }) +
          text("mono", l, PADX + i * colW, 208, 11.5, { fill: t.muted }) +
          `</g>`,
      )
      .join("");
  return {
    h: 240,
    body,
    bg: t.surface,
    stroke: t.stroke,
    r: R.panel,
    title: `${fmt(contrib.last12)} public contributions in the last 12 months, ${cols.map(([v, l]) => `${v} ${l}`).join(", ")}`,
  };
}
