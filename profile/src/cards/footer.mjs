// Loud closing banner and three pill buttons. Same in light and dark.
import { LOUD } from "../render/theme.mjs";
import { text, fitSize } from "../render/text.mjs";
import { delay, inner } from "../render/svg.mjs";

const ARROW = `<path d="M5 12h14M13 6l6 6-6 6"/>`;

export function tiles({ profile }) {
  const mail = `mailto:${profile.email}`;
  const social = (icon) => profile.socials.find((s) => s.icon === icon)?.url;

  const footer = {
    key: "footer",
    slot: "full",
    group: "footer",
    href: mail,
    alt: "Let's build something together",
    draw: () => {
      const { cw, ch } = inner(900, 200);
      const head = "Let's build something together.";
      const size = fitSize("display", head, 54, cw - 88);
      const rings = [80, 130, 180, 230]
        .map((r) => `<circle cx="${cw - 40}" cy="${ch + 30}" r="${r}" fill="none" stroke="${LOUD.ink}" stroke-opacity=".13" stroke-width="2"/>`)
        .join("");
      return {
        h: 200,
        defs: `<linearGradient id="fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${LOUD.accent}"/><stop offset="1" stop-color="#FF9A58"/></linearGradient>`,
        bg: "url(#fg)",
        decor: rings,
        stroke: null,
        body:
          `<g class="rise">${text("display", head, 44, 96, size, { fill: LOUD.ink })}</g>` +
          `<g class="rise" ${delay(0.12)}>${text("textSemi", "Say hi by email, or find me on the web.", 44, 138, 17, { fill: LOUD.ink, opacity: 0.75 })}</g>`,
        title: "Let's build something together. Say hi by email, or find me on the web.",
      };
    },
  };

  const buttons = [
    ["cta-email", "Email me", mail],
    ["cta-website", "Website", profile.website],
    ["cta-linkedin", "LinkedIn", social("linkedin")],
  ].map(([key, label, href], i) => ({
    key,
    slot: "third",
    group: "cta",
    href,
    alt: label,
    draw: () => {
      const { cw, ch } = inner(300, 92);
      return {
        h: 92,
        bg: LOUD.ink,
        stroke: "#3B3027", // keeps the pill visible on GitHub's near-black dark theme
        r: ch / 2,
        body:
          `<g class="rise" ${delay(0.05 + i * 0.08)}>` +
          text("textSemi", label, 32, ch / 2 + 6, 17, { fill: LOUD.paper }) +
          `<g transform="translate(${cw - 56} ${ch / 2 - 12})" fill="none" stroke="${LOUD.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ARROW}</g>` +
          `</g>`,
        title: label,
      };
    },
  }));

  return [footer, ...buttons];
}
