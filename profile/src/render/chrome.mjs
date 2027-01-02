// Polished hardware: rods, joints and a spine implant. Metal is a gradient laid across the form, with
// a hard horizon between the bright sky side and the dark ground side, the way chrome is painted.
import { shape } from "./draw.mjs";
import { n2 } from "./shapes.mjs";
import { glow, ramp, tube } from "./scene.mjs";

const METAL = [[0, "#F7FCFF"], [0.16, "#B7CDEA"], [0.4, "#5E77AB"], [0.5, "#141B3C"], [0.62, "#2C3A6C"], [0.86, "#7F9BCB"], [1, "#DDEBFB"]];
const GUN = [[0, "#8FA6CE"], [0.2, "#4A5C8E"], [0.5, "#10162F"], [0.8, "#27325C"], [1, "#6A80B0"]];
const LINE = "#070B1E";

/** Tapered limb from a to b, wa and wb wide, shaded across its width. */
export function rod(c, [ax, ay], [bx, by], wa, wb, { dark = false, trim = null } = {}) {
  const len = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / len, (by - ay) / len];
  const [nx, ny] = [uy, -ux]; // towards the light
  const s = ny > 0 ? -1 : 1;
  const p = (t, k) => `${n2(ax + ux * len * t + nx * k * s)} ${n2(ay + uy * len * t + ny * k * s)}`;
  const w = Math.max(wa, wb) / 2;
  const fill = ramp(c, dark ? GUN : METAL, [ax + nx * w * s, ay + ny * w * s, ax - nx * w * s, ay - ny * w * s]);
  return (
    `<path d="M${p(0, wa / 2)}L${p(0.12, wa * 0.56)}L${p(0.9, wb * 0.56)}L${p(1, wb / 2)}L${p(1, -wb / 2)}L${p(0.9, -wb * 0.56)}L${p(0.12, -wa * 0.56)}L${p(0, -wa / 2)}Z" fill="${fill}" stroke="${LINE}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M${p(0.22, wa * 0.56)}L${p(0.22, -wa * 0.56)}M${p(0.78, wb * 0.58)}L${p(0.78, -wb * 0.58)}" stroke="${LINE}" stroke-width="1.2"/>` +
    (trim ? `<path d="M${p(0.3, 0)}L${p(0.7, 0)}" stroke="${trim}" stroke-width="2.2" stroke-linecap="round"/>` : "")
  );
}

/** Ball joint with a ring of bolts. */
export function joint(c, x, y, r, lamp = null) {
  const bolts = [0, 1, 2, 3, 4, 5].map((i) => `M${n2(x + r * 0.66 * Math.cos(i * 1.047 + 0.4))} ${n2(y + r * 0.66 * Math.sin(i * 1.047 + 0.4))}h0`).join("");
  return (
    `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${ramp(c, METAL)}" stroke="${LINE}" stroke-width="1.6"/>` +
    `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r * 0.82)}" fill="${ramp(c, GUN)}"/>` +
    `<path d="${bolts}" stroke="#C9DCF6" stroke-width="${n2(r * 0.16)}" stroke-linecap="round"/>` +
    `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r * 0.4)}" fill="${ramp(c, METAL)}" stroke="${LINE}" stroke-width="1"/>` +
    (lamp ? glow(c, x, y, r * 1.5, r * 1.5, lamp, 0.6) + `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r * 0.2)}" fill="${lamp}"/>` : "")
  );
}

/** Armoured cable: dark sheath, lit along the top. */
export const hose = (d, w, { sheath = "#0B1026", sheen = "#6B82B6" } = {}) =>
  `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${LINE}" stroke-width="${w + 2}"/><path d="${d}" stroke="${sheath}" stroke-width="${w}"/><path d="${d}" stroke="${sheen}" stroke-width="${n2(w * 0.26)}" transform="translate(0 ${n2(-w * 0.2)})"/></g>`;

/**
 * Spine implant along a bar at (x, y, w, h). The bar itself is drawn by the caller first: it is the
 * lit core, seen through a window in every vertebra. `n` vertebrae share the width evenly.
 */
