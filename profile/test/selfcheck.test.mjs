// Checks the committed output (dist/cards, README.md, data/stats.json) plus the pure logic.
// Run after `node src/index.mjs`:  npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { streaks, sumLast, topLanguages, heatGrid, monthly, weekdayRhythm, activeDays, bestDay, fmtDay, splitContributions } from "../src/stats/derive.mjs";
import { sanitize, namespaceIds } from "../src/icons.mjs";
import { validateProfile } from "../src/validate.mjs";
import { SLOT } from "../src/cards/kit.mjs";
import { LOUD, PAL, THEMES, contrast } from "../src/render/theme.mjs";
import { SLOT_FILL } from "../src/cards/stats.mjs";
import { cutPath } from "../src/render/shapes.mjs";
import { shape, ink } from "../src/render/draw.mjs";
import { breakWord, nameLogo } from "../src/render/kana.mjs";
import { onDisc } from "../src/render/moon.mjs";
import { CSS, rollNumber } from "../src/render/motion.mjs";
import { canvas } from "../src/render/canvas.mjs";
import { loadFonts, compactPath } from "../src/render/text.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CARDS = path.join(ROOT, "dist", "cards");
const README = readFileSync(path.join(ROOT, "..", "README.md"), "utf8");
const files = readdirSync(CARDS).filter((f) => f.endsWith(".svg"));
const read = (f) => readFileSync(path.join(CARDS, f), "utf8");
const ANIMATIONS = ["rise", "fade", "pop", "dash", "echo", "grow", "sweep", "roll", "draw", "pulse", "glitch"];
const REDUCED = "@media (prefers-reduced-motion:reduce){*{animation:none!important}}";

// ---------- generated cards ----------

test("cards exist", () => assert.ok(files.length >= 10, `only ${files.length} cards found; did you run node src/index.mjs?`));

test("every card is inert, titled, small and timestamp-free", () => {
  for (const f of files) {
    const svg = read(f);
    assert.ok(svg.startsWith("<svg "), `${f}: not an svg`);
    assert.match(svg, /<title id="t">[^<]+<\/title>/, `${f}: missing <title>`);
    assert.ok(Buffer.byteLength(svg) <= 150 * 1024, `${f}: over 150 KB`);
    assert.doesNotMatch(svg, /<(script|foreignObject|image|iframe|a|animate\w*|set)\b/i, `${f}: forbidden element`);
    assert.doesNotMatch(svg, /\son[a-z]+\s*=/i, `${f}: event handler`);
    assert.doesNotMatch(svg.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, ""), /https?:\/\//, `${f}: external URL`);
    assert.doesNotMatch(svg, /@import|xlink:href/i, `${f}: external reference`);
    assert.doesNotMatch(svg, /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, `${f}: timestamp (would dirty the daily commit)`);
  }
});

