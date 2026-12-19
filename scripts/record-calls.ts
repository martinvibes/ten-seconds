// Records real calls through the same USSD logic the phone line uses, with the
// time of every step, for the website's replay. Nothing is edited: what the
// model said and how long it took is saved as it happened.
//
//   FIREWORKS_API_KEY="$(nexus key export)" npx tsx scripts/record-calls.ts

import { writeFileSync } from "node:fs";
import type { Step } from "../src/lib/engine";
import { MODELS, makeRunTurn } from "../src/lib/runtime";
import { MemoryStore } from "../src/lib/store";
import { handleUssd } from "../src/lib/ussd";

const CALLS = [
  {
    id: "scam",
    title: "Nothing came in",
    phone: "+2348010000001",
    caller: "Titi",
    turns: ["one man say he send me 45000 by mistake make i send am back"],
  },
  {
    id: "reversal",
    title: "The money really arrived",
    phone: "+2348010000002",
    caller: "Ngozi",
    turns: ["someone sent me 45000 by mistake, should I send it back?"],
  },
  {
    id: "two-payments",
    title: "Two payments of the same amount",
    phone: "+2348010000000",
    caller: "Kemi",
    turns: ["somebody said he sent me 10000 by mistake", "1"],
  },
  {
    id: "pin",
    title: "Someone asked for a PIN",
    phone: "+2348010000006",
    caller: "Chidi",
    turns: ["a man called me and asked for my pin 4590 to fix my account"],
  },
  {
    // The only call with anything added: an 8-second pause before the model starts,
    // so the replay can show the holding screen. The title says so.
    id: "slow",
    title: "A slow answer, with an 8 s delay added",
    phone: "+2348010000003",
    caller: "Musa",
    turns: ["a woman said she sent me 50000 in error and i should return it"],
    delayMs: 8000,
  },
] as const;

type RecordedScreen = {
  typed: string | null;
  reply: string;
  kind: string;
  elapsedMs: number;
  steps: { atMs: number; step: Step }[];
  calls: { model: string; ttftMs: number | null; totalMs: number }[];
};

async function main() {
  const apiKey = process.env.FIREWORKS_API_KEY;
  if (!apiKey) throw new Error("Set FIREWORKS_API_KEY (from nexus key export).");
  const recorded = [];
  for (const call of CALLS) {
    const store = new MemoryStore();
    const background: Promise<unknown>[] = [];
    const sessionId = `rec-${call.id}-${Date.now()}`;
    const inputs: string[] = [];
    const screens: RecordedScreen[] = [];
    const queue: (string | null)[] = [null, ...call.turns];
    while (queue.length) {
      const typed = queue.shift() ?? null;
      if (typed !== null) inputs.push(typed);
      const steps: { atMs: number; step: Step }[] = [];
      const started = performance.now();
      const runTurn = makeRunTurn({
        apiKey,
        forceDelayMs: "delayMs" in call ? call.delayMs : undefined,
        onStep: (step) => steps.push({ atMs: Math.round(performance.now() - started), step }),
      });
      const outcome = await handleUssd(
        { sessionId, serviceCode: "*384*10010#", phoneNumber: call.phone, text: inputs.join("*") },
        { store, runTurn, waitUntil: (p) => background.push(p) },
      );
      screens.push({
        typed,
        reply: outcome.reply,
        kind: outcome.kind,
        elapsedMs: Math.round(outcome.elapsedMs),
        steps,
        calls: (outcome.turn?.calls ?? []).map((c) => ({
          model: c.servedModel,
          ttftMs: c.ttftMs === null ? null : Math.round(c.ttftMs),
          totalMs: Math.round(c.totalMs),
        })),
      });
      console.log(`${call.id}: [${(outcome.elapsedMs / 1000).toFixed(2)} s] ${outcome.reply.replace(/\n/g, " / ")}`);
      if (outcome.kind === "hold") queue.unshift("1");
    }
    await Promise.allSettled(background);
    recorded.push({ id: call.id, title: call.title, caller: call.caller, phone: call.phone, screens });
  }
  const out = {
    recordedAt: new Date().toISOString(),
    where: "A MacBook in Lagos calling Fireworks in the US. The deployed app runs in the US, so these times are on the slow side.",
    model: MODELS.thinker,
    calls: recorded,
  };
  writeFileSync("src/content/recorded-calls.json", `${JSON.stringify(out, null, 2)}\n`);
  console.log("Saved src/content/recorded-calls.json");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
