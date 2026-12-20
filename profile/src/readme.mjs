// Builds the root README.md from profile/templates/README.md.
// `<!-- tiles: X -->` expands to every tile whose group (or key) is X, in registry order, each
// wrapped in <a href> when it has a link. Tiles are joined with NO whitespace: GitHub lays images
// out inline, so a space between two tiles would push a row that sums to 100% onto a second line.
import { readFileSync } from "node:fs";
import { SLOT } from "./cards/kit.mjs";

const TEMPLATE = new URL("../templates/README.md", import.meta.url);
const BASE = "profile/dist/cards";

const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const pct = (slot) => `${+((SLOT[slot] / SLOT.full) * 100).toFixed(2)}%`;

export function tileHtml(tile) {
  const w = pct(tile.slot);
  const alt = attr(tile.alt);
  const img = tile.themed
    ? `<picture><source media="(prefers-color-scheme: dark)" srcset="${BASE}/${tile.key}-dark.svg"><img src="${BASE}/${tile.key}-light.svg" width="${w}" alt="${alt}"></picture>`
    : `<img src="${BASE}/${tile.key}.svg" width="${w}" alt="${alt}">`;
  return tile.href ? `<a href="${attr(tile.href)}">${img}</a>` : img;
}

export function renderReadme(profile, tiles, template = readFileSync(TEMPLATE, "utf8")) {
  const used = new Set();
  const out = template.replace(/<!-- tiles: ([\w-]+) -->/g, (_, name) => {
    const group = tiles.filter((t) => (t.group || t.key) === name);
    if (!group.length) throw new Error(`template asks for tiles "${name}" but none exist`);
    group.forEach((t) => used.add(t));
    return group.map(tileHtml).join("");
  });
  const orphan = tiles.filter((t) => !used.has(t));
  if (orphan.length) throw new Error(`tiles not placed by the README template: ${orphan.map((t) => t.key).join(", ")}`);
  return out.replace(/\{\{handle\}\}/g, profile.handle);
}
