// Loud card, identical in light and dark: the name as a title card on the left and as a Japanese logo
// on the right, over a flat night city with a low sun and rain that has stopped in the air.
import { LOUD, PAL } from "../render/theme.mjs";
import { text, fitSize, measure, balance } from "../render/text.mjs";
import { inner } from "../render/svg.mjs";
import { canvas } from "../render/canvas.mjs";
import { motion, at } from "../render/motion.mjs";
import { n2 } from "../render/shapes.mjs";
import { slashed } from "../render/ink.mjs";
import { flyer, halftone, sign, skyline, stillRain, streak } from "../render/scene.mjs";
import { nameLogo } from "../render/kana.mjs";
import { caption, tag, metaLine } from "./kit.mjs";

const C = LOUD.hero;
const W = 900;
const H = 500;
const P = 40;
const TEXT_W = 380; // the left column; the logo has the right side

export function tiles({ profile }) {
  return [
    {
      key: "hero",
      slot: "full",
      group: "hero",
      href: profile.website,
      alt: `${profile.name}, ${profile.headline}`,
      draw: () => draw(profile),
    },
  ];
}

const ROOF = 436; // the contact line sits on the face of this roof

/**
 * The stage, flat as a paper theatre: rings of sky around a low sun, three layers of city and the
 * edge of a roof. No perspective and no shading, every plane is one colour.
 */
function stage(c, cw, ch) {
  const sun = [662, 212];
  const ring = (r, f) => `<circle cx="${sun[0]}" cy="${sun[1]}" r="${r}" fill="${f}"/>`;
  const clip = c.id("sun");
  c.def(`<clipPath id="${clip}"><circle cx="${sun[0]}" cy="${sun[1]}" r="182"/></clipPath>`);
  return [
    `<rect width="${cw}" height="${ch}" fill="${C.bg}"/>`,
    ring(540, "#07293A"), ring(416, "#0A3648"), ring(312, "#0F4859"), ring(238, "#166170"),
    ring(182, "#FF6A8E"),
    `<g clip-path="url(#${clip})"><path d="M470 268H860V410H470Z" fill="#FF4F7E"/>${halftone(474, 268, 380, 9, "#FF4F7E", { gap: 11, r: 5 })}</g>`,
    streak(430, 60, 210, 8, "#1F7C86"), streak(716, 44, 220, 8, "#1F7C86"), streak(414, 376, 190, 8, "#1F7C86"), streak(752, 352, 200, 8, "#FF9DB2"),
    skyline(c, "flat-3d", 400, cw + 20, 470, { n: 15, min: 60, max: 150, color: "#1B6F7A" }),
    skyline(c, "flat-2", 420, cw + 20, 470, { n: 12, min: 50, max: 116, color: "#0E4757", windows: "#5FD6CB", lit: 0.16 }),
    skyline(c, "flat-left", -20, 430, 470, { n: 13, min: 34, max: 104, color: "#0A3040", windows: "#1A5866", lit: 0.2 }),
    sign(c, 838, 348, 20, 50, "珈琲", "#FF8A1E", { spill: 0.5 }),
    skyline(c, "flat-1", -20, cw + 20, 476, { n: 20, min: 40, max: 78, color: "#072533", windows: "#FFD58A", lit: 0.15 }),
    sign(c, 470, 400, 46, 17, "夜市", "#FF2E6E", { spill: 0.5 }),
    flyer(c, 836, 86, 0.62, { body: "#04202B" }),
    `<path d="M0 ${ROOF}H${cw}V${ch}H0Z" fill="#04151E"/><path d="M0 ${ROOF}H${cw}" stroke="#3FB9B2" stroke-width="2"/>`,
    `<path d="M398 ${ROOF}v-22h34v22ZM356 ${ROOF}v-12h9v-14h5v26ZM376 ${ROOF}v-32h3v32ZM370 ${ROOF - 25}h15v2h-15ZM846 ${ROOF}v-18h28v18ZM700 ${ROOF}v-26h3v26ZM694 ${ROOF - 19}h15v2h-15Z" fill="#04151E"/>`,
  ].join("");
}

function draw(p) {
  const { cw, ch } = inner(W, H);
  const c = canvas("hero");
  const m = motion();
  let b = "";

  const handle = `github.com/${p.handle.toLowerCase()}`;
  b += m.rise(caption(handle, P, P + 6, C.accent, { size: 16 }));
  if (p.status) {
    const s = tag(p.status, { led: PAL.mint, h: 30, size: 15.5 });
    b += m.pop(s.markup, { x: P + measure("textBold", handle, 16) + 16, y: P - 14, extra: 0.25 });
  }

  const [first, ...rest] = p.name.toUpperCase().split(" ");
  const last = rest.join(" ");
  const s1 = fitSize("display", first, 118, TEXT_W - 12);
  let y = P + 32 + s1 * 0.7;
  b += m.rise(slashed(c, first, P - 2, y, s1, { fill: PAL.yellow, at: 0.42, delay: 3 }));
  if (last) {
    const s2 = fitSize("display", last, 118, TEXT_W - 12);
    y += s2 * 0.7 + 11;
    b += m.rise(slashed(c, last, P - 8, y, s2, { fill: PAL.yellow, at: 0.6, tilt: -0.16, delay: 3.2 }));
  }
  y += 50;
  b += m.rise(text("textBold", p.headline.toUpperCase(), P, y, fitSize("textBold", p.headline.toUpperCase(), 29, TEXT_W), { fill: C.fg }));
  for (const ln of balance("textBold", p.tagline, 16.5, TEXT_W)) {
    y += 22;
    b += m.rise(text("textBold", ln, P, y, 16.5, { fill: C.sub }));
  }

  y += 16;
  let px = P;
  for (const f of p.focus) {
    const chip = tag(f, { bg: "#07202B", color: PAL.yellow, stroke: "#2A7C82", h: 30 });
    if (px + chip.w > P + TEXT_W) break;
    b += m.rise(chip.markup, { x: px, y });
    px += chip.w + 7;
  }

  const site = p.website.replace(/^https?:\/\//, "").replace(/\/$/, "");
  b += m.fade(metaLine([p.location, site, p.email], P, ch - 20, C.fg, PAL.magenta));

  // the name again, in Japanese, as the logo on the right
  const logo = p.nameJa ? nameLogo(c, p.nameJa, 350) : null;
  const decor =
    stage(c, cw, ch) + stillRain("hero", cw, ROOF - 10, 130, "#E4FFF8", (x) => x > 430) +
    (logo ? `<g transform="translate(${n2(640 - 350 / 2)} ${n2(220 - logo.h / 2)}) rotate(-5 175 ${n2(logo.h / 2)}) translate(${n2(logo.h * 0.07)} 0) skewX(-8)">${logo.markup}</g>` : "");

  return {
    h: H,
    body: b,
    decor,
    bg: C.bg,
    stroke: PAL.ink,
    cut: { tr: 34, bl: 34 },
    title: `${p.name}, ${p.headline}. ${p.tagline}`,
    defs: c.defs(), // last: everything above may still add to it
  };
}
