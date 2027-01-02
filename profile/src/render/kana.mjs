// The Japanese name as a logo. The katakana are drawn for it, not set in a font: heavy strokes on a
// 200-unit square whose ends are cut like blades. Any character without a drawing falls back to the
// Japanese typeface, so another name still works.
import { PAL, TRAIL } from "./theme.mjs";
import { compactPath, outline, measure, text } from "./text.mjs";
import { n2 } from "./shapes.mjs";
import { at } from "./motion.mjs";
import { halftone } from "./scene.mjs";

// advance width, then the strokes as polygons
const DRAWN = {
  ア: [214, "-34,12 190,12 206,28 206,62 142,126 104,92 134,62 0,62", "76,78 128,78 124,130 92,178 0,224 20,160 58,140 72,114"],
  ブ: [232, "-34,22 146,22 164,38 162,74 122,144 62,196 -14,222 14,160 62,140 92,110 108,72 0,72", "152,-16 178,-28 202,10 176,22", "188,-32 214,-44 238,-6 212,6"],
  ド: [204, "40,0 94,0 94,206 64,206 40,182", "94,60 190,110 160,156 94,122", "118,6 144,-6 168,32 142,44", "154,-10 180,-22 204,16 178,28"],
  ゥ: [220, "82,-4 136,-4 136,30 198,30 212,46 208,88 162,156 30,222 58,164 112,126 142,86 64,86 64,128 8,112 8,30 82,30"],
  ラ: [214, "14,2 196,2 176,50 -6,50", "-20,70 190,70 206,86 200,122 152,172 20,222 42,164 94,146 134,118 4,118"],
  マ: [214, "-40,14 190,14 208,32 208,66 116,164 74,126 132,66 0,66", "26,100 72,68 190,192 136,222"],
  シ: [216, "22,6 92,34 74,80 4,52", "8,80 78,108 60,154 -10,126", "-10,164 12,216 104,200 174,140 232,22 170,46 128,106 80,148"],
  ュ: [220, "24,20 170,20 184,34 172,150 108,150 116,80 24,80", "-12,142 228,142 200,204 -12,204"],
  ク: [214, "60,-10 116,4 56,112 8,84", "84,26 192,26 208,42 204,78 158,146 92,192 -6,226 18,168 74,146 118,112 142,76 66,76"],
  ル: [250, "28,10 84,10 84,108 62,168 -22,222 8,152 28,102", "106,-2 164,-2 164,118 306,10 226,138 138,210 106,210"],
};
const SMALL = "ァィゥェォッャュョヮ";
const SMALL_SCALE = 0.76;

/** Path commands and width of a word, top left at (x, y), letters `size` high, `gap` between them as a share of it. */
function lettering(str, x, y, size, gap = 0.02) {
  const cmds = [];
  let px = x;
  for (const ch of str) {
    const drawn = DRAWN[ch];
    if (!drawn) {
      cmds.push(...outline("jp", ch, px, y + size * 0.94, size * 1.08));
      px += measure("jp", ch, size * 1.08);
      continue;
    }
    const [advance, ...strokes] = drawn;
    const small = SMALL.includes(ch);
    const k = (size / 200) * (small ? SMALL_SCALE : 1);
    const drop = small ? size * 1.02 * (1 - SMALL_SCALE) : 0;
    for (const stroke of strokes) {
      stroke.split(" ").forEach((p, i) => {
        const [a, b] = p.split(",").map(Number);
        cmds.push({ type: i ? "L" : "M", x: px + a * k, y: y + drop + b * k });
      });
      cmds.push({ type: "Z" });
    }
    px += advance * k + size * gap;
  }
  return { cmds, width: px - x };
}

/** Break a word into two lines of similar length, keeping small kana with the sound they belong to. */
export function breakWord(str) {
  const sounds = [];
  for (const ch of str) {
    if (sounds.length && (SMALL.includes(ch) || ch === "ー")) sounds[sounds.length - 1] += ch;
    else sounds.push(ch);
  }
  if (sounds.length < 4) return [str];
  const half = Math.ceil(sounds.length / 2);
  return [sounds.slice(0, half).join(""), sounds.slice(half).join("")];
}

/**
 * The logo, in a box `w` wide with its top left at (0, 0): the family name large over two lines, struck
 * through by one blade, its afterimages running off behind it; the given name on a strip above; and
 * a seal reading 開発, development. Returns { markup, h }.
 */
