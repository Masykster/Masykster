// Tile registry, in README order. Each module exports tiles(ctx) ->
//   [{ key, slot, group, href?, alt, draw(theme) -> { h, body, bg, stroke, cut?, decor?, defs?, title } }]
// `group` ties tiles into one README row; `slot` is the README width (see kit.mjs).
import * as hero from "./hero.mjs";
import * as stats from "./stats.mjs";
import * as activity from "./activity.mjs";
import * as languages from "./languages.mjs";
import * as stack from "./stack.mjs";
import * as socials from "./socials.mjs";
import * as footer from "./footer.mjs";

export const MODULES = [hero, stats, activity, languages, stack, socials, footer];

export const allTiles = (ctx) => MODULES.flatMap((m) => m.tiles(ctx));
