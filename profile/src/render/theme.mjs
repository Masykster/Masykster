// Every design token lives here.
//
// Two kinds of cards:
//   loud    full-bleed signature colour, identical in light and dark (hero, stats, activity,
//           languages, footer, CTA buttons). Each one owns a colour, Wrapped-style.
//   neutral follows the GitHub theme (stack, section header, social links) and carries the orange.

export const PAL = {
  ink: "#14100C",
  ink2: "#241C15",
  paper: "#FFF6EC",
  orange: "#FF7A3D",
  cobalt: "#2340E8",
  butter: "#FFD23F",
  plum: "#4A1C6B",
  mint: "#7FE3C3",
  rose: "#FF8FB0",
  sky: "#8FC8FF",
};

// fg = main text, sub = secondary text, accent = labels and highlights. fg, sub and accent are
// all checked for at least 4.5:1 contrast against bg by the test suite.
export const LOUD = {
  hero: { bg: PAL.ink, fg: PAL.paper, sub: "#CDBFAE", accent: PAL.orange },
  stats: { bg: PAL.cobalt, fg: PAL.paper, sub: "#DCE1FF", accent: PAL.butter },
  activity: { bg: PAL.butter, fg: PAL.ink, sub: "#4A3A06", accent: PAL.ink },
  languages: { bg: PAL.plum, fg: PAL.paper, sub: "#E6D6F3", accent: PAL.butter },
  footer: { bg: PAL.ink, fg: PAL.paper, sub: "#CDBFAE", accent: PAL.orange },
};

export const THEMES = {
  light: {
    name: "light",
    surface: "#F7F4EE",
    stroke: "#E5DED1",
    text: "#1A1612",
    muted: "#6E655A",
    faint: "#857B6F",
    accent: "#B8400F",
    soft: "#FBE4D5",
  },
  dark: {
    name: "dark",
    surface: "#141920",
    stroke: "#262E38",
    text: "#EDE8E1",
    muted: "#9AA3AE",
    faint: "#7D8692",
    accent: "#FF8A4C",
    soft: "#2A2019",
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
