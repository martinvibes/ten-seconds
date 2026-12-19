// Checks on every screen the model writes, before the caller sees it.
// The handbook asks the model to keep these rules; this code makes sure.

import { unsupportedFigures } from "./figures";
import { gsm7Length } from "./gsm7";

export const SCREEN_LIMIT = 160;

export type Problem = { rule: "length" | "secret" | "refund" | "figures"; detail: string };

const SECRET = /\b(pin|bvn|otp|one[- ]time (?:pass)?code|code|password|card number|card details)\b/i;
const ASK = /\b(send|give|enter|type|share|tell|provide|confirm|input|reply with)\b/i;
const NEGATION = /\b(never|not|don't|dont|no one|nobody|avoid)\b/i;
// "not a refund", "no refund", "cannot refund": the negation sits just before the word.
const REFUND_NEGATION = /\b(not|no|never|cannot|can't|cant|isn't|won't)\b(?:\W+\w+){0,2}?\W+refund/i;

/** Split a screen into sentences. "A. Bello" is a name, not two sentences. */
function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])(?<!\b[A-Z]\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** True when a sentence asks the caller for a PIN, code, password, BVN or card number. */
export function asksForSecret(body: string): boolean {
  return body
    .split(/(?<=[.!?\n])\s*/)
    .some((sentence) => SECRET.test(sentence) && ASK.test(sentence) && !NEGATION.test(sentence));
}

/** True when a sentence mentions a refund without saying it is not one. */
export function promisesRefund(body: string): boolean {
  return sentences(body).some((s) => /\brefund/i.test(s) && !REFUND_NEGATION.test(s));
}

/** Every rule the screen breaks. `evidence` is what figures may come from. */
export function checkScreen(body: string, evidence: string[]): Problem[] {
  const problems: Problem[] = [];
  const length = gsm7Length(body);
  if (length > SCREEN_LIMIT) problems.push({ rule: "length", detail: `${length} characters` });
  if (asksForSecret(body)) problems.push({ rule: "secret", detail: "asks for a PIN or code" });
  if (promisesRefund(body)) problems.push({ rule: "refund", detail: "promises a refund" });
  const madeUp = unsupportedFigures(body, evidence);
  if (madeUp.length) problems.push({ rule: "figures", detail: madeUp.join(", ") });
  return problems;
}

/**
 * Shorten a final screen by dropping whole sentences from the end, never the
 * first sentence (it carries the main fact) and never one that holds a `keep`
 * string, such as a reference. Null when it cannot fit.
 */
export function trimToScreen(body: string, keep: string[], limit = SCREEN_LIMIT): string | null {
  const parts = sentences(body);
  const must = parts.map((s, i) => i === 0 || keep.some((k) => s.includes(k)));
  const chosen = parts.map((_, i) => must[i]);
  const join = () => parts.filter((_, i) => chosen[i]).join(" ");
  if (gsm7Length(join()) > limit) return null;
  for (let i = 0; i < parts.length; i++) {
    if (chosen[i]) continue;
    chosen[i] = true;
    if (gsm7Length(join()) > limit) chosen[i] = false;
  }
  return join();
}

const FIX: Record<Problem["rule"], (detail: string) => string> = {
  length: (d) => `It is ${d}. A screen holds at most ${SCREEN_LIMIT} characters after CON or END. Make it shorter.`,
  secret: () => "It asks for a PIN or code. Never ask for a PIN, BVN, one-time code, password or card number.",
  refund: () => "It promises a refund. Never promise a refund. A reversal is not a refund.",
  figures: (d) =>
    `It has figures that appear in no tool result: ${d}. Copy every amount, time, phone number and reference exactly from the tool results.`,
};

/** The note that asks the model to rewrite a screen. It is not shown to the caller. */
export function repairNote(problems: Problem[]): string {
  return [
    "DemoPay check, not from the caller: your reply broke these rules.",
    ...problems.map((p) => `- ${FIX[p.rule](p.detail)}`),
    "Write the reply again. Start with CON or END, keep the same meaning, and do not call any tool.",
  ].join("\n");
}
