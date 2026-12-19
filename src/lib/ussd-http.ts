// The web edge of the help line. Africa's Talking POSTs a form; we answer with one
// plain-text screen. Whatever breaks behind it (the store, the model, a hang), the
// caller still gets a real screen before the network's 10-second limit, never the
// network's own "technical problems" message.

import { timingSafeEqual } from "node:crypto";
import { FIXED_SCREENS } from "./screens";
import { handleUssd, type UssdDeps } from "./ussd";

/** After the 7.5 s holding screen, and still inside Africa's Talking's ~10 s. */
export const HARD_LIMIT_MS = 9_000;
/** A whole session's typed text never gets near this. Longer is not a phone. */
export const MAX_TEXT_CHARS = 2_000;

export type UssdHttpOptions = {
  /** The secret part of the callback URL, as received. */
  token?: string;
  /** The secret the callback URL must carry. Unset only in local development. */
  expectedToken?: string;
  deps: UssdDeps;
  hardLimitMs?: number;
  log?: (entry: Record<string, unknown>) => void;
};

export function plainText(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

export function tokenMatches(given: string | undefined, expected: string | undefined): boolean {
  if (!expected) return true;
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function respondToUssd(request: Request, opts: UssdHttpOptions): Promise<Response> {
  const started = Date.now();
  const log = opts.log ?? (() => {});
  if (!tokenMatches(opts.token, opts.expectedToken)) return plainText("END This line is not available.", 403);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return plainText("END Bad request.", 400);
  }
  const field = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value : "";
  };
  const sessionId = field("sessionId");
  const phoneNumber = field("phoneNumber");
  const serviceCode = field("serviceCode");
  const text = field("text");
  if (!sessionId || !phoneNumber) return plainText("END Bad request.", 400);
  if (text.length > MAX_TEXT_CHARS) return plainText(FIXED_SCREENS.ended);

  let timer: ReturnType<typeof setTimeout> | undefined;
  const hardStop = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), opts.hardLimitMs ?? HARD_LIMIT_MS);
  });
  try {
    const outcome = await Promise.race([handleUssd({ sessionId, serviceCode, phoneNumber, text }, opts.deps), hardStop]);
    if (outcome === "timeout") {
      log({ kind: "fallback", reason: "hard limit", ms: Date.now() - started });
      return plainText(FIXED_SCREENS.fallback);
    }
    log({ kind: outcome.kind, ms: Date.now() - started, outcome: outcome.turn?.outcome, reason: outcome.turn?.reason });
    return plainText(outcome.reply);
  } catch (error) {
    log({ kind: "fallback", reason: error instanceof Error ? error.message : String(error), ms: Date.now() - started });
    return plainText(FIXED_SCREENS.fallback);
  } finally {
    clearTimeout(timer);
  }
}
