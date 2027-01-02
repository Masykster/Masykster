// Drawing tools for the illustrations: smooth shapes and tapered ink strokes, written as short
// strings of points.
//
//   "10,20 30,5! 50,20"   points separated by spaces; "!" makes a sharp corner
//   "… / …"               starts another subpath, so many strokes of one colour share one <path>
//
// Curves pass through every point. Each handle is a third of its segment long, along the direction
// from the previous point to the next one, which keeps curves calm however uneven the spacing is.
import { compactPath } from "./text.mjs";

const parse = (str) =>
  str
    .trim()
    .split(/\s*\/\s*/)
    .map((sub) =>
      sub.split(/\s+/).map((t) => {
        const [x, y] = t.replace("!", "").split(",").map(Number);
        return { x, y, c: t.endsWith("!") };
      }),
    );

const unit = (dx, dy) => {
  const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
};

/** Unit tangents entering and leaving every point (different at corners). */
function tangents(p, closed) {
  const n = p.length;
  return p.map((q, i) => {
    const a = closed ? p[(i + n - 1) % n] : p[i - 1];
    const b = closed ? p[(i + 1) % n] : p[i + 1];
    const into = a && unit(q.x - a.x, q.y - a.y);
    const out = b && unit(b.x - q.x, b.y - q.y);
    if (q.c || !a || !b) return [into ?? out, out ?? into];
    const t = unit(b.x - a.x, b.y - a.y);
    return [t, t];
  });
}

const cubic = (p, q, tp, tq) => {
  const l = Math.hypot(q.x - p.x, q.y - p.y) / 3;
  return { type: "C", x1: p.x + tp[0] * l, y1: p.y + tp[1] * l, x2: q.x - tq[0] * l, y2: q.y - tq[1] * l, x: q.x, y: q.y };
};

/** Map every coordinate of a command list through f(x, y) -> [x, y]. */
const warp = (cmds, f) =>
  cmds.map((c) => {
    const o = { type: c.type };
    for (const k of ["1", "2", ""]) if (c[`x${k}`] != null) [o[`x${k}`], o[`y${k}`]] = f(c[`x${k}`], c[`y${k}`]);
    return o;
  });

/** Closed smooth shape(s) as path commands. */
function shapeCmds(str) {
  return parse(str).flatMap((p) => {
    const t = tangents(p, true);
    const cmds = [{ type: "M", x: p[0].x, y: p[0].y }];
    p.forEach((a, i) => {
      const j = (i + 1) % p.length;
      const b = p[j];
      cmds.push(a.c && b.c ? { type: "L", x: b.x, y: b.y } : cubic(a, b, t[i][1], t[j][0]));
    });
    return [...cmds, { type: "Z" }];
  });
}

/**
 * Ink stroke(s): a closed outline around a smooth centre line. Full width `w` is reached at `peak`
 * (0..1 along the stroke); `from` and `to` are the widths at the ends as a share of w.
 */
function inkCmds(str, w, { from = 0.2, to = 0, peak = 0.45 } = {}) {
  return parse(str).flatMap((p) => {
    const t = tangents(p, false);
    const len = [0];
    for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
    const total = len.at(-1) || 1;
    const half = len.map((l) => {
      const u = l / total;
      const k = u < peak ? u / peak : (1 - u) / (1 - peak);
      const end = u < peak ? from : to;
      return (w / 2) * (end + (1 - end) * Math.sin((k * Math.PI) / 2));
    });
    const side = (s) =>
      p.map((q, i) => {
        const [a, b] = t[i];
        const [nx, ny] = unit(-(a[1] + b[1]), a[0] + b[0]);
        return { x: q.x + nx * half[i] * s, y: q.y + ny * half[i] * s, c: q.c };
      });
    const out = side(1);
    const back = side(-1).reverse();
    const tb = [...t].reverse().map(([a, b]) => [[-b[0], -b[1]], [-a[0], -a[1]]]);
    const cmds = [{ type: "M", x: out[0].x, y: out[0].y }];
    for (let i = 1; i < out.length; i++) cmds.push(cubic(out[i - 1], out[i], t[i - 1][1], t[i][0]));
    cmds.push({ type: "L", x: back[0].x, y: back[0].y });
    for (let i = 1; i < back.length; i++) cmds.push(cubic(back[i - 1], back[i], tb[i - 1][1], tb[i][0]));
    return [...cmds, { type: "Z" }];
  });
}

const snap = (cmds, k) => warp(cmds, (x, y) => [Math.round(x * k) / k, Math.round(y * k) / k]);

// Art is drawn at least four times larger than it is shown, so whole units are fine enough for
// shapes and half units for the edges of a thin stroke.

/** Path data for smooth shapes. */
export const shape = (...strs) => compactPath(snap(strs.flatMap(shapeCmds), 1));

/** Path data for ink strokes: ink("points", width, options) or ink([points, width, options], …). */
export const ink = (...args) => compactPath(snap((Array.isArray(args[0]) ? args : [args]).flatMap((a) => inkCmds(...a)), 2));
