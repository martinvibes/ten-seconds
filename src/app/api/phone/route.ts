// The website's phone. Same USSD logic as the Africa's Talking callback, plus a
// live stream of each step. Open to the Ten Seconds website only, rate-limited.

import { after } from "next/server";
import { makeRunTurn } from "../../../lib/runtime";
import { storeFromEnv } from "../../../lib/store";
import type { RunTurn } from "../../../lib/ussd";
import { respondToWebPhone } from "../../../lib/web-phone";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ORIGINS = (
  process.env.WEB_ORIGINS ??
  "https://ten-seconds.vercy.fun,https://ten-seconds-theta.vercel.app,http://localhost:3000,http://localhost:3123"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const log = (entry: Record<string, unknown>) => console.log(JSON.stringify(entry));

function handle(request: Request) {
  return respondToWebPhone(request, {
    store: storeFromEnv(),
    makeRunTurn: (onStep): RunTurn => {
      const run = makeRunTurn({ apiKey: process.env.FIREWORKS_API_KEY ?? "", onStep });
      return async (args) => {
        const turn = await run(args);
        log({
          at: "turn",
          channel: "web",
          outcome: turn.outcome,
          reason: turn.reason,
          totalMs: turn.totalMs,
          calls: turn.calls.map((c) => ({ served: c.servedModel, ttftMs: c.ttftMs, totalMs: c.totalMs })),
        });
        return turn;
      };
    },
    waitUntil: (job) => after(() => job.then(() => undefined, () => undefined)),
    allowedOrigins: ORIGINS,
  });
}

export const POST = handle;
export const OPTIONS = handle;
