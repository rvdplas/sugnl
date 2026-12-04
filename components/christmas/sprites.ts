// The gingerbread figures, as SVG images to draw on the canvas. Each figure's feet are at 0,0;
// `box` is the area its image covers, in the same units, and the drawing code relies on the points noted.

export interface Sprite {
  svg: string;
  box: { x: number; y: number; w: number; h: number };
}

const OUTLINE = "#6b3412";
const ICING = "#fdfbf6";
const ICING_SHADE = "#d9d3c6";
const CHOCOLATE = "#3b2416";

const round = (value: number) => Math.round(value * 100) / 100;

/** A rounded bar from one point to another: arms, legs and sleeves. */
function capsule(x1: number, y1: number, x2: number, y2: number, r: number): string {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(angle) * r;
  const ny = Math.cos(angle) * r;
  const p = (x: number, y: number) => `${round(x)} ${round(y)}`;
  return `M${p(x1 + nx, y1 + ny)} L${p(x2 + nx, y2 + ny)} A${r} ${r} 0 0 0 ${p(x2 - nx, y2 - ny)} L${p(x1 - nx, y1 - ny)} A${r} ${r} 0 0 0 ${p(x1 + nx, y1 + ny)}Z`;
}

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

/** Baked-cookie shading: light in the middle, darker towards the edges. */
const dough = (id: string, cx: number, cy: number, r: number) =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="#e09a5a"/><stop offset=".6" stop-color="#c47a3a"/><stop offset="1" stop-color="#9a5322"/></radialGradient>`;

/**
 * One cookie: all outlines first, then all fills on top, so the parts read as one silhouette without inner seams.
 * Separate paths, because overlapping parts in one path can cancel each other out.
 */
const cookie = (shapes: string[], fill: string, outlineWidth = 2.4) =>
  shapes.map((d) => `<path d="${d}" fill="${OUTLINE}" stroke="${OUTLINE}" stroke-width="${outlineWidth}" stroke-linejoin="round"/>`).join("") +
  shapes.map((d) => `<path d="${d}" fill="${fill}"/>`).join("");

/** A sugared gumdrop button. */
const gumdrop = (x: number, y: number, r: number, color: string, shade: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${shade}" stroke-width=".6"/><circle cx="${round(x - r * 0.35)}" cy="${round(y - r * 0.35)}" r="${round(r * 0.32)}" fill="#fff" opacity=".75"/>`;

