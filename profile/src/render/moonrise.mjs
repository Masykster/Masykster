// The closing shot: Raka, Sena and a cat on the edge of a roof, backs to us, watching a very large
// moon. 884 x 384 px; they sit on `deck`. The three are silhouettes, and what makes them solid is the
// light: the moon creeps round every edge that faces it.
import { ink } from "./draw.mjs";
import { n2, rng } from "./shapes.mjs";
import { at, drawOn } from "./motion.mjs";
import { glow, ramp, skyline, sign, streak, flyer } from "./scene.mjs";
import { moon } from "./moon.mjs";

/** Stars, denser along a faint band, none in front of the moon. */
function stars(w, h, mx, my, mr) {
  const rand = rng("stars");
  let small = "";
  let big = "";
  for (let i = 0; i < 300; i++) {
    const x = rand() * w;
    const band = rand() < 0.5 ? h * (0.55 - 0.42 * (x / w)) + (rand() - 0.5) * 90 : rand() * h;
    if (band < 0 || band > h || Math.hypot(x - mx, band - my) < mr + 8) continue;
    const r = rand();
    if (r > 0.95) big += `M${n2(x)} ${n2(band - 3.4)}l.7 2.7 2.7.7-2.7.7-.7 2.7-.7-2.7-2.7-.7 2.7-.7Z`;
    else small += `M${n2(x)} ${n2(band)}h0`;
  }
  return `<path d="${small}" stroke="#DCE6FF" stroke-width="1.1" stroke-linecap="round" opacity=".75"/><path d="${big}" fill="#fff"/>`;
}

// ---------- Raka, Sena and the cat: eight units to the pixel, seated at y = 1080 ----------
// Each outline is one closed polygon, traced from hand-drawn curves.

const HIM = "136,1046 175,990 193,946 216,868 263,683 286,612 303,572 324,540 371,484 410,454 441,439 435,425 434,409 436,394 444,382 457,372 466,369 470,372 476,387 484,383 462,317 455,310 449,296 445,270 449,250 424,238 406,210 438,212 456,200 458,165 463,155 472,142 486,126 484,142 486,150 489,151 498,148 510,119 520,104 535,92 566,74 561,93 564,100 574,100 597,81 609,75 635,73 666,76 655,90 654,95 657,98 705,110 719,121 742,150 726,150 721,152 721,156 722,162 739,183 746,196 750,212 752,242 740,230 735,228 733,231 730,238 731,249 741,255 745,267 742,296 733,314 726,319 720,320 692,369 699,370 708,377 717,386 722,394 724,418 717,440 760,459 781,477 799,498 815,532 825,578 828,621 827,676 825,716 812,802 812,853 817,917 837,1016 842,1096 322,1096 321,1016 327,986 348,916 357,872 362,814 359,769 318,896 262,1096 209,1097 174,1094 159,1091 150,1086 144,1079 136,1046";
const HER = "1117,669 1119,633 1124,604 1130,583 1139,563 1156,540 1181,518 1224,500 1228,474 1238,464 1219,444 1205,425 1194,406 1186,386 1178,390 1164,384 1156,374 1153,359 1152,338 1155,323 1160,312 1171,304 1175,278 1181,259 1193,240 1210,225 1232,212 1247,207 1266,204 1293,205 1310,188 1331,174 1355,165 1376,161 1408,163 1435,169 1552,226 1576,235 1608,240 1647,240 1679,234 1704,225 1758,196 1732,252 1718,268 1697,284 1672,296 1652,303 1586,306 1647,333 1670,338 1699,339 1728,336 1751,331 1816,300 1784,345 1767,362 1744,376 1719,387 1692,394 1665,396 1644,395 1617,390 1571,376 1550,367 1506,344 1543,390 1558,402 1579,413 1619,426 1676,426 1619,458 1595,463 1562,461 1529,452 1498,438 1471,417 1438,384 1401,331 1389,317 1393,331 1394,349 1393,364 1389,376 1382,384 1372,390 1365,390 1360,385 1348,410 1314,463 1324,474 1328,500 1363,513 1383,527 1407,554 1420,581 1430,622 1449,669 1464,725 1487,902 1497,953 1513,995 1550,1054 1543,1078 1536,1088 1520,1094 1481,1097 1140,1096 1153,921 1153,874 1145,805 1124,740 1119,702 1117,669";
const CAT = "846,1025 850,986 862,946 886,905 914,876 901,841 896,810 897,783 906,742 929,769 939,774 954,776 969,774 979,769 1002,742 1011,783 1012,810 1007,841 994,876 1019,898 1031,912 1049,942 1059,967 1066,996 1068,1025 1065,1049 1055,1080 1074,1071 1084,1064 1098,1048 1110,1026 1116,1005 1117,983 1111,949 1086,908 1078,888 1078,872 1084,862 1100,846 1128,840 1140,847 1145,855 1146,861 1136,872 1123,868 1117,868 1113,873 1112,880 1117,895 1145,952 1149,980 1149,1005 1145,1029 1136,1051 1122,1072 1109,1084 1095,1090 1060,1096 1051,1094 1050,1096 862,1096 849,1049 846,1025";

