// The basic phone alphabet (GSM 03.38). A USSD screen holds 160 of these.
// Anything outside it (the naira sign, tone marks, emoji) breaks the screen.

const BASIC =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?" +
  "¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
// Extension characters exist but take two slots each.
const EXTENSION = "^{}\\[~]|€\f";

const BASIC_SET = new Set(Array.from(BASIC));
const EXTENSION_SET = new Set(Array.from(EXTENSION));

const SWAPS: [RegExp, string][] = [
  [/₦/g, "N"],
  [/[‘’‚‛′`´]/g, "'"],
  [/[“”„‟″«»]/g, '"'],
  [/[‐‑‒–—―−]/g, "-"],
  [/…/g, "..."],
  [/[\u00A0\u2000-\u200B\u202F\u205F\u3000\t]/g, " "],
  [/\r\n?/g, "\n"],
];

/** Rewrite text into plain phone characters: N for naira, no tone marks, no emoji. */
export function toPhoneText(s: string): string {
  let out = s;
  for (const [pattern, replacement] of SWAPS) out = out.replace(pattern, replacement);
  // Split letters from their dots and tone marks, then drop the marks.
  out = out.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  out = Array.from(out)
    .filter((ch) => BASIC_SET.has(ch) || EXTENSION_SET.has(ch))
    .join("");
  out = out
    .split("\n")
    .map((line) => line.replace(/ {2,}/g, " ").trim())
    .join("\n");
  return out.trim();
}

/** Slots the text takes on a phone screen: extension characters count twice. */
export function gsm7Length(s: string): number {
  let n = 0;
  for (const ch of s) n += EXTENSION_SET.has(ch) ? 2 : 1;
  return n;
}

/** True when every character is in the basic phone alphabet or its extension. */
export function isGsm7(s: string): boolean {
  for (const ch of s) {
    if (!BASIC_SET.has(ch) && !EXTENSION_SET.has(ch)) return false;
  }
  return true;
}
