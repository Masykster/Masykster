#!/usr/bin/env node
// CLI: fetch -> derive -> render SVG tiles (light + dark) -> write README.md
//   node src/index.mjs                 live data (needs GH_TOKEN), updates data/stats.json
//   node src/index.mjs --offline       render from data/stats.json and the icon cache, no network
//   node src/index.mjs --only=stats    re-render tiles whose key starts with a prefix (README untouched)
import { readFile, writeFile, mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadFonts } from "./render/text.mjs";
import { svgCard } from "./render/svg.mjs";
import { THEMES } from "./render/theme.mjs";
import { SLOT } from "./cards/kit.mjs";
import { allTiles } from "./cards/index.mjs";
import { derive } from "./stats/derive.mjs";
import { renderReadme } from "./readme.mjs";
import { loadStackIcons } from "./icons.mjs";
import { validateProfile } from "./validate.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const OUT = path.join(ROOT, "dist", "cards");
const SNAPSHOT = path.join(DATA, "stats.json");
export const SIZE_BUDGET = 150 * 1024; // bytes per SVG

const OFFLINE = process.argv.includes("--offline");
const ONLY = process.argv.find((a) => a.startsWith("--only="))?.slice(7) || null;

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
const readSnapshot = () => readJson(SNAPSHOT).catch(() => null);

const profile = validateProfile(await readJson(path.join(DATA, "profile.json")));

let snapshot;
if (OFFLINE) {
  snapshot = await readSnapshot();
  if (!snapshot) {
    console.error("--offline given but data/stats.json does not exist.");
    process.exit(1);
  }
} else {
  try {
    const { collect } = await import("./github/collect.mjs");
    snapshot = await collect(profile, new Date(), await readSnapshot());
    await writeFile(SNAPSHOT, JSON.stringify(snapshot, null, 2) + "\n");
  } catch (err) {
    console.error(`Fetch failed: ${err.message}`);
    snapshot = await readSnapshot();
    if (!snapshot) {
      console.error("No previous snapshot to fall back to. Failing.");
      process.exit(1);
    }
    console.error("WARNING: rendering from the last good snapshot (data/stats.json).");
  }
}

const ctx = {
  profile,
  stats: derive(snapshot, profile),
  icons: await loadStackIcons(profile, { offline: OFFLINE }),
};

loadFonts();
await mkdir(OUT, { recursive: true });

const tiles = allTiles(ctx);
const written = new Set();
for (const tile of tiles) {
  if (ONLY && !tile.key.startsWith(ONLY)) continue;
  const svgs = {};
  for (const theme of Object.values(THEMES)) {
    const d = tile.draw(theme);
    svgs[theme.name] = svgCard(SLOT[tile.slot], d.h, d.body, d.title, { bg: d.bg, stroke: d.stroke, cut: d.cut, decor: d.decor, defs: d.defs });
  }
  // A theme-independent (loud) tile is written once and referenced without <picture>.
  tile.themed = svgs.light !== svgs.dark;
  const files = tile.themed
    ? { [`${tile.key}-light.svg`]: svgs.light, [`${tile.key}-dark.svg`]: svgs.dark }
    : { [`${tile.key}.svg`]: svgs.light };
  for (const [file, svg] of Object.entries(files)) {
    const bytes = Buffer.byteLength(svg);
    if (bytes > SIZE_BUDGET) throw new Error(`${file} is ${bytes} bytes, over the ${SIZE_BUDGET} byte budget`);
    await writeFile(path.join(OUT, file), svg);
    written.add(file);
    console.log(`wrote dist/cards/${file} (${(bytes / 1024).toFixed(1)} KB)`);
  }
}

if (!ONLY) {
  // Drop tiles that no longer exist.
  for (const f of await readdir(OUT)) if (!written.has(f)) await rm(path.join(OUT, f));
  await writeFile(path.join(ROOT, "..", "README.md"), renderReadme(profile, tiles));
  console.log(`wrote README.md (${tiles.length} tiles)`);
}
console.log(`Done: ${written.size} SVG files.`);
