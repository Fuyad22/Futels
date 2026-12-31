// Made by brand/scripts/trim_fonts.py. The files the first screen needs, for the pages to ask for early.
// Which Bangla file a screen uses is decided in the same way in src/app/fonts.css.
export const TEXT_FONT = "/fonts/google-sans.7f12c45d.woff2";
export const HEADING_FONT = "/fonts/google-sans-flex.01389f0c.woff2";
export const WORD_FONT = "/fonts/tiro-bangla-few.20c1f988.woff2"; // বাংলা in the menu of English pages, and ৳
export const BANGLA_FONTS = [
  { href: "/fonts/tiro-bangla-phone.90ee7d48.woff2", media: "(min-resolution: 2dppx) or (-webkit-min-device-pixel-ratio: 2) or ((pointer: coarse) and (min-resolution: 1.5dppx))" },
  { href: "/fonts/tiro-bangla.c7e5fe79.woff2", media: "(max-resolution: 1.49dppx) or ((pointer: fine) and (max-resolution: 1.99dppx))" },
];
