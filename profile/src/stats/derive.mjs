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

/** The last n calendar days ending at the last entry. */
const lastN = (days, n) => {
  if (!days.length) return [];
  const cutoff = t(days.at(-1).date) - (n - 1) * DAY;
  return days.filter((d) => t(d.date) >= cutoff);
};

/** Sum of the last n calendar days ending at the last entry. */
export const sumLast = (days, n) => lastN(days, n).reduce((s, d) => s + d.c, 0);
export const activeDays = (days, n = 365) => lastN(days, n).filter((d) => d.c > 0).length;

/** Busiest single day in the last n days (earliest wins a tie). */
export function bestDay(days, n = 365) {
  let best = { count: 0, date: null };
  for (const d of lastN(days, n)) if (d.c > best.count) best = { count: d.c, date: d.date };
  return best;
}

/** Contributions per weekday, Sunday first, over the last n days. */
export function weekdayRhythm(days, n = 365) {
  const w = [0, 0, 0, 0, 0, 0, 0];
  for (const d of lastN(days, n)) w[new Date(t(d.date)).getUTCDay()] += d.c;
  return w;
}

/** Totals for the n calendar months ending with the month of the last entry, oldest first. */
export function monthly(days, n = 12) {
  if (!days.length) return [];
  const last = days.at(-1).date;
  let y = Number(last.slice(0, 4));
  let m = Number(last.slice(5, 7));
  const keys = [];
  for (let i = 0; i < n; i++) {
    keys.unshift(`${y}-${String(m).padStart(2, "0")}`);
    if (--m === 0) { m = 12; y--; }
  }
  const sums = new Map(keys.map((k) => [k, 0]));
  for (const d of days) {
    const k = d.date.slice(0, 7);
    if (sums.has(k)) sums.set(k, sums.get(k) + d.c);
  }
  return keys.map((k) => ({ month: k, count: sums.get(k) }));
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

/** The compact `recent` strings from the snapshot, expanded to [{date, c, l}]. */
export function recentDays(contrib) {
  const counts = contrib.recent.counts.split(",").map(Number);
  const levels = [...contrib.recent.levels].map(Number);
  const start = t(contrib.recent.start);
  return counts.map((c, i) => ({ date: fmtDate(start + i * DAY), c, l: levels[i] ?? 0 }));
}

/**
 * Heatmap grid ending at the last date: columns are weeks (Sunday first), rows are weekdays.
 * Returns cols arrays of 7 cells ({level, count, date} or null for days after the last date).
 */
export function heatGrid(contrib, cols = 16) {
  const byDate = new Map(recentDays(contrib).map((d) => [d.date, { count: d.c, level: d.l }]));
  const last = t(contrib.lastDate);
  const lastWeekStart = last - new Date(last).getUTCDay() * DAY;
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

/**
 * The all-time total in two parts. The calendar already counts private work as anonymous numbers,
 * so public + private always adds back up to the headline figure, whatever the inputs.
 */
export function splitContributions(allTime, privateCount = 0) {
  const total = Math.max(0, allTime);
  const priv = Math.min(Math.max(0, privateCount), total);
  return { private: priv, public: total - priv };
}

export const fmt = (n) => Number(n).toLocaleString("en-US");

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** 2026-12-04 -> "4 Dec 2026" */
export const fmtDay = (iso) => (iso ? `${Number(iso.slice(8, 10))} ${MON[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : "");

export function derive(snapshot, profile) {
  const days = recentDays(snapshot.contrib);
  return {
    user: snapshot.user,
    contrib: snapshot.contrib,
    split: splitContributions(snapshot.contrib.allTime, snapshot.contrib.privateContributions),
    languages: topLanguages(snapshot.languages, profile.languages),
    grid: heatGrid(snapshot.contrib, 53),
    monthly: monthly(days),
    weekday: weekdayRhythm(days),
    activeDays: activeDays(days),
    bestDay: bestDay(days),
  };
}