/** A wavy line of piped icing. */
function piping(x1: number, x2: number, y: number, bump: number, width: number): string {
  let d = `M${x1} ${y}`;
  for (let x = x1, up = true; x < x2; x += bump, up = !up) {
    d += ` q${bump / 2} ${up ? -bump * 0.6 : bump * 0.6} ${bump} 0`;
  }
  return `<path d="${d}" fill="none" stroke="${ICING}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** Icing along a top edge, dripping down in uneven drops. */
function drips(x1: number, x2: number, y: number, depth: number): string {
  const lengths = [0.5, 1, 0.65, 0.9, 0.4, 0.8];
  let d = `M${x1} ${y - depth * 0.5} L${x2} ${y - depth * 0.5} L${x2} ${y}`;
  for (let x = x2, i = 0; x - 6 >= x1; x -= 6, i++) {
    const drop = y + depth * lengths[i % lengths.length];
    d += ` L${x - 1} ${y} C${x - 1} ${drop}, ${x - 5} ${drop}, ${x - 5} ${y} L${x - 6} ${y}`;
  }
  d += ` L${x1} ${y}Z`;
  return `<path d="${d}" fill="${ICING}" stroke="${ICING_SHADE}" stroke-width=".6" stroke-linejoin="round"/>`;
}

const svg = (box: Sprite["box"], content: string, pixelsPerUnit = 4) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.w} ${box.h}" width="${box.w * pixelsPerUnit}" height="${box.h * pixelsPerUnit}">${content}</svg>`;

const TROOPER_BOX = { x: -18, y: -66, w: 48, h: 68 };

/** Faces right, holding a blaster. Muzzle at (26.5, -31.2). */
export const TROOPER: Sprite = {
  box: TROOPER_BOX,
  svg: svg(
    TROOPER_BOX,
    `<defs>${dough("d", 0, -36, 34)}
<linearGradient id="helmet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d4d9e2"/></linearGradient></defs>
${cookie(
  [
    capsule(-4, -19, -5, -3, 3.7),
    capsule(4, -19, 5.5, -3, 3.7),
    "M-9 -38 Q-9 -42 -5 -42 H5 Q9 -42 9 -38 V-22 Q9 -17 4 -17 H-4 Q-9 -17 -9 -22Z",
    capsule(-7, -37, 4, -27, 3.3),
    capsule(7, -37, 13, -30.5, 3.3),
    circle(0, -51, 10.5),
  ],
  "url(#d)"
)}
${piping(-8.6, -1.4, -6.5, 1.8, 1.1)}${piping(1.4, 8.6, -6.5, 1.8, 1.1)}
${piping(-8.4, 8.4, -23.5, 2.1, 1)}
${gumdrop(0, -35.5, 2.1, "#e23b4a", "#a51f2f")}${gumdrop(-0.2, -29.5, 2.1, "#2fb36b", "#1d7a47")}
<path d="M2 -33 H18 Q19.5 -33 19.5 -31.5 V-29 H2 Q.5 -29 .5 -30.5 V-31.5 Q.5 -33 2 -33Z" fill="${CHOCOLATE}" stroke="#22140b" stroke-width=".7"/>
<path d="M2.2 -32.3 H18" stroke="#7a5236" stroke-width=".6"/>
<path d="M5 -29 L4 -25 H7 L8 -29Z" fill="${CHOCOLATE}" stroke="#22140b" stroke-width=".6"/>
<rect x="6" y="-35.6" width="7" height="2.3" rx="1" fill="#22140b"/><rect x="12.3" y="-35.2" width="1.4" height="1.5" rx=".5" fill="#7dd3fc"/>
<rect x="19.5" y="-32.4" width="7" height="2.4" rx=".6" fill="#fff" stroke="#b8bcc6" stroke-width=".5"/>
<rect x="20.6" y="-32.4" width="1.2" height="2.4" fill="#e23b4a"/><rect x="23" y="-32.4" width="1.2" height="2.4" fill="#e23b4a"/><rect x="25.4" y="-32.4" width="1.1" height="2.4" fill="#e23b4a"/>
<circle cx="4" cy="-27" r="3" fill="url(#d)" stroke="${OUTLINE}" stroke-width="1.1"/><circle cx="13" cy="-30.5" r="3" fill="url(#d)" stroke="${OUTLINE}" stroke-width="1.1"/>
<path d="M-11.2 -50 C-11.2 -64 11.2 -64 11.2 -50 L11.2 -46.5 Q6.5 -44.5 2.5 -46.5 L-2 -46.5 Q-7 -44.5 -11.2 -46.5Z" fill="url(#helmet)" stroke="#9aa3b2" stroke-width=".8" stroke-linejoin="round"/>
<path d="M-4.5 -61 Q-6.5 -55 -5.5 -48" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>
<path d="M.8 -52.6 H11.2 V-48.4 H3 Q.8 -48.4 .8 -50.5Z" fill="#1d2433"/><path d="M3.5 -51.6 H8.5" stroke="#fff" stroke-width=".6" stroke-linecap="round" opacity=".7"/>
<circle cx="-5.6" cy="-49.3" r="2.2" fill="#eef1f5" stroke="#9aa3b2" stroke-width=".6"/><circle cx="-5.6" cy="-49.3" r=".9" fill="#e23b4a"/>
<path d="M3.6 -43.6 q1.9 1.5 3.8 0" fill="none" stroke="${ICING}" stroke-width=".9" stroke-linecap="round"/>`
  ),
};

const HERO_BOX = { x: -20, y: -68, w: 40, h: 70 };

/** Hooded and bearded. The blade's hilt sits in the hands at (-0.5, -31.5). */
export const HERO: Sprite = {
  box: HERO_BOX,
  svg: svg(
    HERO_BOX,
    `<defs>${dough("d", 0, -52, 14)}
<linearGradient id="robe" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4c3020"/><stop offset=".45" stop-color="#7a5136"/><stop offset="1" stop-color="#4c3020"/></linearGradient></defs>
<path d="M-5 -6 L-6 -.5 H-2 L-2 -6Z M5 -6 L6 -.5 H2 L2 -6Z" fill="#3a2416"/>
<path d="M-12 -48 Q-13 -64 0 -65.5 Q13 -64 12 -48 Q12 -41 9 -38.5 L-9 -38.5 Q-12 -41 -12 -48Z" fill="#583925" stroke="#2e1c10" stroke-width="1"/>
<path d="M-9 -40 Q-14.5 -20 -15.5 -1.5 Q0 1 15.5 -1.5 Q14.5 -20 9 -40 Q0 -44 -9 -40Z" fill="url(#robe)" stroke="#2e1c10" stroke-width="1.1" stroke-linejoin="round"/>
<path d="M-4.5 -40.5 L4.5 -40.5 L6 -8 Q0 -6 -6 -8Z" fill="#efe2c8" stroke="#c9b48e" stroke-width=".6"/>
<path d="M-5.6 -24.6 H5.6 V-21.6 H-5.6Z" fill="#5a3a22"/><rect x="-1.3" y="-25" width="2.6" height="3.8" rx=".5" fill="#e0b04a"/>
${piping(-15, 15, -2.2, 2.5, 1.2)}
<path d="M-13 -12 Q-14 -6 -14.6 -2.5 M13 -12 Q14 -6 14.6 -2.5" stroke="#3d2617" stroke-width=".8" fill="none" opacity=".6"/>
${cookie([circle(0, -51, 9.5)], "url(#d)", 2)}
<path d="M-10.6 -49.5 Q-10.4 -62.5 0 -63 Q10.4 -62.5 10.6 -49.5 Q8.5 -58.2 0 -58.8 Q-8.5 -58.2 -10.6 -49.5Z" fill="#6b4730" stroke="#2e1c10" stroke-width=".7"/>
<path d="M-5 -54.3 q1.8 -1.2 3.4 0 M1.6 -54.3 q1.8 -1.2 3.4 0" fill="none" stroke="${ICING}" stroke-width=".8" stroke-linecap="round"/>
<circle cx="-3.2" cy="-51.4" r="1.3" fill="#2b1a10"/><circle cx="3.2" cy="-51.4" r="1.3" fill="#2b1a10"/>
<circle cx="-2.8" cy="-51.8" r=".4" fill="#fff"/><circle cx="3.6" cy="-51.8" r=".4" fill="#fff"/>
<circle cx="-6" cy="-48" r="1.8" fill="#f2879a" opacity=".55"/><circle cx="6" cy="-48" r="1.8" fill="#f2879a" opacity=".55"/>
<path d="M-7.2 -46.5 Q-7.4 -39 0 -37.2 Q7.4 -39 7.2 -46.5 Q3.6 -43.8 0 -44.8 Q-3.6 -43.8 -7.2 -46.5Z" fill="${ICING}" stroke="${ICING_SHADE}" stroke-width=".5"/>
<path d="M-3.6 -45.6 Q0 -47.6 3.6 -45.6" fill="none" stroke="${ICING}" stroke-width="1.3" stroke-linecap="round"/>
<path d="M-3 -40.5 Q-.5 -39.6 0 -38 M3 -40.5 Q.5 -39.6 0 -38" fill="none" stroke="${ICING_SHADE}" stroke-width=".4"/>
<path d="${capsule(-8, -38, -2.5, -31.5, 3.5)}" fill="#6a452e" stroke="#2e1c10" stroke-width=".9"/>
<path d="${capsule(8, -38, 1.5, -31.5, 3.5)}" fill="#7a5136" stroke="#2e1c10" stroke-width=".9"/>
<circle cx="-1.6" cy="-31.5" r="2.6" fill="url(#d)" stroke="${OUTLINE}" stroke-width="1"/><circle cx=".8" cy="-31.2" r="2.6" fill="url(#d)" stroke="${OUTLINE}" stroke-width="1"/>`
  ),
};

const WALKER_BOX = { x: -58, y: -142, w: 178, h: 84 };

const candy = {
  red: ["#e23b4a", "#a51f2f"],
  green: ["#2fb36b", "#1d7a47"],
  pink: ["#f472b6", "#be3d84"],
  white: ["#ffffff", "#b9b2a4"],
  orange: ["#fb923c", "#c2620f"],
  blue: ["#3b82f6", "#1e4fb0"],
  yellow: ["#facc15", "#b8920a"],
  lilac: ["#c4b5fd", "#8b7bd1"],
} as const;
const drop = (x: number, y: number, r: number, color: keyof typeof candy) => gumdrop(x, y, r, candy[color][0], candy[color][1]);

/** A candy stud seen from the side, on top of something. */
const dome = (x: number, y: number, color: keyof typeof candy) =>
  `<path d="M${x - 3} ${y} a3 2.6 0 0 1 6 0Z" fill="${candy[color][0]}" stroke="${candy[color][1]}" stroke-width=".6"/>`;

// String lights draped along the body: where each bulb hangs from the wire, and its colour.
const LIGHTS: [number, number, string][] = [
  [32.8, -108, "#e23b4a"],
  [23.6, -96.4, "#38bdf8"],
  [5.2, -87.7, "#facc15"],
  [-8, -86.3, "#2fb36b"],
  [-21.2, -87.1, "#e23b4a"],
  [-40.1, -92.8, "#facc15"],
  [-48.7, -98.7, "#38bdf8"],
];

const CANE = `<pattern id="cane" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><rect width="2.5" height="5" fill="#e23b4a"/></pattern>`;
const HULL = `<linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d98f4e"/><stop offset=".7" stop-color="#b96a2f"/><stop offset="1" stop-color="#94501f"/></linearGradient>`;

/**
 * The walker's body; its head and legs are separate sprites so they can move. Faces right.
 * Hips at y -77; the neck starts at (40, -94).
 */
export const WALKER_BODY: Sprite = {
  box: WALKER_BOX,
  svg: svg(
    WALKER_BOX,
    `<defs>
${HULL}
<linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6a765"/><stop offset="1" stop-color="#c67c3c"/></linearGradient>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
</defs>
<path d="M-30 -80 H22 V-67 Q22 -63 18 -63 H-26 Q-30 -63 -30 -67Z" fill="#8a4a1e" stroke="${OUTLINE}" stroke-width="1.6"/>
<rect x="-24" y="-137" width="38" height="9" rx="2.2" fill="#b96a2f" stroke="${OUTLINE}" stroke-width="1.6"/>
${dome(-15, -137, "pink")}${dome(-5, -137, "green")}${dome(5, -137, "red")}

<path d="M-34 -130 L22 -130 L38 -120 L40 -86 L24 -74 L-36 -74 L-52 -84 L-50 -121Z" fill="url(#hull)" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M22 -130 L38 -120 L40 -86 L24 -74Z M-34 -130 L-50 -121 L-52 -84 L-36 -74Z" fill="#5a2d0f" opacity=".2"/>
<path d="M22 -129 L24 -75 M-34 -129 L-36 -75" stroke="#8a4a1e" stroke-width="1" opacity=".7"/>
<rect x="-29" y="-120" width="46" height="36" rx="2.5" fill="url(#panel)" stroke="${ICING}" stroke-width="3.6"/>
<rect x="-27.2" y="-118.2" width="42.4" height="32.4" rx="1.4" fill="none" stroke="#a9632c" stroke-width=".6" opacity=".7"/>
<path d="M-6 -118 V-86" stroke="#a9632c" stroke-width=".9"/>
${drop(-22, -113.5, 2.6, "pink")}${drop(-15.6, -113.5, 2.6, "green")}${drop(3.6, -113.5, 2.6, "green")}${drop(10, -113.5, 2.6, "pink")}
<path d="M22 -130 L38 -120 M-34 -130 L-50 -121" stroke="${ICING}" stroke-width="2.6" stroke-linecap="round"/>
${drips(-33, 21, -128.5, 4.5)}
${drop(30.5, -113, 2.6, "red")}${drop(31.5, -102, 2.6, "green")}${drop(-43, -112, 2.6, "red")}${drop(-44, -103.5, 2.6, "pink")}
<path d="M37 -119 Q32 -99 14 -90 Q-8 -83 -30 -89 Q-44 -93 -51 -101" fill="none" stroke="#f4f1ea" stroke-width="1.2" stroke-linecap="round"/>
${LIGHTS.map(
  ([x, y, color]) =>
    `<circle cx="${x}" cy="${y + 2.8}" r="4.4" fill="${color}" opacity=".55" filter="url(#glow)"/><rect x="${x - 1.1}" y="${y - 0.3}" width="2.2" height="1.6" rx=".4" fill="#f4f1ea" stroke="#b8bcc6" stroke-width=".3"/><ellipse cx="${x}" cy="${y + 2.8}" rx="1.9" ry="2.5" fill="${color}"/><circle cx="${x - 0.6}" cy="${y + 2}" r=".6" fill="#fff" opacity=".85"/>`
).join("")}`,
    6
  ),
};

const HEAD_BOX = { x: -12, y: -18, w: 88, h: 45 };

/**
 * The walker's head with its neck and chin cannons, so it can nod and aim. Drawn where it hangs on the
 * body, then moved so the base of the neck, which it turns around, is at 0,0.
 * Cannon muzzles at (73.4, 18.4) and (66.5, 21.5).
 */
export const WALKER_HEAD: Sprite = {
  box: HEAD_BOX,
  svg: svg(
    HEAD_BOX,
    `<defs>${HULL}${CANE}</defs>
<g transform="translate(-40 102)">
<rect x="30" y="-109" width="26" height="14" rx="3" fill="#4a2e1c" stroke="#2a190e" stroke-width=".9"/>
${[41, 44.9, 48.8].map((x) => `<rect x="${x}" y="-111" width="3.2" height="18" rx="1.6" fill="${ICING}" stroke="${ICING_SHADE}" stroke-width=".5"/>`).join("")}
<rect x="72" y="-83" width="16" height="5" rx="2.2" fill="#b3202f" stroke="#6f1320" stroke-width=".8"/>
<rect x="88" y="-81.6" width="18" height="2.2" rx="1" fill="#d9d3c6" stroke="#8a8f99" stroke-width=".5"/>
<rect x="80" y="-88" width="7" height="4" fill="#4a2e1c"/>
<rect x="78" y="-86.5" width="17" height="5.8" rx="2.5" fill="#e23b4a" stroke="#8f1c2a" stroke-width=".9"/>
<path d="M80.5 -85.1 H92" stroke="#ff8f9b" stroke-width="1" stroke-linecap="round"/>
<rect x="95" y="-84.8" width="16.5" height="2.4" rx="1.1" fill="${ICING}" stroke="#8a8f99" stroke-width=".5"/>
<rect x="110.4" y="-85.8" width="2.8" height="4.4" rx="1" fill="#d9d3c6" stroke="#8a8f99" stroke-width=".5"/>
<path d="M52 -114 Q52 -117 55 -117 L74 -117 L97 -107 Q100 -105.5 100.3 -102 L100.8 -95 Q101 -92 98 -90 L92 -86 L57 -86 Q52 -86 52 -91Z" fill="url(#hull)" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
<path d="M52.9 -93.2 H100 Q100 -91.2 98 -90 L92 -86.9 H57 Q52.9 -86.9 52.9 -91Z" fill="#5a2d0f" opacity=".25"/>
${piping(54, 99, -93.2, 2.5, 1)}
<path d="M54.5 -117 L74 -117 L97 -107" fill="none" stroke="${ICING}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M83.5 -108.6 L97 -102.8 L97.4 -98.2 L83.5 -99.8Z" fill="${ICING}" stroke="${ICING_SHADE}" stroke-width=".6" stroke-linejoin="round"/>
<path d="M86 -105.6 L95.4 -101.8 L95.6 -99.9 L86 -101Z" fill="#2a1a12"/>
<path d="M87.5 -104 L92 -102.2" stroke="#ff6b7a" stroke-width=".8" stroke-linecap="round" opacity=".9"/>
${drop(58, -111, 2.4, "red")}${drop(64.4, -111, 2.4, "white")}${drop(70.8, -110.8, 2.4, "red")}${drop(79, -108.6, 2.2, "green")}
<circle cx="68" cy="-100" r="5.4" fill="#6b3d22" stroke="#3b2416" stroke-width="1"/>
<path d="M90 -100 H66 Q60.6 -100 60.6 -95" fill="none" stroke="${OUTLINE}" stroke-width="4.4" stroke-linecap="round"/>
<path d="M90 -100 H66 Q60.6 -100 60.6 -95" fill="none" stroke="url(#cane)" stroke-width="3.2" stroke-linecap="round"/>
</g>`,
    6
  ),
};

const THIGH_BOX = { x: -12, y: -12, w: 24, h: 56 };
const SHIN_BOX = { x: -10, y: -10, w: 20, h: 46 };
const FOOT_BOX = { x: -18, y: -22, w: 36, h: 25 };

/** Shading across a leg, as if it were a round bar. */
const BAR = `<linearGradient id="bar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a5322"/><stop offset=".4" stop-color="#d48d50"/><stop offset="1" stop-color="#a65d28"/></linearGradient>`;
const icingStrip = (y: number, width: number, height: number) =>
  `<rect x="${-width / 2}" y="${y}" width="${width}" height="${height}" rx="${width / 2}" fill="${ICING}" stroke="${ICING_SHADE}" stroke-width=".5"/>`;

/** From the hip at 0,0 down to the knee at (0, 36), with the big hip disc on top. */
const THIGH_ART = `<defs>${BAR}${dough("d", -2, -3, 13)}</defs>
${cookie([capsule(0, 0, 0, 36, 6)], "url(#bar)", 2)}
${icingStrip(11, 5.2, 19)}
${drop(0, 14.5, 2.1, "red")}${drop(0, 20.5, 2.1, "white")}${drop(0, 26.5, 2.1, "red")}
<circle r="10" fill="url(#d)" stroke="${OUTLINE}" stroke-width="2"/>
<circle r="6.4" fill="none" stroke="#8a4a1e" stroke-width=".9" opacity=".55"/>
<path d="M-6.6 -3.2 A7.4 7.4 0 0 1 .8 -7.3" fill="none" stroke="#f3c08a" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>`;

/** From the knee at 0,0 down to the ankle at (0, 32), with a peppermint for a knee. */
const SHIN_ART = `<defs>${BAR}</defs>
${cookie([capsule(0, 0, 0, 32, 5)], "url(#bar)", 2)}
${icingStrip(10.2, 4.4, 11.6)}
${drop(0, 13.4, 1.9, "green")}${drop(0, 18.6, 1.9, "pink")}
<circle r="8" fill="${ICING}" stroke="${OUTLINE}" stroke-width="1.8"/>
${[0, 60, 120, 180, 240, 300].map((turn) => `<path transform="rotate(${turn})" d="M0 0 Q3.5 -1.5 6.9 -1.2 A7 7 0 0 1 6.58 2.39 Q3.2 1.2 0 0Z" fill="#e23b4a"/>`).join("")}
<circle r="1.7" fill="#e23b4a"/>
<path d="M-5 -3.4 A6.1 6.1 0 0 1 -.8 -6" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".9"/>`;

/** A frosted cake with a bow, standing on the ground at 0,0; the ankle joins it at (0, -11). */
const FOOT_ART = `<rect x="-3.2" y="-21" width="6.4" height="10" rx="2" fill="#4a2e1c" stroke="#2a190e" stroke-width=".8"/>
<path d="M-16 0 L-13 -4.5 H13 L16 0 Q16 1.5 14 1.5 H-14 Q-16 1.5 -16 0Z" fill="#a85f2a" stroke="${OUTLINE}" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M-12.4 -4.5 H12.4" stroke="${ICING}" stroke-width="1.2" stroke-linecap="round"/>
<path d="M-11.5 -13 H11.5 V-5.5 Q11.5 -4 10 -4 H-10 Q-11.5 -4 -11.5 -5.5Z" fill="#5a2f1a" stroke="#2e170b" stroke-width="1.2"/>
${drips(-12.5, 12.5, -11.5, 6)}
${dome(-5, -14.3, "red")}${dome(4.5, -14.3, "green")}
<path d="M0 -6 L-4.4 -8.4 V-3.6Z M0 -6 L4.4 -8.4 V-3.6Z" fill="#e23b4a" stroke="#8f1c2a" stroke-width=".5" stroke-linejoin="round"/>
<circle cx="0" cy="-6" r="1.3" fill="#ff6b7a" stroke="#8f1c2a" stroke-width=".4"/>`;

// The legs on the far side of the walker are the same drawings, a shade darker.
const FAR_SHADE = `<filter id="far"><feColorMatrix type="matrix" values=".7 0 0 0 0 0 .68 0 0 0 0 0 .74 0 0 0 0 0 1 0"/></filter>`;

function walkerLeg(far: boolean): { thigh: Sprite; shin: Sprite; foot: Sprite } {
  const part = (box: Sprite["box"], art: string) => ({ box, svg: svg(box, far ? `${FAR_SHADE}<g filter="url(#far)">${art}</g>` : art) });
  return { thigh: part(THIGH_BOX, THIGH_ART), shin: part(SHIN_BOX, SHIN_ART), foot: part(FOOT_BOX, FOOT_ART) };
}

export const WALKER_LEGS = { near: walkerLeg(false), far: walkerLeg(true) };

const FIGHTER_BOX = { x: -60, y: -40, w: 121, h: 78 };

/** A wing cannon: a candy cane with its hook at the wing tip and a pink flash cone on the muzzle, at (49, y). */
const wingCannon = (y: number, hook: number) =>
  `<path d="M35 ${y} H-30 Q-36 ${y} -36 ${y + hook}" fill="none" stroke="#8f1c2a" stroke-width="4.2" stroke-linecap="round"/>
<path d="M35 ${y} H-30 Q-36 ${y} -36 ${y + hook}" fill="none" stroke="url(#cane)" stroke-width="3" stroke-linecap="round"/>
<rect x="34.6" y="${y - 2.8}" width="2.2" height="5.6" rx=".9" fill="${ICING}" stroke="#9aa3b2" stroke-width=".5"/>
<path d="M36.8 ${y - 2} L42.5 ${y - 0.7} V${y + 0.7} L36.8 ${y + 2}Z" fill="#f472b6" stroke="#be3d84" stroke-width=".4" opacity=".92"/>
<rect x="42.5" y="${y - 0.5}" width="6.5" height="1" rx=".5" fill="#fff" stroke="#b8bcc6" stroke-width=".3"/>`;

/** An engine along the body, centred on y: steel intake at the front, gold nozzle at the back. */
const engine = (y: number) =>
  `<rect x="-52" y="${y - 4}" width="14" height="8" rx="2" fill="url(#gold)" stroke="#7a5a10" stroke-width=".7"/>
<rect x="-49.6" y="${y - 4}" width="2.2" height="8" fill="#fff" opacity=".85"/><rect x="-45.2" y="${y - 4}" width="2.2" height="8" fill="#fff" opacity=".85"/>
<rect x="-40" y="${y - 5.5}" width="25" height="11" rx="3" fill="url(#red)" stroke="#7a1420" stroke-width="1"/>
<rect x="-33" y="${y - 5}" width="6" height="10" fill="${ICING}"/>
<path d="M-38 ${y - 3.4} H-17" stroke="#ff9aa5" stroke-width=".9" stroke-linecap="round" opacity=".8"/>
<rect x="-18.5" y="${y - 6.5}" width="7" height="13" rx="2.8" fill="url(#steel)" stroke="#4b5563" stroke-width=".8"/>
<ellipse cx="-12.6" cy="${y}" rx="1.3" ry="4.4" fill="#2b2f38"/>`;

/**
 * The candy-cane starfighter, seen from the side with its wings open. Faces right; the middle of its body is at 0,0.
 * Wing cannon muzzles at (49, -31) and (49, 29); the engines end at x -52, y -13 and 13.
 */
export const FIGHTER: Sprite = {
  box: FIGHTER_BOX,
  svg: svg(
    FIGHTER_BOX,
    `<defs>
<linearGradient id="red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f25a68"/><stop offset=".5" stop-color="#d7263d"/><stop offset="1" stop-color="#9c1629"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9f8ff"/><stop offset="1" stop-color="#5cc3f0"/></linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d365"/><stop offset="1" stop-color="#b9891a"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe4ec"/><stop offset="1" stop-color="#7d8794"/></linearGradient>
${CANE}
</defs>
<path d="M-35 -9 L-13 -9 L-17 -31 L-31 -31Z M-35 8 L-13 8 L-17 29 L-31 29Z" fill="${ICING}" stroke="#9aa3b2" stroke-width=".8" stroke-linejoin="round"/>
<path d="M-31.4 -13 L-15.6 -13 L-17.6 -25 L-30.4 -25Z M-31.4 12 L-15.6 12 L-17.6 23.5 L-30.4 23.5Z" fill="#d7263d"/>
${wingCannon(-31, 5.5)}${wingCannon(29, -5.5)}
<path d="M-43 -6.5 L-10 -8 L14 -6.5 L40 -3.6 Q55 -2.8 57.5 .4 Q55 3.6 40 4.2 L-10 7.5 L-43 6.5Z" fill="url(#red)" stroke="#7a1420" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M14 -6.3 L39.5 -3.5 L39.5 -2 L14 -3.6Z M-41 .6 L39.5 .4 L39.5 2 L-41 3Z" fill="${ICING}"/>
<path d="M40.5 -3.5 V4.1" stroke="#7a1420" stroke-width=".7"/>
<path d="M43 -2.2 Q50 -1.8 54 -.4" fill="none" stroke="#ff9aa5" stroke-width=".9" stroke-linecap="round"/>
<rect x="-44.5" y="-5" width="4.5" height="10" rx="1" fill="url(#steel)" stroke="#4b5563" stroke-width=".6"/>
<rect x="13" y="-6.9" width="3" height="1.6" fill="#e0b04a"/>
${engine(-13)}${engine(13)}
<circle cx="1" cy="-9.4" r="2.6" fill="#c47a3a" stroke="${OUTLINE}" stroke-width=".6"/>
<path d="M-1.7 -10.4 Q.8 -14.2 3.7 -10.6Z" fill="#e23b4a"/><path d="M-1.9 -10.3 H3.9" stroke="#fff" stroke-width="1" stroke-linecap="round"/>
<path d="M-8 -8 L-3 -14 L7 -13.6 L16 -6.4Z" fill="url(#glass)" opacity=".42"/>
<path d="M-8 -8 L-3 -14 L7 -13.6 L16 -6.4 M-3 -14 L-2.2 -7.8 M7 -13.6 L7.6 -7" fill="none" stroke="#f3f7fb" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"/>
<path d="M9.5 -11.4 L12.6 -8.6" stroke="#fff" stroke-width=".8" stroke-linecap="round" opacity=".85"/>
<rect x="-17.4" y="-9.2" width="7.6" height="1.8" rx=".5" fill="#cfd5df" stroke="#7d8794" stroke-width=".4"/>
<path d="M-17 -9.2 a3.4 3.8 0 0 1 6.8 0Z" fill="#2fb36b" stroke="#1d7a47" stroke-width=".7"/>
<circle cx="-12.4" cy="-10.9" r=".8" fill="#fff" opacity=".85"/><rect x="-15.6" y="-11.3" width="1.6" height="1.2" rx=".3" fill="#cfd5df"/>`,
    6
  ),
};

const CHASER_BOX = { x: -36, y: -30, w: 84, h: 60 };
const CHASER_WING = "M-22 -25 L16 -25 L26 -3.5 L26 3.5 L16 25 L-22 25 L-30 3.5 L-30 -3.5Z";

/**
 * A gingerbread fighter with two wing panels, seen from the side: the near panel hangs in front of its
 * round cockpit. Faces right; the middle of the panel is at 0,0. Cannon muzzle at (43, 9.8); the engines
 * glow from behind the panel at (-31, 0).
 */
export const CHASER: Sprite = {
  box: CHASER_BOX,
  svg: svg(
    CHASER_BOX,
    `<defs>${dough("d", 23, -3, 15)}
<linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9652f"/><stop offset=".5" stop-color="#9a4f24"/><stop offset="1" stop-color="#7d3d1a"/></linearGradient>
<radialGradient id="window" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ff9aa5"/><stop offset=".6" stop-color="#e11d48"/><stop offset="1" stop-color="#9f1239"/></radialGradient>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
</defs>
<rect x="33" y="6.2" width="8" height="1.5" rx=".7" fill="${ICING_SHADE}" stroke="#9aa3b2" stroke-width=".4"/>
<rect x="33" y="9" width="10" height="1.7" rx=".8" fill="${ICING}" stroke="#9aa3b2" stroke-width=".4"/>
${cookie([circle(26, 0, 12)], "url(#d)", 2)}
<path d="M15.2 -5 A12 12 0 0 1 36.8 -5 Q26 -9 15.2 -5Z" fill="${ICING}" stroke="${ICING_SHADE}" stroke-width=".5"/>
<ellipse cx="37.6" cy=".5" rx="5.4" ry="10.6" fill="#ff2d4a" opacity=".45" filter="url(#glow)"/>
<ellipse cx="37.4" cy=".5" rx="3.3" ry="8.6" fill="url(#window)" stroke="#c3c9d4" stroke-width="1.1"/>
<path d="M37.4 -8 V9 M34.4 -3 H40.4 M34.4 4 H40.4" stroke="#c3c9d4" stroke-width=".6"/>
<path d="${CHASER_WING}" fill="none" stroke="${OUTLINE}" stroke-width="5.4" stroke-linejoin="round"/>
<path d="${CHASER_WING}" fill="url(#panel)" stroke="${ICING}" stroke-width="3.4" stroke-linejoin="round"/>
<path d="M-2 0 L-22 -25 M-2 0 L16 -25 M-2 0 L-22 25 M-2 0 L16 25" stroke="#5a2d0f" stroke-width=".7" opacity=".4"/>
<rect x="-28.5" y="-3.2" width="53" height="6.4" fill="${ICING}"/>
<path d="M-28 -3.2 H24.4 M-28 3.2 H24.4" stroke="${ICING_SHADE}" stroke-width=".5"/>
<circle cx="-2" cy="0" r="5.2" fill="#7a3d1a" stroke="${ICING}" stroke-width="1.6"/><circle cx="-3.4" cy="-1.5" r="1.2" fill="#b9652f" opacity=".8"/>
<path d="M5 -23.2 a3.3 3.3 0 0 0 0 6.6 a3.3 3.3 0 0 0 0 6.6 a3.3 3.3 0 0 0 0 6.4" fill="none" stroke="${ICING}" stroke-width="2.3" stroke-linecap="round"/>
<path d="M-25 9.5 C-21 4 -16 15 -11 10.5 S-3 5.5 2 11 S11 15.5 19.5 8.5" fill="none" stroke="${ICING}" stroke-width="2.3" stroke-linecap="round"/>
${drop(-17, -19.5, 2.3, "red")}${drop(-11, -13, 2.3, "orange")}${drop(-3, -18.5, 2.3, "green")}${drop(-23, -8.5, 2.3, "blue")}${drop(-12, -7.2, 2.3, "yellow")}${drop(-2.5, -9.6, 2.3, "lilac")}
${drop(12, -17.5, 2.3, "orange")}${drop(17.5, -9, 2.3, "blue")}${drop(10.5, -8.5, 2.3, "yellow")}
${drop(-18, 19, 2.3, "blue")}${drop(-6, 20, 2.3, "yellow")}${drop(6, 19.5, 2.3, "green")}${drop(14, 19, 2.3, "red")}`,
    6
  ),
};

const BEAR_BOX = { x: -17, y: -40, w: 32, h: 42 };
const HOOD = `fill="#c0562b" stroke="#7a2f12" stroke-width=".8" stroke-linejoin="round"`;

/** A small hooded gingerbread bear with a spear, one paw up to throw. Faces left; the throwing paw is at (-12, -22). */
export const BEAR: Sprite = {
  box: BEAR_BOX,
  svg: svg(
    BEAR_BOX,
    `<defs><radialGradient id="fur" gradientUnits="userSpaceOnUse" cx="-1" cy="-17" r="22"><stop offset="0" stop-color="#b8793f"/><stop offset=".6" stop-color="#96592a"/><stop offset="1" stop-color="#6f3d18"/></radialGradient></defs>
<path d="M9.6 1 V-31" stroke="#5a3a1c" stroke-width="1.5" stroke-linecap="round"/>
<path d="M9.6 -38.5 L12 -31.5 H7.2Z" fill="#e9e2d0" stroke="#9a917c" stroke-width=".6" stroke-linejoin="round"/>
<path d="M8 -31 H11.2" stroke="#e23b4a" stroke-width="1.3" stroke-linecap="round"/>
${cookie([capsule(-3.4, -4, -3.6, -1.2, 2.6), capsule(3.4, -4, 3.6, -1.2, 2.6), "M-7.5 -9 a7.5 8 0 1 0 15 0 a7.5 8 0 1 0 -15 0Z", circle(0, -20, 8.2)], "url(#fur)", 1.8)}
<ellipse cx="-1" cy="-7.4" rx="4" ry="4.4" fill="#c98e52" opacity=".7"/>
<path d="M-8.2 -14.6 Q0 -11 8.2 -14.6 L9.2 -9.4 Q0 -6 -9.2 -9.4Z" ${HOOD}/>
<path d="M-7.8 -10.5 Q0 -7.4 7.8 -10.5" fill="none" stroke="${ICING}" stroke-width=".7" stroke-dasharray="1.4 1.4"/>
<path d="M-8.9 -17.5 Q-10 -29.8 0 -29.8 Q10 -29.8 8.9 -17.5 Q7 -24.2 0 -24.6 Q-7 -24.2 -8.9 -17.5Z" ${HOOD}/>
${cookie([circle(-6.4, -27.4, 3.3), circle(6.4, -27.4, 3.3)], "url(#fur)", 1.6)}
<circle cx="-6.4" cy="-27.4" r="1.5" fill="#dcae74"/><circle cx="6.4" cy="-27.4" r="1.5" fill="#dcae74"/>
${cookie([capsule(-6, -12.5, -11, -19.5, 2.5), capsule(6, -12, 9, -8.5, 2.5)], "url(#fur)", 1.6)}
<ellipse cx="-2.4" cy="-17.6" rx="4.2" ry="3.3" fill="#dcae74"/>
<ellipse cx="-4" cy="-18.9" rx="1.3" ry="1" fill="#2b1a10"/>
<path d="M-4 -17.8 Q-3.6 -15.9 -1.6 -16.2" fill="none" stroke="#2b1a10" stroke-width=".6" stroke-linecap="round"/>
<circle cx="-5" cy="-21.7" r="1.05" fill="#2b1a10"/><circle cx=".7" cy="-21.9" r="1.05" fill="#2b1a10"/>
<circle cx="-5.3" cy="-22" r=".35" fill="#fff"/><circle cx=".4" cy="-22.2" r=".35" fill="#fff"/>`,
    6
  ),
};

export function loadSprite(sprite: Sprite, onLoad: () => void): HTMLImageElement {
  const image = new Image();
  image.onload = onLoad;
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sprite.svg)}`;
  return image;
}
