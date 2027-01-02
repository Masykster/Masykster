// Every design token lives here. The look is Y2K futurism (about 1997 to 2004): translucent
// coloured plastic, gel buttons, chrome lettering and backlit LCD panels. See materials.mjs.
//
// Two kinds of cards:
//   loud    full-bleed signature colour, identical in light and dark (hero, stats, activity,
//           languages, footer, CTA buttons). Each data card is moulded in one iMac G3 flavour.
//   neutral follows the GitHub theme (stack, section header, social links): Snow and Graphite.

export const PAL = {
  ink: "#0A1038",
  ice: "#F2F8FF",
  tangerine: "#FF8A1E",
  aqua: "#5CE1FF",
  lime: "#B9F21A",
  berry: "#FF6FA3",
  lcd: "#06142E",
};

// Card plastic is a gradient from hi (where the light falls) through bg to lo.
// fg = main text, sub = secondary text, accent = labels and highlights. fg, sub and accent are
// all checked for at least 4.5:1 contrast against hi, bg and lo by the test suite.
export const LOUD = {
  hero: { hi: "#1549D6", bg: "#0B2A9C", lo: "#050F47", fg: "#FFFFFF", sub: "#D3E4FF", accent: "#8DEBFF" },
  stats: { hi: "#007391", bg: "#005F7B", lo: "#003F58", fg: "#FFFFFF", sub: "#D2F4FC", accent: "#D9FF6B" },
  activity: { hi: "#FFB24A", bg: "#FF9226", lo: "#F97C08", fg: PAL.ink, sub: "#2B1A4A", accent: PAL.ink },
  languages: { hi: "#6A3BDB", bg: "#5229B8", lo: "#2F1480", fg: "#FFFFFF", sub: "#E8DDFF", accent: "#FFD36B" },
  footer: { hi: "#1549D6", bg: "#0B2A9C", lo: "#050F47", fg: "#FFFFFF", sub: "#D3E4FF", accent: "#8DEBFF" },
};

// Gel tones, top to bottom: deep, base, glow. Labels on gel are always ink, as on Aqua buttons.
export const GEL = {
  tangerine: { deep: "#FF8410", base: "#FF9C33", glow: "#FFE29A", edge: "#A94A00" },
  aqua: { deep: "#45A2F2", base: "#63BEFF", glow: "#C9F6FF", edge: "#0B4A9E" },
  lime: { deep: "#8FD000", base: "#B2EC1E", glow: "#F3FFAE", edge: "#4A7300" },
  berry: { deep: "#FF6A9C", base: "#FF8AB3", glow: "#FFD9E6", edge: "#A31B50" },
  silver: { deep: "#B3C1D2", base: "#DCE5EF", glow: "#FFFFFF", edge: "#66768F" },
};

export const THEMES = {
  light: {
    name: "light",
    surface: "#EEF4FB",
    top: "#FFFFFF",
    stroke: "#B9C7D9",
    stripe: "#0A1038",
    text: "#0A1038",
    muted: "#4C5B78",
    accent: "#0A4BD0",
  },
  dark: {
    name: "dark",
    surface: "#171D2B",
    top: "#2A3348",
    stroke: "#46536E",
    stripe: "#FFFFFF",
    text: "#F0F6FF",
    muted: "#A9B8D0",
    accent: "#6FD8FF",
  },
};

// Concentric radii: an inner radius is the outer radius minus the inset between them, so nested
// corners share one centre. card 30 -(pad 18)-> tile 12 -(inset 6)-> chip 6. Pills use h/2.
export const R = { card: 30, pad: 18, tile: 12, inset: 6, chip: 6 };

/** WCAG 2 relative luminance and contrast ratio, used by the tests to keep text readable. */
export function luminance(hex) {
  const [r, g, b] = hex.replace("#", "").match(/../g).map((h) => {
    const c = parseInt(h, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