test("references stay inside the file: <use> and url() only point at ids defined there, once", () => {
  for (const f of files) {
    const svg = read(f);
    const all = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const ids = new Set(all);
    assert.equal(ids.size, all.length, `${f}: duplicate id`);
    for (const [, ref] of svg.matchAll(/\shref="([^"]*)"/g)) {
      assert.match(ref, /^#/, `${f}: href="${ref}" is not internal`);
      assert.ok(ids.has(ref.slice(1)), `${f}: href="${ref}" points nowhere`);
    }
    for (const [, ref] of svg.matchAll(/url\(\s*["']?([^)"']*)/g)) {
      assert.match(ref, /^#/, `${f}: url(${ref}) is not internal`);
      assert.ok(ids.has(ref.slice(1)), `${f}: url(${ref}) points nowhere`);
    }
  }
});

test("motion: reduced motion stops everything, entrances let go when done", () => {
  assert.ok(CSS.includes(REDUCED), "reduced-motion override missing from the CSS");
  // `both`/`forwards` would keep finished entrances composited (soft text in Chrome)
  assert.doesNotMatch(CSS, /\b(both|forwards)\b/, "an entrance keeps its effect after it ends");
  for (const f of files) assert.ok(read(f).includes(REDUCED), `${f}: motion is not gated by prefers-reduced-motion`);
});

test("motion: animated elements never carry their own transform, and every class has CSS", () => {
  for (const f of files) {
    const svg = read(f);
    for (const [tag, cls] of svg.matchAll(/<[a-zA-Z]+\b[^>]*\bclass="([\w-]+)"[^>]*>/g)) {
      assert.ok(ANIMATIONS.includes(cls), `${f}: unknown class "${cls}"`);
      assert.ok(CSS.includes(`.${cls}{`), `${f}: class "${cls}" has no CSS`);
      // a CSS transform replaces the transform attribute, so this element would jump
      assert.doesNotMatch(tag, /\stransform=/, `${f}: animated element with a transform attribute: ${tag.slice(0, 90)}`);
    }
  }
});

test("every CSS variable a card uses is set in that card", () => {
  for (const f of files) {
    const svg = read(f).replace(/<style>[\s\S]*?<\/style>/, ""); // the shared CSS is in every card
    const set = new Set([...svg.matchAll(/--(\w+):/g)].map((m) => m[1]));
    for (const [, name] of svg.matchAll(/var\(--(\w+)\)/g)) assert.ok(set.has(name), `${f}: --${name} is never set`);
    assert.doesNotMatch(svg, /undefined|NaN/, `${f}: a value went missing`);
  }
});

test("light is drawn with gradients: blur filters would be recomputed on every animated frame", () => {
  for (const f of files) assert.doesNotMatch(read(f), /<filter|filter=|mix-blend-mode/, `${f}: uses a filter`);
  for (const [, n] of CSS.matchAll(/animation:\w+ [^;}]*?(infinite)/g)) assert.fail(`a loop never rests (${n})`);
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

test("half tiles that share a row share a height", () => {
  const h = (f) => +read(f).match(/height="(\d+)"/)[1];
  assert.equal(h("stats.svg"), h("activity.svg"), "stats and activity sit side by side");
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
  // The only private figure is one anonymous total; nothing else about private work is kept.
  assert.deepEqual(Object.keys(snap.contrib).sort(), [
    "allTime", "currentStreak", "last12", "lastDate", "longestEnd", "longestStreak", "privateContributions", "publicCommits", "publicPRs", "recent",
  ]);
  assert.deepEqual(Object.keys(snap.contrib.recent).sort(), ["counts", "levels", "start"]);
  for (const k of ["allTime", "currentStreak", "last12", "longestStreak", "privateContributions", "publicCommits", "publicPRs"])
    assert.ok(Number.isInteger(snap.contrib[k]) && snap.contrib[k] >= 0, `contrib.${k} is not a count`);
  assert.ok(snap.contrib.privateContributions <= snap.contrib.allTime, "more private contributions than contributions");
  assert.match(snap.contrib.recent.counts, /^\d+(,\d+)*$/);
  assert.match(snap.contrib.recent.levels, /^[0-4]+$/);
  assert.doesNotMatch(JSON.stringify(snap), /restricted|\w\/\w/i, "raw private-data field or a repository name (owner/name)");
  assert.equal((JSON.stringify(snap).match(/private/gi) ?? []).length, 1, "'private' may appear once, as the single total");
  for (const l of snap.languages) assert.deepEqual(Object.keys(l).sort(), ["bytes", "color", "name"]);
});

// ---------- design tokens ----------

test("text stays readable: WCAG AA (4.5:1) on every card surface", () => {
  const check = (fg, bg, what) => assert.ok(contrast(fg, bg) >= 4.5, `${what}: ${contrast(fg, bg).toFixed(2)}:1`);
  for (const [name, c] of Object.entries(LOUD)) {
    for (const k of ["fg", "sub", "accent"]) check(c[k], c.bg, `${name}.${k}`);
    check(c.fg, c.hi, `${name}.fg on its brightest ground`);
  }
  for (const t of Object.values(THEMES))
    for (const k of ["text", "muted", "accent"]) for (const s of ["top", "surface"]) check(t[k], t[s], `${t.name}.${k} on ${s}`);
  for (const k of ["fg", "sub"]) check(LOUD.stats[k], SLOT_FILL, `stats counter ${k}`);
  // interface colours on ink: tags, the heatmap, chart labels, button labels
  for (const k of ["yellow", "cyan", "paper", "magenta"]) check(PAL[k], PAL.ink, `${k} on ink`);
  check(PAL.cyan, LOUD.footer.bg, "footer caption");
});

test("cutPath: chamfers only the corners asked for and stays inside the box", () => {
  assert.equal(cutPath(0, 0, 10, 10), "M0 0L10 0L10 10L0 10Z");
  assert.equal(cutPath(5, 7, 40, 20, { tl: 6, br: 6 }), "M11 7L45 7L45 21L39 27L5 27L5 13Z");
  for (const [w, h, k] of [[100, 60, 20], [434, 620, 30], [10, 10, 40]])
    for (const [, x, y] of cutPath(5, 7, w, h, { tl: k, tr: k, br: k, bl: k }).matchAll(/([\d.]+) ([\d.]+)/g)) {
      assert.ok(+x >= 5 && +x <= 5 + w, `x ${x} outside ${w}x${h} cut ${k}`);
      assert.ok(+y >= 7 && +y <= 7 + h, `y ${y} outside ${w}x${h} cut ${k}`);
    }
});

test("shape: closed, through every point, straight between corners, subpaths in one path", () => {
  assert.equal(shape("0,0! 10,0! 10,10! 0,10!"), "m0 0h10v10h-10v-10z");
  const d = shape("0,0! 10,0! 5,8! / 20,20! 30,20! 25,28!");
  assert.equal(d.match(/z/g).length, 2);
  assert.match(shape("0,0 10,0 10,10 0,10"), /^m0 0c.*z$/); // no corners: all curves
});

test("ink: a stroke is an outline that swells to its full width and thins at the ends", () => {
  const d = ink("0,0 50,0 100,0", 10, { from: 0, to: 0, peak: 0.5 });
  assert.match(d, /^m0 0.*z$/);
  const ys = [];
  let y = 0;
  for (const [, cmd, args] of d.matchAll(/([mclhvz])([^mclhvz]*)/g)) {
    const n = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (cmd === "c") for (let i = 5; i < n.length; i += 6) ys.push((y += n[i]));
    else if (cmd === "l" || cmd === "m") ys.push((y += n[1] ?? 0));
    else if (cmd === "v") ys.push((y += n[0]));
  }
  assert.equal(Math.max(...ys.map(Math.abs)), 5, "half the width at the peak");
});

test("logo: a word breaks in the middle and never in front of a small kana or a long-vowel mark", () => {
  assert.deepEqual(breakWord("マシュクル"), ["マシュ", "クル"]);
  assert.deepEqual(breakWord("タナカ"), ["タナカ"]);
  for (const word of ["マシュクル", "アブドゥラー", "キャシャーン", "シュチュエーション"]) {
    const lines = breakWord(word);
    assert.equal(lines.join(""), word);
    for (const line of lines) assert.doesNotMatch(line, /^[ァィゥェォッャュョヮー]/, word);
  }
});

test("logo: keeps to its width for any name, also with kana that only the typeface has", () => {
  loadFonts();
  for (const name of ["アブドゥラ・マシュクル", "マシュクル", "タナカ・ユウキ", "ヴィクトリア・シュチュエーション"]) {
    const c = canvas("t");
    const { markup, h } = nameLogo(c, name, 350);
    assert.ok(h > 0 && h < 420, `${name}: ${h} px high`);
    assert.doesNotMatch(c.defs() + markup, /NaN|undefined/, name);
    // the lettering itself is the first path; follow its relative commands to find its right edge
    const d = c.defs().match(/<path id="[^"]+" d="([^"]+)"/)[1];
    let [x, start, right] = [0, 0, 0];
    for (const [, cmd, args] of d.matchAll(/([mlhvqcz])([^mlhvqcz]*)/gi)) {
      const n = (args.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
      const size = { m: 2, l: 2, h: 1, v: 1, q: 4, c: 6 }[cmd.toLowerCase()];
      if (!size) { x = start; continue; }
      for (let i = 0; i < n.length; i += size) {
        if (cmd !== "v") x = (cmd === cmd.toUpperCase() ? 0 : x) + (cmd === "h" ? n[i] : n[i + size - 2]);
        if (cmd.toLowerCase() === "m" && i === 0) start = x;
        right = Math.max(right, x);
      }
    }
    assert.ok(right > 120 && right < 440, `${name}: reaches ${right.toFixed(0)} px`);
  }
});

test("moon: the seas are where they are on the real one, north to the left", () => {
  const [u, v] = onDisc(0, 90); // the eastern limb rises first
  assert.ok(Math.abs(u) < 1e-9 && Math.abs(v + 1) < 1e-9);
  assert.ok(onDisc(90, 0)[0] < -0.99, "north points left");
  const [tu, tv] = onDisc(-43, -11); // Tycho, in the far south
  assert.ok(tu > 0.6 && Math.abs(tv) < 0.25);
});

test("compactPath: relative output lands on the same rounded points", () => {
  const cmds = [
    { type: "M", x: 10.04, y: 20.06 },
    { type: "L", x: 15.5, y: 20.06 },
    { type: "Q", x1: 16, y1: 21, x: 15.5, y: 25.25 },
    { type: "C", x1: 14, y1: 26, x2: 12, y2: 26, x: 10.04, y: 25.25 },
    { type: "Z" },
    { type: "M", x: 30, y: 30 },
    { type: "L", x: 30, y: 31.5 },
    { type: "Z" },
  ];
  assert.equal(compactPath(cmds), "m10 20.1h5.5q.5.9 0 5.2c-1.5.7-3.5.7-5.5 0zm20 9.9v1.5z");
});

test("odometer: every column starts on 0 and lands on its own digit at the baseline", () => {
  loadFonts();
  const c = canvas("test");
  const size = 50;
  const y = 100;
  const value = "907";
  const out = rollNumber(c, 0, y, value, { size, fill: "#000" });
  const cols = [...out.matchAll(/<g class="roll" style="--from:([\d.]+)px;[^"]*">(.*?)<\/g>/g)];
  assert.equal(cols.length, value.length);
  [...value].forEach((digit, i) => {
    assert.equal(Number(cols[i][1]), +(Number(digit) * size * 1.2).toFixed(2), `column ${i} starts at the wrong offset`);
    const onBaseline = [...cols[i][2].matchAll(/<use href="#(\w+)" transform="translate\([\d.-]+ ([\d.-]+)\)/g)].filter(
      (m) => Math.abs(Number(m[2]) - y) < 0.01,
    );
    assert.equal(onBaseline.length, 1);
    assert.equal(onBaseline[0][1], c.glyph("display", digit), `column ${i} does not land on ${digit}`);
  });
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

test("activeDays and bestDay only look at the last n days", () => {
  const d = mk([9, 0, 1, 0, 2]);
  assert.equal(activeDays(d, 3), 2);
  assert.deepEqual(bestDay(d, 3), { count: 2, date: "2026-01-05" });
  assert.deepEqual(bestDay(d, 99), { count: 9, date: "2026-01-01" });
  assert.deepEqual(bestDay([], 5), { count: 0, date: null });
});

test("monthly: whole calendar months ending with the last entry's month, empty months included", () => {
  assert.deepEqual(monthly(mk([1, 2, 3], "2026-03-30"), 3), [
    { month: "2026-02", count: 0 },
    { month: "2026-03", count: 3 },
    { month: "2026-04", count: 3 },
  ]);
  assert.deepEqual(monthly(mk([5], "2026-01-15"), 2).map((m) => m.month), ["2025-12", "2026-01"]);
  assert.deepEqual(monthly([], 12), []);
});

test("weekdayRhythm: totals per weekday, Sunday first", () => {
  // 2026-12-20 is a Sunday
  assert.deepEqual(weekdayRhythm(mk([1, 2, 3, 4, 5, 6, 7, 10], "2026-12-20")), [11, 2, 3, 4, 5, 6, 7]);
});

test("splitContributions: public + private always adds back up to the total", () => {
  assert.deepEqual(splitContributions(924, 624), { private: 624, public: 300 });
  assert.deepEqual(splitContributions(924), { private: 0, public: 924 });
  assert.deepEqual(splitContributions(10, 50), { private: 10, public: 0 }, "private can never exceed the total");
  assert.deepEqual(splitContributions(10, -3), { private: 0, public: 10 });
  assert.deepEqual(splitContributions(0, 5), { private: 0, public: 0 });
  for (const [t, p] of [[917, 593], [1, 1], [500, 0], [7, 3]]) {
    const s = splitContributions(t, p);
    assert.equal(s.private + s.public, t);
    assert.ok(s.private >= 0 && s.public >= 0);
  }
});

test("the stats card says how much of its total is private, and that its tiles are public only", () => {
  const snap = JSON.parse(readFileSync(path.join(ROOT, "data", "stats.json"), "utf8"));
  const svg = read("stats.svg");
  const title = svg.match(/<title id="t">([^<]+)<\/title>/)[1];
  const priv = snap.contrib.privateContributions;
  if (priv > 0) {
    assert.match(title, new RegExp(`${priv.toLocaleString("en-US")} of them private \\(counts only\\)`));
    assert.match(README, /of them private \(counts only\)/, "README alt text");
  } else assert.doesNotMatch(title, /private/);
  assert.match(title, /public commits/);
  assert.match(title, /public PRs/);
  assert.doesNotMatch(title, /pull requests/, "an unlabelled PR count would read as including private PRs");
});

test("fmtDay writes dates the way the cards print them", () => {
  assert.equal(fmtDay("2026-12-02"), "2 Dec 2026");
  assert.equal(fmtDay(null), "");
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

test("heatGrid: whole weeks, 7 rows, no cell after the last date", () => {
  // 2026-12-20 is a Sunday, so the last column holds exactly one day.
  const n = 371;
  const start = new Date(Date.parse("2026-12-20T00:00:00Z") - (n - 1) * 86400000).toISOString().slice(0, 10);
  const contrib = { lastDate: "2026-12-20", recent: { start, counts: Array(n).fill(2).join(","), levels: "3".repeat(n) } };
  for (const cols of [16, 53]) {
    const grid = heatGrid(contrib, cols);
    assert.equal(grid.length, cols);
    assert.ok(grid.every((c) => c.length === 7));
    assert.equal(grid.at(-1).filter(Boolean).length, 1);
    assert.equal(grid.at(-1)[0].date, "2026-12-20");
    assert.equal(grid[0].filter(Boolean).length, 7);
    assert.ok(grid.flat().filter(Boolean).every((d) => d.level === 3 && d.count === 2));
  }
});

// ---------- icons and profile ----------

test("sanitize accepts plain vectors and rejects raster, scripts, <use> and external refs", () => {
  assert.match(sanitize('<svg viewBox="0 0 8 8" xmlns="x"><path d="M0 0h8v8z"/></svg>', "ok"), /^<svg viewBox="0 0 8 8">/);
  assert.throws(() => sanitize('<svg viewBox="0 0 8 8"><image href="data:image/png;base64,AAAA"/></svg>', "x"), /disallowed/);
  assert.throws(() => sanitize('<svg viewBox="0 0 8 8"><script>1</script></svg>', "x"), /disallowed/);
  assert.throws(() => sanitize('<svg viewBox="0 0 8 8"><use href="#a"/></svg>', "x"), /disallowed/);
  assert.throws(() => sanitize('<svg viewBox="0 0 8 8"><path onclick="x()" d="M0 0"/></svg>', "x"), /event handler/);
  assert.throws(() => sanitize('<svg viewBox="0 0 8 8"><path fill="url(https://e.com/a)" d="M0 0"/></svg>', "x"), /external/);
});

test("namespaceIds rewrites ids, url() and fragment hrefs together", () => {
  const out = namespaceIds('<svg><defs><linearGradient id="g"/></defs><path fill="url(#g)"/></svg>', "p-");
  assert.match(out, /id="p-g"/);
  assert.match(out, /url\(#p-g\)/);
});

test("validateProfile names the missing field and checks the optional ones", () => {
  const good = JSON.parse(readFileSync(path.join(ROOT, "data", "profile.json"), "utf8"));
  assert.doesNotThrow(() => validateProfile(structuredClone(good)));
  assert.throws(() => validateProfile({ ...good, tagline: "" }), /"tagline"/);
  assert.throws(() => validateProfile({ ...good, socials: [] }), /"socials"/);
  assert.throws(() => validateProfile({ ...good, stack: { Tools: [] } }), /Tools/);
  assert.throws(() => validateProfile({ ...structuredClone(good), focus: "Laravel" }), /"focus"/);
  assert.throws(() => validateProfile({ ...structuredClone(good), status: 1 }), /"status"/);
  assert.throws(() => validateProfile({ ...structuredClone(good), nameJa: 1 }), /"nameJa"/);
  const bare = structuredClone(good);
  delete bare.nameJa;
  delete bare.status;
  delete bare.focus;
  assert.deepEqual(validateProfile(bare).focus, []);
});