export function nameLogo(c, name, w) {
  const parts = name.split(/[・\s]+/).filter(Boolean);
  const big = parts.at(-1);
  const given = parts.slice(0, -1).join("・");
  const lines = breakWord(big);
  const unit = Math.max(...lines.map((l) => lettering(l, 0, 0, 100).width));
  const size = Math.min(150, (w / unit) * 100);
  const lead = size * 1.1;
  const top = given ? 62 : 10;
  const indent = lines.length > 1 ? size * 0.74 : 0;
  const cmds = lines.flatMap((l, i) => lettering(l, i * indent, top + i * lead, size).cmds);
  const h = top + lines.length * lead;
  const id = c.id("logo");
  c.def(`<path id="${id}" d="${compactPath(cmds)}"/>`);
  const use = (dx, dy, fill, extra = "") => `<use href="#${id}"${dx || dy ? ` x="${n2(dx)}" y="${n2(dy)}"` : ""} fill="${fill}"${extra}/>`;
  const edge = ` stroke="${PAL.ink}" stroke-linejoin="round" stroke-width`;

  // afterimages, back to front
  const trail = TRAIL.slice(0, 6).map((color, i) => at("echo", use((i + 1) * 6.5, (i + 1) * -3, color, `${edge}="3"`), 0.25 + i * 0.07)).reverse().join("");

  // one cut from the lower left to the upper right; the halves have slid apart along it
  const cut = (x) => top + h * 0.47 - (x / w) * h * 0.2;
  const [L, R] = [-60, w + 90];
  const half = (sign, far) => {
    const clip = c.id("half");
    c.def(`<clipPath id="${clip}"><path d="M${L} ${n2(cut(L) + sign * 1.6)}L${R} ${n2(cut(R) + sign * 1.6)}V${n2(far)}H${L}Z"/></clipPath>`);
    return clip;
  };
  const inside = c.id("logo");
  c.def(`<clipPath id="${inside}"><use href="#${id}"/></clipPath>`);
  const face =
    use(-3.5, 1, PAL.cyan) + use(0, 0, PAL.paper) +
    `<g clip-path="url(#${inside})">${halftone(-50, top + h, w + 150, 13, "#FFB3CB", { gap: 10, r: 4.6 })}</g>`;
  const piece = (clip, dx) => `<g clip-path="url(#${clip})"><g transform="translate(${dx} 0)">${use(0, 0, PAL.ink, `${edge}="13"`)}${face}</g></g>`;
  const band = c.id("band");
  c.def(`<clipPath id="${band}"><rect x="${L}" y="${n2(top + size * 0.34)}" width="${n2(R - L)}" height="${n2(size * 0.16)}"/></clipPath>`);

  const strip = () => {
    const word = lettering(given, 20, 11, 27, 0.1);
    const sw = word.width + 46;
    return at("rise", `<path d="M-6 0H${n2(sw + 14)}L${n2(sw)} 50H-20Z" fill="${PAL.ink}"/><path d="M-6 0H${n2(sw + 14)}" stroke="${PAL.cyan}" stroke-width="2.5"/><path d="${compactPath(word.cmds)}" fill="${PAL.paper}"/>`, 0.75);
  };
  const seal = (x, y) =>
    at("pop", `<path d="M${n2(x)} ${n2(y)}h40v72h-40Z" fill="${PAL.red}" stroke="${PAL.ink}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/><path d="M${n2(x + 4)} ${n2(y + 4)}h32v64h-32Z" fill="none" stroke="#fff" stroke-width="1.6"/>${text("jp", "開", x + 20, y + 32, 25, { fill: PAL.paper, anchor: "middle" })}${text("jp", "発", x + 20, y + 60, 25, { fill: PAL.paper, anchor: "middle" })}`, 0.95);

  return {
    h,
    markup:
      trail +
      at("dash", piece(half(-1, top - 60), -5) + piece(half(1, h + 80), 5), 0.62).replace('class="dash" style="', 'class="dash" style="--from:40px;') +
      // the blade itself, still glowing in the gap
      `<path d="M${L + 30} ${n2(cut(L + 30))}L${n2(w * 0.5)} ${n2(cut(w * 0.5) - 2.2)}L${R} ${n2(cut(R))}L${n2(w * 0.5)} ${n2(cut(w * 0.5) + 2.2)}Z" fill="${PAL.yellow}"/>` +
      `<g clip-path="url(#${band})"><g class="glitch" style="animation-delay:4.2s">${use(0, 0, PAL.magenta)}</g></g>` +
      (given ? strip() : "") + (indent ? seal(-8, top + lead + size * 0.28) : ""),
  };
}