export function spine(c, x, y, w, h, n) {
  const U = 148; // one vertebra is drawn 148 units wide; its window spans 46..90 of a 136-unit body
  const k = w / n / U;
  const kv = h / 50;
  const id = c.id("vert");
  c.def(
    `<g id="${id}">` +
      // disc to the next vertebra
      `<path d="${shape("140,22! 156,22! 156,114! 140,114!")}" fill="#0A0E22"/><path d="M148 30V106" stroke="#33426F" stroke-width="3" stroke-dasharray="5 5"/>` +
      // spinous process, swept back
      `<path d="${shape("22,10! 36,-34 66,-76 116,-106! 176,-122! 146,-84 130,-44 130,10!")}" fill="${ramp(c, [[0, "#FFFFFF"], [0.3, "#9DB6DC"], [0.62, "#2B376A"], [1, "#0E1430"]])}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>` +
      `<path d="${shape("116,-106! 176,-122! 146,-84 130,-44 130,10! 94,10! 98,-40 108,-78!")}" fill="#131A3C" fill-opacity=".72"/>` +
      `<path d="${shape("31,6! 45,-34 74,-74 120,-102! 84,-66 62,-30 52,6!")}" fill="#F4FBFF"/>` +
      // claws
      `<path d="${shape("24,134! 40,166 30,204! 66,178 76,134!", "84,134! 92,164 116,190! 114,158 122,134!")}" fill="${ramp(c, [[0, "#1A2248"], [0.5, "#7C97C8"], [1, "#1A2248"]])}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>` +
      // body, with the window cut out
      `<path fill-rule="evenodd" d="M6 16L22 0H128L144 16V120L128 136H22L6 120ZM26 43L18 51V85L26 93H124L132 85V51L124 43Z" fill="${ramp(c, METAL, [0, 0, 0, 136])}" stroke="${LINE}" stroke-width="4"/>` +
      `<path d="M26 43L18 51V85L26 93H124L132 85V51L124 43Z" fill="none" stroke="${LINE}" stroke-width="5"/><path d="M20 87L27 94H123L130 87" fill="none" stroke="#E9F5FF" stroke-width="3"/>` +
      `<path d="M28 20h0M122 20h0M28 116h0M122 116h0" stroke="${LINE}" stroke-width="13" stroke-linecap="round"/><path d="M28 19h0M122 19h0M28 115h0M122 115h0" stroke="#F1F8FF" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M60 12h30M60 125h30" stroke="${LINE}" stroke-width="6"/>` +
      // glass over the window
      `<path d="M26 47H124L128 51V60H22V51Z" fill="#fff" fill-opacity=".4"/></g>`,
  );
  let out = "";
  for (let i = 0; i < n; i++) out += `<use href="#${id}" transform="translate(${n2(x + (i * w) / n)} ${n2(y - 43 * kv)}) scale(${n2(k * 1000) / 1000} ${n2(kv * 1000) / 1000})"/>`;
  return out;
}

/** Surgical rig reaching in from the top right: a welder at work at `tip` and a lamp over it. */
export function rig(c, [tx, ty], right) {
  const a = [right - 150, -14];
  const b = [right - 176, 66];
  const d = [tx + 92, 88];
  const e = [tx + 26, ty - 58];
  const lamp = [right - 74, 98];
  return [
    // light cone first
    `<path d="M${lamp[0] - 30} ${lamp[1] + 14}L${tx - 150} ${ty + 70}H${right + 20}L${lamp[0] + 22} ${lamp[1] + 22}Z" fill="${ramp(c, [[0, "#CFFFF6", 0.34], [1, "#CFFFF6", 0]], [0, lamp[1], 0, ty + 70])}"/>`,
    hose(`M${right - 210} -10C${right - 250} 60 ${d[0] + 60} 20 ${d[0] - 10} ${d[1] - 26}S${e[0] + 30} ${e[1] - 50} ${e[0] + 12} ${e[1] - 8}`, 6),
    hose(`M${right - 40} -10C${right - 20} 40 ${right - 100} 30 ${lamp[0] + 20} ${lamp[1] - 16}`, 5),
    rod(c, a, b, 34, 28),
    rod(c, b, d, 27, 20, { trim: "#3FF3EA" }),
    rod(c, d, e, 19, 12),
    rod(c, e, [tx + 5, ty - 16], 9, 5, { dark: true }),
    `<path d="M${n2(tx + 7)} ${n2(ty - 18)}L${tx} ${ty}L${n2(tx + 2)} ${n2(ty - 20)}Z" fill="#E9F6FF"/>`,
    joint(c, ...b, 21), joint(c, ...d, 16, "#FF3B57"), joint(c, ...e, 10),
    rod(c, [right - 20, -14], [right - 34, 52], 24, 19), rod(c, [right - 34, 52], lamp, 17, 14),
    joint(c, right - 34, 52, 14),
    `<path d="M${lamp[0] - 34} ${lamp[1] + 16}L${lamp[0] - 14} ${lamp[1] - 16}H${lamp[0] + 14}L${lamp[0] + 26} ${lamp[1] + 24}Z" fill="${ramp(c, METAL)}" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>`,
    `<path d="M${lamp[0] - 32} ${lamp[1] + 16}L${lamp[0] + 24} ${lamp[1] + 24}" stroke="#F4FFFC" stroke-width="5" stroke-linecap="round"/>`,
    glow(c, lamp[0] - 4, lamp[1] + 22, 74, 40, "#CFFFF6", 0.75),
  ].join("");
}

