// Checks the committed output (dist/cards, README.md, data/stats.json) plus the pure logic.
// Run after `node src/index.mjs`:  npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { streaks, sumLast, topLanguages, heatGrid } from "../src/stats/derive.mjs";
import { sanitize, namespaceIds } from "../src/icons.mjs";
import { validateProfile } from "../src/validate.mjs";
import { SLOT } from "../src/cards/kit.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CARDS = path.join(ROOT, "dist", "cards");
const README = readFileSync(path.join(ROOT, "..", "README.md"), "utf8");
const files = readdirSync(CARDS).filter((f) => f.endsWith(".svg"));
const read = (f) => readFileSync(path.join(CARDS, f), "utf8");

// ---------- generated cards ----------

test("cards exist", () => assert.ok(files.length >= 10, `only ${files.length} cards found; did you run node src/index.mjs?`));

test("every card is inert, titled, small and timestamp-free", () => {
  for (const f of files) {
    const svg = read(f);
    assert.ok(svg.startsWith("<svg "), `${f}: not an svg`);
    assert.match(svg, /<title id="t">[^<]+<\/title>/, `${f}: missing <title>`);
    assert.ok(Buffer.byteLength(svg) <= 150 * 1024, `${f}: over 150 KB`);
    assert.doesNotMatch(svg, /<(script|foreignObject|image|use|iframe|a)\b/i, `${f}: forbidden element`);
    assert.doesNotMatch(svg, /\son[a-z]+\s*=/i, `${f}: event handler`);
    assert.doesNotMatch(svg.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, ""), /https?:\/\//, `${f}: external URL`);
    assert.doesNotMatch(svg, /href\s*=|@import|url\(\s*["']?(?!#)/i, `${f}: external reference`);
    assert.doesNotMatch(svg, /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, `${f}: timestamp (would dirty the daily commit)`);
    assert.match(svg, /prefers-reduced-motion/, `${f}: motion is not gated`);
  }
});

test("theme variants come in pairs", () => {
  for (const f of files.filter((f) => f.endsWith("-light.svg")))
    assert.ok(files.includes(f.replace("-light.svg", "-dark.svg")), `${f}: no dark twin`);
  for (const f of files.filter((f) => f.endsWith("-dark.svg")))
    assert.ok(files.includes(f.replace("-dark.svg", "-light.svg")), `${f}: no light twin`);
});

test("each card is drawn at exactly its slot width", () => {
  const widths = new Set(Object.values(SLOT));
  for (const f of files) {
    const m = read(f).match(/width="(\d+)" height="(\d+)" viewBox="0 0 (\d+) (\d+)"/);
    assert.ok(m, `${f}: no size`);
    assert.ok(widths.has(+m[1]), `${f}: width ${m[1]} is not a slot width`);
    assert.equal(m[1], m[3]);
    assert.equal(m[2], m[4]);
  }
});

// ---------- README ----------

test("README is generated and clean", () => {
  assert.ok(README.startsWith("<!-- GENERATED"), "missing generated banner");
  assert.doesNotMatch(README, /\{\{|<!-- tiles:/, "unexpanded template markers");
  assert.doesNotMatch(README, /target=/i, "GitHub strips target=");
  assert.doesNotMatch(README, /\p{Extended_Pictographic}/u, "emoji in README");
});

test("README references exactly the cards that exist", () => {
  const refs = new Set([...README.matchAll(/profile\/dist\/cards\/([\w-]+\.svg)/g)].map((m) => m[1]));
  for (const r of refs) assert.ok(files.includes(r), `README points at missing ${r}`);
  for (const f of files) assert.ok(refs.has(f), `${f} is not used by the README (stale card)`);
});

test("quarter, third and half tiles always fill whole rows (no ragged edge)", () => {
  const widths = [...README.matchAll(/<img src="profile[^"]*" width="([\d.]+)%"/g)].map((m) => parseFloat(m[1]));
  const total = (w) => widths.filter((x) => x === w).length * w;
  assert.equal(total(25) % 100, 0, "quarter tiles do not fill whole rows");
  assert.equal(total(50) % 100, 0, "half tiles do not fill whole rows");
  const thirds = widths.filter((x) => x === 33.33).length;
  assert.equal(thirds % 3, 0, "third tiles do not fill whole rows");
});

// ---------- privacy ----------

test("snapshot holds only public aggregates", () => {
  const snap = JSON.parse(readFileSync(path.join(ROOT, "data", "stats.json"), "utf8"));
  assert.deepEqual(Object.keys(snap).sort(), ["contrib", "languages", "user"]);
  assert.deepEqual(Object.keys(snap.user).sort(), ["createdAt", "followers", "login", "name", "publicRepos", "stars"]);
  assert.doesNotMatch(JSON.stringify(snap), /restricted|private/i);
  for (const l of snap.languages) assert.deepEqual(Object.keys(l).sort(), ["bytes", "color", "name"]);
});

// ---------- derive ----------

const mk = (counts, start = "2026-01-01") =>
  counts.map((c, i) => ({ date: new Date(Date.parse(`${start}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10), c }));

test("streaks: counts a run that ends today", () => {
  assert.deepEqual(streaks(mk([0, 1, 1, 0, 2, 3, 4])), { current: 3, longest: 3, longestEnd: "2026-01-07" });
});
test("streaks: an empty today does not break the streak yet", () => {
  assert.equal(streaks(mk([1, 1, 1, 0])).current, 3);
});
test("streaks: two empty days do", () => {
  assert.equal(streaks(mk([1, 1, 1, 0, 0])).current, 0);
});
test("streaks: no data", () => assert.deepEqual(streaks([]), { current: 0, longest: 0, longestEnd: null }));

test("sumLast covers n days ending at the last entry", () => {
  const d = mk(Array(10).fill(1));
  assert.equal(sumLast(d, 3), 3);
  assert.equal(sumLast(d, 99), 10);
  assert.equal(sumLast([], 5), 0);
});

test("topLanguages: percentages total exactly 100 and respect exclude/limit", () => {
  const langs = [
    { name: "A", color: "#111", bytes: 500 },
    { name: "B", color: "#222", bytes: 333 },
    { name: "C", color: "#333", bytes: 111 },
    { name: "D", color: "#444", bytes: 33 },
    { name: "Skip", color: "#555", bytes: 99999 },
  ];
  const rows = topLanguages(langs, { limit: 3, exclude: ["Skip"] });
  assert.deepEqual(rows.map((r) => r.name), ["A", "B", "C", "Other"]);
  assert.equal(Math.round(rows.reduce((s, r) => s + r.pct, 0) * 10) / 10, 100);
  assert.deepEqual(topLanguages([], {}), []);
});

test("heatGrid: 16 weeks, 7 rows, no cell after the last date", () => {
  // 2026-12-20 is a Sunday, so the last column holds exactly one day.
  const n = 140;
  const start = new Date(Date.parse("2026-12-20T00:00:00Z") - (n - 1) * 86400000).toISOString().slice(0, 10);
  const grid = heatGrid({ lastDate: "2026-12-20", recent: { start, counts: Array(n).fill(2).join(","), levels: "3".repeat(n) } }, 16);
  assert.equal(grid.length, 16);
  assert.ok(grid.every((c) => c.length === 7));
  assert.equal(grid.at(-1).filter(Boolean).length, 1);
  assert.equal(grid.at(-1)[0].date, "2026-12-20");
  assert.equal(grid[0].filter(Boolean).length, 7);
});

// ---------- icons and profile ----------

test("sanitize accepts plain vectors and rejects raster, scripts and external refs", () => {
  assert.match(sanitize('<svg viewBox="0 0 8 8" xmlns="x"><path d="M0 0h8v8z"/></svg>', "ok"), /^<svg viewBox="0 0 8 8">/);
  assert.throws(() => sanitize('<svg viewBox="0 0 8 8"><image href="data:image/png;base64,AAAA"/></svg>', "x"), /disallowed/);
  assert.throws(() => sanitize('<svg viewBox="0 0 8 8"><script>1</script></svg>', "x"), /disallowed/);
  assert.throws(() => sanitize('<svg viewBox="0 0 8 8"><path onclick="x()" d="M0 0"/></svg>', "x"), /event handler/);
  assert.throws(() => sanitize('<svg viewBox="0 0 8 8"><path fill="url(https://e.com/a)" d="M0 0"/></svg>', "x"), /external/);
});

test("namespaceIds rewrites ids, url() and fragment hrefs together", () => {
  const out = namespaceIds('<svg><defs><linearGradient id="g"/></defs><path fill="url(#g)"/></svg>', "p-");
  assert.match(out, /id="p-g"/);
  assert.match(out, /url\(#p-g\)/);
});

test("validateProfile names the missing field", () => {
  const good = JSON.parse(readFileSync(path.join(ROOT, "data", "profile.json"), "utf8"));
  assert.doesNotThrow(() => validateProfile(structuredClone(good)));
  assert.throws(() => validateProfile({ ...good, tagline: "" }), /"tagline"/);
  assert.throws(() => validateProfile({ ...good, socials: [] }), /"socials"/);
  assert.throws(() => validateProfile({ ...good, stack: { Tools: [] } }), /Tools/);
});
