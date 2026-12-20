// Every design token lives here. Change the accent in one place and every card follows.
//
// Two kinds of cards:
//   loud    theme-independent (hero, footer, CTA buttons). Always ink + one signature accent.
//   neutral follows the GitHub theme (light/dark) and carries the same accent.

export const LOUD = {
  ink: "#14100C",
  ink2: "#1E1812",
  paper: "#FFF6EC",
  paperMuted: "#CDBFAE",
  accent: "#FF7A3D",
  accent2: "#FFB27A",
};

export const THEMES = {
  light: {
    name: "light",
    surface: "#F7F4EE",
    stroke: "#E5DED1",
    text: "#1A1612",
    muted: "#6E655A",
    accent: "#CF4A14",
    soft: "#FBE4D5",
    track: "#E9E3D7",
    // contribution heat, level 0..4
    heat: ["#E9E3D7", "#F8CDAF", "#F2A173", "#E3763D", "#C2501A"],
  },
  dark: {
    name: "dark",
    surface: "#141920",
    stroke: "#262E38",
    text: "#EDE8E1",
    muted: "#9AA3AE",
    accent: "#FF8A4C",
    soft: "#2A2019",
    track: "#222A34",
    heat: ["#1D242D", "#5B3A27", "#8D502C", "#C56B36", "#FF8A4C"],
  },
};

// Radii follow one rule: the inner radius is the outer radius minus the padding between them.
export const R = { card: 28, panel: 24, tile: 20, chip: 12 };
