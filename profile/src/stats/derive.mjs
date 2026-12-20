// Pure functions: no network, no clock. Everything is computed relative to the last date in the
// data, so rendering the same snapshot twice gives byte-identical output.

const DAY = 86400000;
const t = (date) => Date.parse(`${date}T00:00:00Z`);
const fmtDate = (ms) => new Date(ms).toISOString().slice(0, 10);

/**
 * days: [{date, c}] sorted ascending, one entry per day.
 * current: consecutive active days ending on the last day, or on the day before it when the last
 *          day is still empty (today is not over yet).
 */
export function streaks(days) {
  let longest = 0, longestEnd = null, run = 0;
  for (const d of days) {
    run = d.c > 0 ? run + 1 : 0;
    if (run > longest) { longest = run; longestEnd = d.date; }
  }
  let i = days.length - 1;
  if (i >= 0 && days[i].c === 0) i--;
  let current = 0;
  while (i >= 0 && days[i].c > 0) { current++; i--; }
  return { current, longest, longestEnd };
}

/** Sum of the last n calendar days ending at the last entry. */
export function sumLast(days, n) {
  if (!days.length) return 0;
  const cutoff = t(days.at(-1).date) - (n - 1) * DAY;
  return days.filter((d) => t(d.date) >= cutoff).reduce((s, d) => s + d.c, 0);
}

/** Top languages with percentages that always sum to 100 (rest is grouped as "Other"). */
export function topLanguages(languages, { limit = 6, exclude = [] } = {}) {
  const pool = languages.filter((l) => !exclude.includes(l.name));
  const total = pool.reduce((n, l) => n + l.bytes, 0);
  if (!total) return [];
  const top = pool.slice(0, limit);
  const rest = pool.slice(limit).reduce((n, l) => n + l.bytes, 0);
  const rows = top.map((l) => ({ name: l.name, color: l.color || "#8B949E", bytes: l.bytes }));
  if (rest > 0) rows.push({ name: "Other", color: "#8B949E", bytes: rest });
  const pct = rows.map((r) => (r.bytes / total) * 100);
  // largest-remainder rounding to 1 decimal, forced to total exactly 100.0
  const tenths = pct.map((p) => Math.floor(p * 10));
  let left = 1000 - tenths.reduce((a, b) => a + b, 0);
  const order = pct.map((p, i) => [p * 10 - Math.floor(p * 10), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) { if (left-- > 0) tenths[i]++; }
  return rows.map((r, i) => ({ ...r, pct: tenths[i] / 10 }));
}

/**
 * Heatmap grid ending at the last date: columns are weeks (Sunday first), rows are weekdays.
 * Returns cols arrays of 7 cells ({level, count, date} or null for days after the last date).
 */
export function heatGrid(contrib, cols = 16) {
  const counts = contrib.recent.counts.split(",").map(Number);
  const levels = [...contrib.recent.levels].map(Number);
  const start = t(contrib.recent.start);
  const byDate = new Map(counts.map((c, i) => [fmtDate(start + i * DAY), { count: c, level: levels[i] }]));
  const last = t(contrib.lastDate);
  const weekday = new Date(last).getUTCDay();
  const lastWeekStart = last - weekday * DAY;
  const grid = [];
  for (let c = 0; c < cols; c++) {
    const colStart = lastWeekStart - (cols - 1 - c) * 7 * DAY;
    const col = [];
    for (let r = 0; r < 7; r++) {
      const ms = colStart + r * DAY;
      const date = fmtDate(ms);
      col.push(ms > last ? null : { date, ...(byDate.get(date) ?? { count: 0, level: 0 }) });
    }
    grid.push(col);
  }
  return grid;
}

export const fmt = (n) => Number(n).toLocaleString("en-US");

export function derive(snapshot, profile) {
  return {
    user: snapshot.user,
    contrib: snapshot.contrib,
    languages: topLanguages(snapshot.languages, profile.languages),
    grid: heatGrid(snapshot.contrib),
  };
}
