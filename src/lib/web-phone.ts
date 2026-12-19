// The phone on the website. It runs the very same USSD logic as Africa's
// Talking's callback, so what a visitor sees in the browser is what a caller
// sees on a button phone. It also streams each step as it happens, one JSON
// object per line, so the page can show the work behind the answer.

import type { Step } from "./engine";
import { FIXED_SCREENS } from "./screens";
import type { Store } from "./store";
import { handleUssd, type RunTurn, type UssdOutcome } from "./ussd";
import { HARD_LIMIT_MS, MAX_TEXT_CHARS } from "./ussd-http";

import { DEMO_CALLERS } from "./demo-callers";

export { DEMO_CALLERS };

export type PhoneEvent =
  | { type: "step"; step: Step }
  | { type: "screen"; reply: string; kind: UssdOutcome["kind"]; elapsedMs: number };

export type WebPhoneOptions = {
  store: Store;
  /** Builds the model runner for one request, reporting each step to that request. */
  makeRunTurn: (onStep: (step: Step) => void) => RunTurn;
  waitUntil: (job: Promise<unknown>) => void;
  /** Websites allowed to call from a browser. */
  allowedOrigins: string[];
  perIpPer10Min?: number;
  perDay?: number;
  holdAfterMs?: number;
  pollEveryMs?: number;
  hardLimitMs?: number;
  now?: () => Date;
  /**
   * The left phone of the race: the same model at normal speed, with no holding
   * screen. The request waits for the answer, so the page can show when it came
   * back, after the network would have given up.
   */
  normalSpeed?: {
    makeRunTurn: (onStep: (step: Step) => void) => RunTurn;
    /** How long one request waits for the model. */
    waitMs: number;
    perIpPer10Min?: number;
    perDay?: number;
  };
};

const TEN_MINUTES = 600;
const ONE_DAY = 86_400;
const SESSION_ID = /^web-[A-Za-z0-9-]{8,64}$/;
const CALLER_PHONES: ReadonlySet<string> = new Set(DEMO_CALLERS.map((c) => c.phone));

function corsHeaders(origin: string | null, allowed: string[]): Record<string, string> {
  const headers: Record<string, string> = { vary: "Origin" };
  if (origin && allowed.includes(origin)) {
    headers["access-control-allow-origin"] = origin;
    headers["access-control-allow-methods"] = "POST, OPTIONS";
    headers["access-control-allow-headers"] = "content-type";
    headers["access-control-max-age"] = "86400";
  }
  return headers;
}

function json(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

/** A soft counter: good enough to stop one visitor from draining the demo's model budget. */
async function bump(store: Store, key: string, ttlSeconds: number): Promise<number> {
  const count = ((await store.get<number>(key)) ?? 0) + 1;
  await store.set(key, count, ttlSeconds);
  return count;
}

export async function respondToWebPhone(request: Request, opts: WebPhoneOptions): Promise<Response> {
  const origin = request.headers.get("origin");
  const cors = corsHeaders(origin, opts.allowedOrigins);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (origin && !opts.allowedOrigins.includes(origin)) {
    return json({ error: "This phone only answers the Ten Seconds website." }, 403, cors);
  }

  let body: { sessionId?: unknown; phoneNumber?: unknown; text?: unknown; speed?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ error: "Send JSON with sessionId, phoneNumber and text." }, 400, cors);
  }
  const { sessionId, phoneNumber, text, speed } = body ?? {};
  if (speed !== undefined && speed !== "normal") {
    return json({ error: 'speed must be "normal", or left out for Ten Seconds on Ultra-fast.' }, 400, cors);
  }
  const normal = speed === "normal" ? opts.normalSpeed : undefined;
  if (speed === "normal" && !normal) {
    return json({ error: "This server does not run the normal-speed phone." }, 400, cors);
  }
  if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) {
    return json({ error: "sessionId must look like web-<8 to 64 letters, digits or dashes>." }, 400, cors);
  }
  if (typeof phoneNumber !== "string" || !CALLER_PHONES.has(phoneNumber)) {
    return json({ error: "Pick one of the demo's made-up callers." }, 400, cors);
  }
  if (typeof text !== "string" || text.length > MAX_TEXT_CHARS) {
    return json({ error: `text must be a string of at most ${MAX_TEXT_CHARS} characters.` }, 400, cors);
  }

  const now = opts.now?.() ?? new Date();
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  const bucket = Math.floor(now.getTime() / (TEN_MINUTES * 1000));
  const perIp = await bump(opts.store, `web:ip:${ip}:${bucket}`, TEN_MINUTES);
  if (perIp > (opts.perIpPer10Min ?? 40)) {
    return json({ error: "Too many tries from this connection. Wait 10 minutes and try again." }, 429, cors);
  }
  const perDay = await bump(opts.store, `web:day:${now.toISOString().slice(0, 10)}`, ONE_DAY);
  if (perDay > (opts.perDay ?? 3000)) {
    return json({ error: "The demo has reached today's limit. Try again tomorrow, or watch the recorded calls." }, 429, cors);
  }
  if (normal) {
    const raceIp = await bump(opts.store, `web:normal:ip:${ip}:${bucket}`, TEN_MINUTES);
    if (raceIp > (normal.perIpPer10Min ?? 4)) {
      return json({ error: "That is the most races one connection can run in 10 minutes. The recorded race shows the real thing." }, 429, cors);
    }
    const raceDay = await bump(opts.store, `web:normal:day:${now.toISOString().slice(0, 10)}`, ONE_DAY);
    if (raceDay > (normal.perDay ?? 300)) {
      return json({ error: "The race has reached today's limit. The recorded race shows the real thing." }, 429, cors);
    }
  }

  const encoder = new TextEncoder();
  let open = true;
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
    cancel() {
      open = false;
    },
  });
  const send = (event: PhoneEvent) => {
    if (open) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
  };
  const finish = (reply: string, kind: UssdOutcome["kind"], elapsedMs: number) => {
    send({ type: "screen", reply, kind, elapsedMs });
    if (open) {
      open = false;
      controller.close();
    }
  };

  const started = Date.now();
  const onStep = (step: Step) => send({ type: "step", step });
  const deps = {
    store: opts.store,
    runTurn: normal ? normal.makeRunTurn(onStep) : opts.makeRunTurn(onStep),
    waitUntil: opts.waitUntil,
    // The normal-speed phone has no holding screen: it waits for the answer.
    holdAfterMs: normal ? normal.waitMs : opts.holdAfterMs,
    pollEveryMs: opts.pollEveryMs,
    now: opts.now,
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hardStop = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), normal ? normal.waitMs + 2_000 : (opts.hardLimitMs ?? HARD_LIMIT_MS));
  });
  const work = Promise.race([
    handleUssd({ sessionId, serviceCode: "web", phoneNumber, text }, deps),
    hardStop,
  ])
    .then((outcome) => {
      if (outcome === "timeout") finish(FIXED_SCREENS.fallback, "fallback", Date.now() - started);
      else finish(outcome.reply, outcome.kind, outcome.elapsedMs);
    })
    .catch(() => finish(FIXED_SCREENS.fallback, "fallback", Date.now() - started))
    .finally(() => clearTimeout(timer));
  opts.waitUntil(work);

  return new Response(stream, {
    headers: {
      ...cors,
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
      "x-accel-buffering": "no",
    },
  });
}
