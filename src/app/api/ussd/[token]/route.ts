// Africa's Talking calls this URL for every screen of a USSD session.
// The last part of the URL is a secret, so only our channel can spend model calls.

import { after } from "next/server";
import { makeRunTurn } from "../../../../lib/runtime";
import { storeFromEnv } from "../../../../lib/store";
import type { RunTurn } from "../../../../lib/ussd";
import { plainText, respondToUssd, tokenMatches } from "../../../../lib/ussd-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Context = { params: Promise<{ token: string }> };

function notSetUp(): boolean {
  // Fail closed on any production host: without the secret, nobody may spend model calls.
  return process.env.NODE_ENV === "production" && !process.env.USSD_CALLBACK_TOKEN;
}

const log = (entry: Record<string, unknown>) => console.log(JSON.stringify(entry));

// Every finished turn is logged with its measured model times, even when the
// caller already got the holding screen and the turn ended in the background.
const modelTurn = (): RunTurn => {
  const run = makeRunTurn({ apiKey: process.env.FIREWORKS_API_KEY ?? "" });
  return async (args) => {
    const turn = await run(args);
    log({
      at: "turn",
      outcome: turn.outcome,
      reason: turn.reason,
      totalMs: turn.totalMs,
      calls: turn.calls.map((c) => ({ served: c.servedModel, ttftMs: c.ttftMs, totalMs: c.totalMs })),
    });
    return turn;
  };
};

export async function POST(request: Request, context: Context) {
  if (notSetUp()) return plainText("END This line is not set up yet.", 503);
  const { token } = await context.params;
  return respondToUssd(request, {
    token,
    expectedToken: process.env.USSD_CALLBACK_TOKEN,
    deps: {
      store: storeFromEnv(),
      runTurn: modelTurn(),
      // Keep the model working after a holding screen has been sent.
      waitUntil: (job) => after(() => job.then(() => undefined, () => undefined)),
    },
    log: (entry) => log({ at: "ussd", ...entry }),
  });
}

export async function GET(_request: Request, context: Context) {
  const { token } = await context.params;
  if (notSetUp() || !tokenMatches(token, process.env.USSD_CALLBACK_TOKEN)) return plainText("Not found", 404);
  return plainText("Ten Seconds USSD callback is up. Africa's Talking sends POST requests here.");
}
