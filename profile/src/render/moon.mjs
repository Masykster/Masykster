// The Moon as it comes up over Surabaya. So close to the equator, lunar north points to the left at
// moonrise and the seas stand on their side. Seas and craters are at their real places; the ragged
// shores come from a little noise.
import { shape, ink } from "./draw.mjs";
import { n2, rng } from "./shapes.mjs";
import { glow, halo } from "./scene.mjs";

// latitude, longitude, reach in degrees of arc
const SEAS = [
  [17, 59, 9], // Crisium
  [9, 31, 15], [3, 24, 9], // Tranquillitatis
  [28, 18, 12], // Serenitatis
  [-4, 50, 11], [-13, 53, 8], // Fecunditatis
  [-15, 35, 7], // Nectaris
  [13, 4, 6], [2, 0, 5], // Vaporum, Sinus Medii
  [35, -16, 19], // Imbrium
  [56, -20, 6], [57, -2, 6], [56, 16, 6], // Frigoris
  [40, -52, 12], [22, -56, 15], [6, -50, 13], [-8, -48, 9], // Procellarum
  [7, -31, 10], // Insularum
  [-10, -23, 9], [-21, -17, 11], // Cognitum, Nubium
  [-24, -39, 7], // Humorum
];
const TYCHO = [-43, -11]; // the young crater with the long rays
const BRIGHT = [[10, -20, 0.022], [8, -38, 0.014], [24, -47, 0.016]]; // Copernicus, Kepler, Aristarchus

const RAD = Math.PI / 180;
const onSphere = (lat, lon) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];
/** Where a place on the Moon appears on a disc of radius 1: north left, east up (v grows downwards). */
export const onDisc = (lat, lon) => {
  const [e, n] = onSphere(lat, lon);
  return [-n, -e];
};

/** Smooth noise, -1..1, on a lattice of random values. */
function noise(seed) {
  const rand = rng(seed);
  const table = Array.from({ length: 4096 }, () => rand() * 2 - 1);
  const ease = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;
  const value = (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [ease(x - i), ease(y - j)];
    const t = (a, b) => table[(a & 63) * 64 + (b & 63)];
    return mix(mix(t(i, j), t(i + 1, j), u), mix(t(i, j + 1), t(i + 1, j + 1), u), v);
  };
  return (x, y) => value(x, y) * 0.52 + value(x * 2.1 + 17, y * 2.1 + 5) * 0.3 + value(x * 4.3 + 3, y * 4.3 + 31) * 0.18;
}

/** Outlines of the region where f(u, v) > level on the disc (marching squares), as rings of points. */
function contour(f, level, n = 96) {
  const at = (i) => -1.12 + (i * 2.24) / n;
  const grid = Array.from({ length: n + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => (i && j && i < n && j < n ? f(at(i), at(j)) - level : -1)));
  const where = new Map(); // edge of a cell -> where the outline crosses it
  const next = new Map(); // crossing -> the one after it, the region always on the same side
  const WALK = { 1: "LB", 2: "BR", 3: "LR", 4: "RT", 5: "RTLB", 6: "BT", 7: "LT", 8: "TL", 9: "TB", 10: "TLBR", 11: "TR", 12: "RL", 13: "RB", 14: "BL" };
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
      const walk = WALK[(a > 0) * 8 + (b > 0) * 4 + (c > 0) * 2 + (d > 0)];
      if (!walk) continue;
      const edge = (side) => {
        const [key, x, y] =
          side === "T" ? [`h${i},${j}`, at(i + a / (a - b)), at(j)] :
          side === "B" ? [`h${i},${j + 1}`, at(i + d / (d - c)), at(j + 1)] :
          side === "L" ? [`v${i},${j}`, at(i), at(j + a / (a - d))] : [`v${i + 1},${j}`, at(i + 1), at(j + b / (b - c))];
        where.set(key, [x, y]);
        return key;
      };
      for (let k = 0; k < walk.length; k += 2) next.set(edge(walk[k]), edge(walk[k + 1]));
    }
  }
  const rings = [];
  while (next.size) {
    const ring = [];
    for (let key = next.keys().next().value; next.has(key); ) {
      ring.push(where.get(key));
      const to = next.get(key);
      next.delete(key);
      key = to;
    }
    rings.push(ring);
  }
  return rings;
}

/** Fewer points, same outline (Douglas-Peucker). */
function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let [far, k] = [0, 0];
  for (let i = 1; i < pts.length - 1; i++) {
    const [dx, dy] = [pts[i][0] - a[0], pts[i][1] - a[1]];
    const d = len < 1e-9 ? Math.hypot(dx, dy) : Math.abs((b[0] - a[0]) * dy - dx * (b[1] - a[1])) / len;
    if (d > far) [far, k] = [d, i];
  }
  return far > eps ? [...simplify(pts.slice(0, k + 1), eps).slice(0, -1), ...simplify(pts.slice(k), eps)] : [a, b];
}

