// The website's phone. Same USSD logic as the Africa's Talking callback, plus a
// live stream of each step. Open to the Ten Seconds website only, rate-limited.

import { after } from "next/server";
import type { Step } from "../../../lib/engine";
import { MODELS, makeRunTurn } from "../../../lib/runtime";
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

/** The race's left phone waits this long for the normal-speed model, inside Vercel's 60 s. */
const NORMAL_WAIT_MS = 52_000;

function logged(lane: "ultrafast" | "normal", model: string, deadlineMs?: number) {
  return (onStep: (step: Step) => void): RunTurn => {
    const run = makeRunTurn({ apiKey: process.env.FIREWORKS_API_KEY ?? "", model, deadlineMs, onStep });
    return async (args) => {
      const turn = await run(args);
      log({
        at: "turn",
        channel: "web",
        lane,
        outcome: turn.outcome,
        reason: turn.reason,
        totalMs: turn.totalMs,
        calls: turn.calls.map((c) => ({ served: c.servedModel, ttftMs: c.ttftMs, totalMs: c.totalMs })),
      });
      return turn;
    };
  };
}

function handle(request: Request) {
  return respondToWebPhone(request, {
    store: storeFromEnv(),
    makeRunTurn: logged("ultrafast", MODELS.thinker),
    normalSpeed: {
      makeRunTurn: logged("normal", MODELS.normalSpeed, NORMAL_WAIT_MS - 2_000),
      waitMs: NORMAL_WAIT_MS,
    },
    waitUntil: (job) => after(() => job.then(() => undefined, () => undefined)),
    allowedOrigins: ORIGINS,
  });
}

export const POST = handle;
export const OPTIONS = handle;
