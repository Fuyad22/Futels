// Icons for the apps on the Upcoming page, in the same style as make_icons.py (coloured symbol on white,
// light / mid / dark shades of one hue). Run: node brand/app-icons/make_upcoming_icons.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public/icons/products");

const TONES = {
  gold: ["#FCDD93", "#F2B33D", "#D17F12"],
  orange: ["#FFC8B4", "#FF7A4D", "#D9431E"],
  ink: ["#8A8A94", "#3A3A42", "#121214"],
  blue: ["#B0D0FF", "#4A93FF", "#1D56C9"],
  rose: ["#FFC2CF", "#E8577A", "#B32650"],
};

const lighten = (hex, f) => {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).map((c) => Math.round(c + (255 - c) * f));
  return "#" + v.map((c) => c.toString(16).padStart(2, "0").toUpperCase()).join("");
};

function icon(name, tone, glyph) {
  const [L, M, D] = TONES[tone];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F3F3F5"/></linearGradient>
<linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lighten(L, 0.25)}"/><stop offset="1" stop-color="${L}"/></linearGradient>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lighten(M, 0.18)}"/><stop offset="1" stop-color="${M}"/></linearGradient>
<linearGradient id="d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lighten(D, 0.16)}"/><stop offset="1" stop-color="${D}"/></linearGradient>
<linearGradient id="md" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${M}"/><stop offset="1" stop-color="${D}"/></linearGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.8" flood-color="${D}" flood-opacity=".38"/></filter>
</defs>
<rect width="100" height="100" fill="url(#bg)"/>
${glyph}
</svg>
`;
  writeFileSync(path.join(OUT, `futels-${name}.svg`), svg);
}

const SH = 'filter="url(#sh)"';

// Vault: a safe with a dial (the Windows app's own icon).
icon(
  "vault",
  "blue",
  `<rect x="25" y="76" width="12" height="9" rx="3" fill="url(#l)"/><rect x="63" y="76" width="12" height="9" rx="3" fill="url(#l)"/>
<rect x="17" y="17" width="66" height="63" rx="14" fill="url(#md)" ${SH}/>
<circle cx="50" cy="48.5" r="15" fill="none" stroke="url(#l)" stroke-width="7"/>
<circle cx="50" cy="48.5" r="5" fill="#fff"/>
<rect x="47.5" y="27" width="5" height="9" rx="2.5" fill="#fff"/>`,
);

// Shop: a sales receipt and a coin (billing and stock, Finance's gold).
icon(
  "shop",
  "gold",
  `<path d="M22 20 C22 17.8 23.8 16 26 16 H66 C68.2 16 70 17.8 70 20 V84 L63 79.5 L56 84 L49 79.5 L42 84 L35 79.5 L28 84 L22 80 Z" fill="url(#md)" ${SH}/>
<rect x="31" y="29" width="30" height="6" rx="3" fill="#fff"/>
<rect x="31" y="42" width="22" height="6" rx="3" fill="#fff" opacity=".85"/>
<rect x="31" y="55" width="16" height="6" rx="3" fill="#fff" opacity=".7"/>
<circle cx="69" cy="66" r="15" fill="url(#l)"/>
<circle cx="69" cy="66" r="7" fill="none" stroke="#fff" stroke-width="3.5"/>`,
);

// Clinic: a medical cross, light bar behind a dark one.
icon(
  "clinic",
  "rose",
  `<rect x="17" y="39" width="66" height="22" rx="8" fill="url(#l)"/>
<rect x="39" y="17" width="22" height="66" rx="8" fill="url(#md)" ${SH}/>`,
);

// CMS: a web page with a heading, a picture and text lines (Web's orange).
icon(
  "cms",
  "orange",
  `<rect x="17" y="19" width="66" height="62" rx="12" fill="url(#md)" ${SH}/>
<rect x="28" y="31" width="44" height="7" rx="3.5" fill="#fff"/>
<rect x="28" y="46" width="19" height="23" rx="5" fill="url(#l)"/>
<rect x="53" y="47" width="19" height="6" rx="3" fill="#fff"/>
<rect x="53" y="60" width="13" height="6" rx="3" fill="#fff" opacity=".8"/>`,
);

// API Studio: request braces (Developer's ink).
icon(
  "api-studio",
  "ink",
  `<path d="M41 20 C33 20 32 26 32 33 C32 41 29 46 22 50 C29 54 32 59 32 67 C32 74 33 80 41 80" fill="none" stroke="url(#l)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M59 20 C67 20 68 26 68 33 C68 41 71 46 78 50 C71 54 68 59 68 67 C68 74 67 80 59 80" fill="none" stroke="url(#md)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" ${SH}/>
<circle cx="50" cy="50" r="6" fill="url(#m)"/>`,
);

// Data Studio: a database (Developer's ink).
icon(
  "data-studio",
  "ink",
  `<g ${SH}><path d="M23 30 V70 C23 76 35 81 50 81 C65 81 77 76 77 70 V30 Z" fill="url(#md)"/></g>
<ellipse cx="50" cy="30" rx="27" ry="10" fill="url(#l)"/>
<path d="M23 45 C23 51 35 56 50 56 C65 56 77 51 77 45" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>
<path d="M23 59 C23 65 35 70 50 70 C65 70 77 65 77 59" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>`,
);

console.log("written to", OUT);
