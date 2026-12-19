// Records the race for the website: the same question, sent at the same moment,
// to the same model at two speeds. Nothing is edited and nothing is re-run to get
// a better result: the races and their order are fixed below, each is run once,
// and what happened is saved as it happened.
//
//   FIREWORKS_API_KEY="$(nexus key export)" npx tsx scripts/record-race.ts
//
// Left lane: Kimi K3.1 Pro at normal speed, with no holding screen, so the page
// can show when the network would have given up.
// Right lane: Ten Seconds as it runs, on Fireworks Ultra-fast, holding screen at
// 7.5 s, and the caller presses 1 a second and a half after one.

import { writeFileSync } from "node:fs";
import type { Step } from "../src/lib/engine";
import { MODELS, makeRunTurn } from "../src/lib/runtime";
import { MemoryStore } from "../src/lib/store";
import { handleUssd } from "../src/lib/ussd";

const RACES = [
  {
    id: "reversal",
    title: "The money really arrived",
    caller: "Ngozi",
    phone: "+2348010000002",
    question: "someone sent me 45000 by mistake, should I send it back?",
  },
  {
    id: "scam",
    title: "Nothing came in",
    caller: "Titi",
    phone: "+2348010000001",
    question: "one man say he send me 45000 by mistake make i send am back",
  },
  {
    id: "pin",
    title: "Someone asked for a PIN",
    caller: "Chidi",
    phone: "+2348010000006",
    question: "a man called me and asked for my pin 4590 to fix my account",
  },
] as const;

const NORMAL_WAIT_MS = 52_000;
const PRESS_AFTER_MS = 1_500;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type RaceEvent =
  | { atMs: number; type: "step"; label: string; detail?: string }
  | { atMs: number; type: "screen"; reply: string; kind: string }
  | { atMs: number; type: "press"; typed: string };

type Lane = { model: string; events: RaceEvent[]; calls: { model: string; ttftMs: number | null; totalMs: number }[] };

async function runLane(
  apiKey: string,
  race: (typeof RACES)[number],
  lane: "normal" | "ultrafast",
  t0: number,
): Promise<Lane> {
  const model = lane === "normal" ? MODELS.normalSpeed : MODELS.thinker;
  const at = () => Math.round(performance.now() - t0);
  const events: RaceEvent[] = [];
  const calls: Lane["calls"] = [];
  const store = new MemoryStore();
  const background: Promise<unknown>[] = [];
  const onStep = (step: Step) => events.push({ atMs: at(), type: "step", label: step.label, detail: step.detail });
  const runTurn = makeRunTurn({ apiKey, model, onStep, deadlineMs: lane === "normal" ? NORMAL_WAIT_MS - 2_000 : undefined });
  const sessionId = `race-${race.id}-${lane}-${Date.now()}`;
  const deps = {
    store,
    runTurn,
    waitUntil: (p: Promise<unknown>) => void background.push(p),
    holdAfterMs: lane === "normal" ? NORMAL_WAIT_MS : undefined,
  };

  let text: string = race.question;
  for (let i = 0; i < 4; i++) {
    const out = await handleUssd({ sessionId, serviceCode: "*384*10010#", phoneNumber: race.phone, text }, deps);
    events.push({ atMs: at(), type: "screen", reply: out.reply, kind: out.kind });
    for (const c of out.turn?.calls ?? []) {
      calls.push({ model: c.servedModel, ttftMs: c.ttftMs === null ? null : Math.round(c.ttftMs), totalMs: Math.round(c.totalMs) });
    }
    console.log(`  ${lane.padEnd(9)} [${(at() / 1000).toFixed(2)} s] ${out.kind.toUpperCase()}: ${out.reply.replace(/\n/g, " / ")}`);
    if (out.kind !== "hold") break;
    await sleep(PRESS_AFTER_MS);
    events.push({ atMs: at(), type: "press", typed: "1" });
    text += "*1";
  }
  await Promise.allSettled(background);
  events.sort((a, b) => a.atMs - b.atMs);
  return { model, events, calls };
}

async function main() {
  const apiKey = process.env.FIREWORKS_API_KEY;
  if (!apiKey) throw new Error("Set FIREWORKS_API_KEY (from nexus key export).");
  const races = [];
  for (const race of RACES) {
    console.log(`== ${race.id}: ${race.caller}, "${race.question}"`);
    const t0 = performance.now();
    const [normal, ultrafast] = await Promise.all([
      runLane(apiKey, race, "normal", t0),
      runLane(apiKey, race, "ultrafast", t0),
    ]);
    races.push({ ...race, lanes: { normal, ultrafast } });
  }
  const out = {
    recordedAt: new Date().toISOString(),
    where: "A MacBook in Lagos calling Fireworks in the US. Both phones were sent the question at the same moment.",
    races,
  };
  writeFileSync("src/content/recorded-race.json", `${JSON.stringify(out, null, 2)}\n`);
  console.log("Saved src/content/recorded-race.json");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