/** Welding arc: a hot core, a flare and sparks falling away. */
export function sparks(c, x, y, rand) {
  let d = "";
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI * (0.05 + rand() * 0.9);
    const r0 = 6 + rand() * 16;
    const r1 = r0 + 5 + rand() * 20;
    const drop = (r1 / 30) ** 2 * 5;
    d += `M${n2(x + r0 * Math.cos(a))} ${n2(y + r0 * Math.sin(a))}L${n2(x + r1 * Math.cos(a))} ${n2(y + r1 * Math.sin(a) + drop)}`;
  }
  return (
    glow(c, x, y - 8, 76, 48, "#FFB347", 0.62) + glow(c, x, y, 24, 20, "#FFFFFF", 1) +
    `<path d="${d}" stroke="#FFD76A" stroke-width="1.5" stroke-linecap="round"/>` +
    `<path d="M${n2(x)} ${y - 26}L${n2(x + 2)} ${y - 2}L${n2(x + 28)} ${y}L${n2(x + 2)} ${y + 2}L${n2(x)} ${y + 15}L${n2(x - 2)} ${y + 2}L${n2(x - 28)} ${y}L${n2(x - 2)} ${y - 2}Z" fill="#FFFBEA"/>`
  );
}


/**
 * Robotic hand, palm up, projecting a pair of code brackets. Drawn in a 330 x 190 px box with the
 * forearm leaving on the right. `beam` is the colour of the projection.
 */
export function hand(c, beam, { glowing = true, trim = beam } = {}) {
  const finger = (pts, w) =>
    pts.slice(1).map((p, i) => rod(c, pts[i], p, w - i * 2, w - 2 - i * 2)).join("") + pts.slice(0, -1).map(([x, y], i) => joint(c, x, y, w * 0.56 - i)).join("");
  const at = [86, 42]; // middle of the projection
  const mark = `M${at[0] - 19} ${at[1] - 20}l-21 20 21 20M${at[0] + 19} ${at[1] - 20}l21 20-21 20M${at[0] + 7} ${at[1] - 25}l-14 50`;
  return [
    hose("M340 118C290 96 250 112 206 108S176 110 168 116", 6),
    finger([[126, 126], [110, 106], [103, 88], [108, 72]], 12),
    finger([[116, 130], [90, 114], [77, 94], [79, 75]], 13),
    finger([[108, 136], [75, 124], [56, 103], [54, 82]], 14),
    // forearm: two rods, a shroud and a light channel
    rod(c, [340, 168], [178, 146], 46, 34),
    `<path d="M338 142L236 131L222 146L236 164L338 181Z" fill="${ramp(c, GUN, [0, 131, 0, 181])}" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>`,
    `<path d="M330 161L250 149" stroke="${trim}" stroke-width="4" stroke-linecap="round"/><path d="M330 160L250 148" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/>`,
    `<path d="M214 130L204 165M200 129L192 163" stroke="${LINE}" stroke-width="2"/>`,
    // palm
    `<path d="M186 126L150 120L112 126L96 140L104 158L140 166L182 166Z" fill="${ramp(c, METAL, [0, 118, 0, 168])}" stroke="${LINE}" stroke-width="1.8" stroke-linejoin="round"/>`,
    `<path d="M150 121L146 165M120 127L122 162" stroke="${LINE}" stroke-width="1.4"/>`,
    `<path d="M112 127L150 121L176 125L150 130L116 134Z" fill="${beam}" opacity=".75"/>`,
    joint(c, 184, 146, 18, trim),
    finger([[104, 146], [66, 140], [40, 120], [33, 97]], 15),
    finger([[152, 130], [146, 104], [132, 88]], 14),
    // projection
    `<path d="M120 128L${at[0] - 50} ${at[1] + 26}H${at[0] + 50}L158 128Z" fill="${ramp(c, [[0, beam, 0], [1, beam, 0.34]], [0, at[1] + 10, 0, 128])}"/>`,
    glowing ? glow(c, ...at, 92, 64, beam, 0.5) + tube(mark, beam, 3.4) : `<path d="${mark}" fill="none" stroke="${beam}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`,
    `<path d="M${at[0] - 52} ${at[1] - 36}h12M${at[0] + 40} ${at[1] - 36}h12M${at[0] - 52} ${at[1] + 36}h12M${at[0] + 40} ${at[1] + 36}h12M${at[0] - 52} ${at[1] - 36}v10M${at[0] + 52} ${at[1] - 36}v10M${at[0] - 52} ${at[1] + 36}v-10M${at[0] + 52} ${at[1] + 36}v-10" stroke="${beam}" stroke-width="1.4" opacity=".8"/>`,
  ].join("");
}
