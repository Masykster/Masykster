// Tech-stack icons come from skillicons.dev (MIT) at build time. Each is sanitised and cached in
// assets/icons/skillicons/ (committed), so CI and offline builds never need the network once
// the cache is warm. Nothing is loaded from a third party when the README renders.
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "assets", "icons", "skillicons");
const THEMES = ["light", "dark"];

const exists = (p) => access(p).then(() => true, () => false);

/** Reduce a downloaded icon to inert vector markup. Throws on anything that is not plain shapes. */
export function sanitize(svg, id) {
  const inner = svg.match(/<svg\b[^>]*viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>/);
  if (!inner) throw new Error(`skillicons "${id}": unexpected markup`);
  const [, viewBox, body] = inner;
  if (/<(script|foreignObject|image|style|use|a|iframe|animate|set)\b/i.test(body)) throw new Error(`skillicons "${id}": contains a disallowed element`);
  if (/\son[a-z]+\s*=/i.test(body)) throw new Error(`skillicons "${id}": contains an event handler`);
  if (/(?:xlink:)?href\s*=|url\(\s*["']?(?!#)/i.test(body)) throw new Error(`skillicons "${id}": contains an external reference`);
  return `<svg viewBox="${viewBox}">${body.trim()}</svg>`;
}

const get = async (url) => {
  const res = await fetch(url, { headers: { "user-agent": "profile-cards" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
};

async function fromSkillicons(id, theme) {
  const raw = await get(`https://skillicons.dev/icons?i=${encodeURIComponent(id)}&theme=${theme}`);
  // Unknown ids come back as HTTP 200 with the literal text "undefined" in place of the icon.
  if (/\bundefined\b/.test(raw)) throw new Error(`skillicons.dev has no icon "${id}"`);
  const m = raw.match(/<g transform="translate\(0, ?0\)">\s*(<svg[\s\S]*<\/svg>)\s*<\/g>/);
  if (!m) throw new Error(`skillicons "${id}": could not find the icon in the response`);
  return sanitize(m[1], id);
}

// A few skillicons (firebase, for one) embed base64 PNGs instead of vectors. Those fail the
// sanitiser on purpose, and we fall back to the Devicon (MIT) vector, set on the same rounded
// badge skillicons uses, so the row stays uniform.
const BADGE = { light: "#F4F2ED", dark: "#242938" };
// Colourless glyphs would default to black, invisible on the dark badge, so they get an ink colour.
const INK = { light: "#1A1612", dark: "#EDE8E1" };
async function fromDevicon(id, theme) {
  for (const variant of ["original", "plain"]) {
    let raw;
    try {
      raw = await get(`https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${id}/${id}-${variant}.svg`);
    } catch {
      continue;
    }
    const clean = sanitize(raw, id);
    const [, vb, body] = clean.match(/<svg viewBox="([^"]+)">([\s\S]*)<\/svg>$/);
    const [, , w, h] = vb.split(/[\s,]+/).map(Number);
    if (!(w > 0 && h > 0)) throw new Error(`devicon "${id}": unreadable viewBox "${vb}"`);
    const k = 168 / Math.max(w, h); // glyph box 168 of 256, centred
    const tx = (256 - w * k) / 2;
    const ty = (256 - h * k) / 2;
    return `<svg viewBox="0 0 256 256"><rect width="256" height="256" rx="60" fill="${BADGE[theme]}"/><g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${k.toFixed(4)})" fill="${INK[theme]}">${body}</g></svg>`;
  }
  throw new Error(`no vector fallback for "${id}" on Devicon`);
}

async function download(id, theme) {
  try {
    return await fromSkillicons(id, theme);
  } catch (err) {
    if (!/disallowed element|has no icon/.test(err.message)) throw err;
    console.warn(`${err.message}; using the Devicon vector instead`);
    return fromDevicon(id, theme);
  }
}

/** Make every id in an icon unique to one embed, so two icons never share a gradient or clip path. */
export function namespaceIds(svg, prefix) {
  const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  let out = svg;
  for (const id of ids) {
    const re = new RegExp(`(["(#])${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(["')])`, "g");
    out = out.replace(re, `$1${prefix}${id}$2`);
  }
  return out;
}

/** -> { group: [{ id, light: svgString, dark: svgString }] } */
export async function loadStackIcons(profile, { offline = false } = {}) {
  await mkdir(DIR, { recursive: true });
  const groups = {};
  for (const [group, ids] of Object.entries(profile.stack)) {
    groups[group] = [];
    for (const id of ids) {
      const icon = { id };
      for (const theme of THEMES) {
        const file = path.join(DIR, `${id}-${theme}.svg`);
        if (!(await exists(file))) {
          if (offline) throw new Error(`--offline: icon cache missing ${id}-${theme}.svg`);
          await writeFile(file, (await download(id, theme)) + "\n");
        }
        icon[theme] = (await readFile(file, "utf8")).trim();
      }
      groups[group].push(icon);
    }
  }
  return groups;
}
