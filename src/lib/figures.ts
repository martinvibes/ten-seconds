// Find the figures on a screen (amounts, times, phone numbers, references) and
// check each one appears in the evidence: tool results, the handbook, or the
// customer's own words. A figure with no source is made up.

export type Figures = { amounts: number[]; times: string[]; phones: string[]; refs: string[] };

type Found = { kind: keyof Figures; raw: string; key: string; index: number };

const REF = /\b[A-Z]{1,2}-\d{4}\b/g;
const PHONE = /(?:\+?234[ -]?|(?<![\d])0)\d{3}[ -]?\d{3}[ -]?\d{4}(?!\d)/g;
const TIME = /(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g;
const AMOUNT = /(?<![A-Za-z0-9.,])(?:(N|₦)\s?)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(\s?[kK](?![A-Za-z]))?/g;

function scan(text: string): Found[] {
  const found: Found[] = [];
  let masked = text;
  const take = (re: RegExp, kind: keyof Figures, key: (m: RegExpExecArray) => string) => {
    for (const m of masked.matchAll(re)) {
      found.push({ kind, raw: m[0], key: key(m), index: m.index ?? 0 });
    }
    // Blank out what was taken, keeping positions, so it is not read again as an amount.
    masked = masked.replace(re, (m) => " ".repeat(m.length));
  };

  take(REF, "refs", (m) => m[0]);
  take(PHONE, "phones", (m) => {
    const digits = m[0].replace(/\D/g, "");
    return digits.startsWith("234") ? `0${digits.slice(3)}` : digits;
  });
  take(TIME, "times", (m) => `${m[1].padStart(2, "0")}:${m[2]}`);

  for (const m of masked.matchAll(AMOUNT)) {
    const [, naira, digits, k] = m;
    let value = Number(digits.replace(/,/g, ""));
    if (k) value *= 1000;
    // Small bare numbers are menu choices or hours, not money.
    if (!naira && !k && !digits.includes(",") && value < 100) continue;
    found.push({ kind: "amounts", raw: m[0].trim(), key: String(Math.round(value)), index: m.index ?? 0 });
  }
  return found.sort((a, b) => a.index - b.index);
}

export function extractFigures(text: string): Figures {
  const out: Figures = { amounts: [], times: [], phones: [], refs: [] };
  for (const f of scan(text)) {
    if (f.kind === "amounts") out.amounts.push(Number(f.key));
    else out[f.kind].push(f.key);
  }
  return out;
}

/** The figures in `reply` that appear nowhere in the evidence, as written in the reply. */
export function unsupportedFigures(reply: string, evidence: string[]): string[] {
  const known = new Set<string>();
  for (const text of evidence) for (const f of scan(text)) known.add(`${f.kind}:${f.key}`);
  return scan(reply)
    .filter((f) => !known.has(`${f.kind}:${f.key}`))
    .map((f) => f.raw);
}