export function moon(c, x, y, r) {
  const px = (u, v) => `${n2((x + u * r) * 4)},${n2((y + v * r) * 4)}`; // drawn at four units to the pixel
  const shore = noise("shore");
  const seas = SEAS.map(([lat, lon, size]) => [onSphere(lat, lon), size]);
  const depth = (u, v) => {
    const d = Math.min(1, Math.hypot(u, v));
    const p = [-v, -u, Math.sqrt(1 - d * d)];
    // how far inside the nearest seas, blended so that neighbours run into each other
    let sum = 0;
    for (const [q, size] of seas) {
      const arc = Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])) / RAD;
      sum += Math.exp(-3.2 * (arc / size - 1));
    }
    return Math.log(sum || 1e-9) / 3.2 + shore(u * 5 + 40, v * 5 + 40) * 0.62;
  };
  const region = (level, smallest) =>
    shape(...contour(depth, level)
      .filter((ring) => ring.length > smallest)
      .map((ring) => simplify([...ring, ring[0]], 0.0045).slice(0, -1))
      .filter((ring) => ring.length > 3)
      .map((ring) => ring.map(([u, v]) => px(u, v)).join(" ")));

  // Tycho's rays: thin splashes of every length, a few of them reaching half way round
  const rand = rng("rays");
  const [tu, tv] = onDisc(...TYCHO);
  const rays = Array.from({ length: 26 }, (_, i) => {
    const a = ((i + rand() * 0.8) / 26) * 2 * Math.PI;
    const to = 0.1 + rand() ** 2.2 * 0.85;
    const p = (d, bend) => px(tu + Math.cos(a + bend) * d, tv + Math.sin(a + bend) * d);
    return [`${p(0.034, 0)} ${p(to / 2, 0.025)} ${p(to, 0)}`, 3 + rand() * 6, { from: 1, to: 0, peak: 0.05 }];
  });
  const halos = [[...TYCHO, 0.03], ...BRIGHT].map(([lat, lon, k]) => {
    const [u, v] = onDisc(lat, lon);
    return glow(c, n2(x + u * r), n2(y + v * r), n2(k * r * 3.4), n2(k * r * 3.4), "#FFFFFF", 0.85);
  }).join("");

  let floor = "";
  let wall = "";
  const crater = (u, v, k) => {
    const d = Math.hypot(u, v);
    const turn = n2(Math.atan2(v, u) / RAD);
    const [cx, cy] = [x + u * r, y + v * r];
    const e = (o) => `<ellipse cx="${n2(cx + o)}" cy="${n2(cy + o)}" rx="${n2(k * r * Math.sqrt(1 - d * d * 0.85))}" ry="${n2(k * r)}" transform="rotate(${turn} ${n2(cx + o)} ${n2(cy + o)})"/>`;
    wall += e(k * r * 0.32); // the far wall catches the light
    floor += e(0);
  };
  for (const [lat, lon, k] of [[...TYCHO, 0.03], ...BRIGHT]) crater(...onDisc(lat, lon), k);
  for (const [lat, lon, k] of [[51.6, -9.4, 0.026], [-5.5, -66, 0.03], [-58, -14, 0.04], [-32, 1, 0.032], [-41, 14, 0.026], [-17, 26, 0.024], [-70, 6, 0.03], [-9, 61, 0.032]]) crater(...onDisc(lat, lon), k);
  const scatter = rng("craters");
  for (let i = 0; i < 64; i++) {
    const [a, d] = [scatter() * 2 * Math.PI, Math.sqrt(scatter()) * 0.95];
    const [u, v] = [Math.cos(a) * d, Math.sin(a) * d];
    if (depth(u, v) < 0 || scatter() < 0.25) crater(u, v, 0.006 + scatter() * 0.014); // the highlands have most of them
  }

  const clip = c.id("moon");
  c.def(`<clipPath id="${clip}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>`);
  const disc = (fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  return (
    glow(c, x, y, r * 2.5, r * 2.3, "#8FA9FF", 0.6) + glow(c, x, y, r * 1.5, r * 1.45, "#E6F0FF", 0.6) +
    disc(halo(c, [[0, "#FFFFFF"], [0.5, "#F5F8FF"], [0.82, "#D3DFF9"], [1, "#A9BCEB"]], [x - r * 0.24, y - r * 0.28, r * 1.4])) +
    `<g clip-path="url(#${clip})"><g transform="scale(.25)"><path d="${region(-0.16, 14)}" fill="#C6D3F1"/><path d="${region(0.06, 12)}" fill="#A9BBE6"/><path d="${region(0.42, 12)}" fill="#94A8DB"/>` +
    `<path d="${ink(...rays)}" fill="#fff" opacity=".5"/></g>${halos}` +
    `<g opacity=".8"><g fill="#fff">${wall}</g><g fill="#93A9DC">${floor}</g></g>` +
    disc(halo(c, [[0, "#2A2270", 0], [0.74, "#2A2270", 0], [1, "#2A2270", 0.5]], [x - r * 0.2, y - r * 0.24, r * 1.26])) + `</g>`
  );
}
