// README widths are fractions of a 900-unit row: full 100%, half 50%, third 33.33%, quarter 25%.
// A tile's SVG is drawn at exactly its slot width, so it scales uniformly wherever it is placed.
import { text } from "../render/text.mjs";

export const SLOT = { full: 900, half: 450, third: 300, quarter: 225 };
export const PADX = 28;

/** Small lowercase caption at the top of a neutral card. */
export const caption = (t, str, x = PADX, y = 42) => text("mono", str, x, y, 12, { fill: t.muted });

/** Hairline divider. */
export const rule = (t, x1, x2, y) =>
  `<path d="M${x1} ${y}H${x2}" stroke="${t.stroke}" stroke-width="1"/>`;