const closed = (points) => "M" + points.split(" ").map((p) => p.replace(",", " ")).join("L") + "Z";

/**
 * A figure against the light. The rim is not drawn by hand: the figure is laid down in the colour of
 * the light and then covered by itself, a little lower, so that every edge facing the moon stays lit
 * and the light thins out by itself where the edge turns away.
 */
function backlit(c, outline, body, details) {
  const id = c.id("sil");
  c.def(`<path id="${id}" d="${closed(outline)}"/><clipPath id="${id}c"><use href="#${id}"/></clipPath>`);
  const layer = (dy, fill) => `<use href="#${id}" y="${dy}" fill="${fill}"/>`;
  return `${layer(0, "#F4F7FF")}<g clip-path="url(#${id}c)">${layer(9, "#8FA4EC")}${layer(20, "#3D3A86")}${layer(38, body)}${details}</g>`;
}

function watchers(c) {
  const body = ramp(c, [[0, "#1E1650"], [0.5, "#130D37"], [1, "#090519"]]);
  const line = (color, o, ...strokes) => `<path d="${ink(...strokes)}" fill="${color}" opacity="${o}"/>`;
  const taper = { from: 0, to: 0 };
  const loose = { from: 0.9, to: 0 };
  const even = { from: 1, to: 1 };
  const [fold, sheen] = ["#05030F", "#6F7FD6"];
  const lamp = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="15" fill="#3FF3EA"/>`;
  return [
    // loose strands first, they are behind everything
    `<g transform="translate(-62 -88) scale(1.08)">${line("#120C34", 1, ["1480,230 1600,262 1730,250 1830,196", 13, loose], ["1560,350 1700,392 1850,372", 13, loose], ["1500,420 1610,470 1730,474", 12, loose])}`,
    backlit(c, HER, body,
      line(fold, 0.8, ["1170,560 1230,596 1290,602 1350,590 1400,558", 14, taper], ["1286,620 1292,800 1284,1010", 9, taper], ["1180,840 1240,864 1300,854", 11, taper], ["1320,920 1370,938 1412,924", 10, taper], ["1380,700 1404,860 1430,1060", 12, loose], ["1152,640 1146,720 1160,800", 11, loose]) +
      line(sheen, 0.75, ["1300,290 1370,214 1460,212 1560,260 1680,266", 8, taper], ["1310,300 1400,262 1500,310 1600,340 1720,336", 8, taper], ["1330,310 1420,320 1500,390 1620,430", 7, taper], ["1216,300 1200,370 1226,440", 7, taper], ["1262,262 1250,350 1266,450", 7, taper], ["1318,300 1316,380 1296,450", 7, taper]) +
      line(sheen, 0.9, ["1178,318 1198,256 1236,226 1276,214 1316,226 1356,258 1370,318", 9, even]) + lamp(1379, 346)) + "</g>",
    line("#120C34", 1, ["470,180 430,150 400,104", 11, loose], ["640,90 690,56 748,60", 11, loose]),
    backlit(c, HIM, body,
      line(fold, 0.8, ["404,486 470,536 576,554 690,532 760,484", 16, taper], ["392,660 360,800 332,960", 13, loose], ["576,576 582,760 574,1000", 9, taper], ["430,880 500,910 560,900", 11, taper], ["620,940 700,966 770,950", 11, taper]) +
      line(sheen, 0.75, ["500,300 510,220 560,150", 7, taper], ["570,330 570,240 610,150", 7, taper], ["650,340 660,250 690,170", 7, taper]) +
      line(sheen, 0.9, ["462,436 510,466 578,476 648,466 696,436", 10, even]) + lamp(702, 416)),
    backlit(c, CAT, body, line("#3FF3EA", 1, ["912,872 954,886 996,872", 11, even])),
  ].join("");
}

/** A meteor, drawn once across the empty part of the sky. */
const meteor = (c) =>
  at("fade", `<path d="M486 16L392 54" stroke="${ramp(c, [[0, "#fff"], [1, "#fff", 0]], [392, 54, 486, 16])}" stroke-width="2.2" stroke-linecap="round"${drawOn(1.4)}/><circle cx="392" cy="54" r="2.2" fill="#fff"/>`, 1.3);

export function moonrise(c, w, h, deck) {
  const [mx, my, mr] = [694, 172, 160];
  const rand = rng("traffic");
  let traffic = "";
  for (let i = 0; i < 30; i++) traffic += `M${n2(rand() * w)} ${n2(deck - 5 - rand() * 14)}h${n2(3 + rand() * 7)}`;
  // the skyline dips in the middle, so that the moon goes all the way down behind them
  const city = (seed, n, side, mid, o) =>
    skyline(c, `${seed}-l`, -10, 486, deck, { ...o, n, min: side[0], max: side[1] }) +
    skyline(c, `${seed}-m`, 482, 846, deck, { ...o, n: Math.round(n * 0.8), min: mid[0], max: mid[1] }) +
    skyline(c, `${seed}-r`, 838, w + 14, deck, { ...o, n: 3, min: side[0], max: side[1] });
  return [
    `<rect width="${w}" height="${h}" fill="${ramp(c, [[0, "#05041A"], [0.42, "#171050"], [0.74, "#43207F"], [0.92, "#A0378C"]], [0, 0, 0, deck])}"/>`,
    stars(w, deck - 70, mx, my, mr),
    meteor(c),
    moon(c, mx, my, mr),
    streak(452, 214, 210, 7, "#D9D0FA", 0.42), streak(716, 78, 220, 6, "#B3A6EE", 0.42), streak(660, 268, 290, 7, "#8A4FC0", 0.36), streak(-60, 232, 400, 11, "#5A2A96", 0.5),
    city("moon-3", 20, [30, 100], [10, 34], { color: "#3B2386", haze: "#A03A96", windows: "#E8C8FF", lit: 0.1 }),
    city("moon-2", 14, [22, 74], [6, 24], { color: "#261460", haze: "#7A2A86", windows: "#FFD98F", lit: 0.2, rim: "#6E55C8" }),
    sign(c, 856, deck - 92, 18, 50, "共創", "#FF2E6E", { spill: 0.7 }),
    glow(c, w * 0.6, deck + 4, 460, 54, "#FF4F93", 0.6),
    city("moon-1", 11, [8, 42], [3, 12], { color: "#120A34", haze: "#2E1460", windows: "#8DFFF2", lit: 0.16 }),
    `<path d="${traffic}" stroke="#FFE3A8" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>`,
    flyer(c, 752, 74, 0.46, { body: "#120A34", glass: "#8E7BEA" }),
    `<g transform="translate(${n2(mx - 960 * 0.13)} ${n2(deck - 1080 * 0.13)}) scale(.13)">${watchers(c)}</g>`,
  ].join("");
}
