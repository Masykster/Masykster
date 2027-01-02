// Every design token lives here. The look is inspired by Cyberpunk: Edgerunners: each loud card is a
// shot with its own light, and the lettering, tags and panels are the interface laid over it. Yellow
// is kept for what matters most. All drawings are original.
//
// Two kinds of cards:
//   loud    a scene, identical in light and dark (hero, stats, activity, languages, footer, buttons)
//   neutral follows the GitHub theme (stack, section header, social links)

export const PAL = {
  ink: "#0C0712",
  paper: "#FFFFFF",
  yellow: "#FCEE0A",
  cyan: "#16F2E6",
  magenta: "#FF2E88",
  red: "#FF3B57",
  orange: "#FF7A1A",
  purple: "#B65CFF",
  blue: "#3B4BFF",
  mint: "#2BFFB0",
};

// Afterimage colours, from the front backwards.
export const TRAIL = [PAL.mint, "#12C8FF", PAL.blue, "#B026FF", PAL.magenta, PAL.orange, PAL.yellow];

// bg = the scene's ground tone, hi = the brightest tone any text lands on, fg = main text,
// sub = secondary text, accent = labels. The test suite checks fg against both and the other two
// against bg, for at least 4.5:1.
export const LOUD = {
  hero: { bg: "#03101A", hi: "#0F4859", fg: PAL.paper, sub: "#B9DDE0", accent: PAL.cyan }, // rooftops
  stats: { bg: PAL.ink, hi: "#3A0A20", fg: PAL.paper, sub: "#C9BEE6", accent: PAL.cyan }, // red interface
  activity: { bg: "#330E5C", hi: "#AB256C", fg: PAL.paper, sub: "#E4D2FF", accent: "#FFE07A" }, // dusk
  languages: { bg: "#061722", hi: "#1B5F6C", fg: PAL.paper, sub: "#A9CBD8", accent: PAL.cyan }, // clinic
  footer: { bg: "#1B1252", hi: "#4A1F86", fg: PAL.paper, sub: "#DCD0FF", accent: PAL.yellow }, // moonlight
};

// The neutral cards are a gradient from top to surface.
export const THEMES = {
  light: {
    name: "light",
    top: "#FFFFFF",
    surface: "#EEF1F8",
    slot: "#FFFFFF",
    stroke: "#1A1436",
    text: "#0C0712",
    muted: "#564D68",
    accent: "#C4005A",
  },
  dark: {
    name: "dark",
    top: "#1A1030",
    surface: "#0D0819",
    slot: "#1E1438",
    stroke: "#5A3F8C",
    text: "#FFFFFF",
    muted: "#B9ACD6",
    accent: "#FCEE0A",
  },
};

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
