// Run the 10 Nigerian USSD questions through the real USSD handler and engine.
//
//   FIREWORKS_API_KEY="$(nexus key export)" npm run ng
//   FIREWORKS_API_KEY="$(nexus key export)" npm run ng -- --case NG01 --delay 20
//
//   Same model at normal speed, waiting for every answer (no holding screen):
//   FIREWORKS_API_KEY="$(nexus key export)" npm run ng -- --model accounts/fireworks/models/kimi-k3p1-pro --hold 120000 --deadline 110000
//
// Options: --case NG01,NG02  --delay <seconds before the model starts>  --hold <ms>
//          --model <id>  --deadline <ms the whole turn may take>
//          --press-after <ms the caller takes to press 1>  --real-now  --no-save

import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { gradeCase, type NgCase, type Transcript } from "../src/lib/grade-ng";
import { MODELS, makeRunTurn } from "../src/lib/runtime";
import { MemoryStore } from "../src/lib/store";
import { HOLD_AFTER_MS, handleUssd, type UssdOutcome } from "../src/lib/ussd";

function option(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const flag = (name: string) => process.argv.includes(`--${name}`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const secs = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

async function main() {
  const apiKey = process.env.FIREWORKS_API_KEY;
  if (!apiKey) {
    console.error('Set the key first:  FIREWORKS_API_KEY="$(nexus key export)" npm run ng');
    process.exit(1);
  }
  const file = JSON.parse(readFileSync("benchmark/ng_ussd.json", "utf8")) as { fixed_now: string; cases: NgCase[] };
  const wanted = option("case")?.split(",").map((s) => s.trim().toUpperCase());
  const cases = file.cases.filter((c) => !wanted || wanted.includes(c.id));
  const model = option("model") ?? MODELS.thinker;
  const delayMs = option("delay") ? Number(option("delay")) * 1000 : undefined;
  const holdAfterMs = option("hold") ? Number(option("hold")) : HOLD_AFTER_MS;
  const pressAfterMs = option("press-after") ? Number(option("press-after")) : 2000;
  const deadlineMs = option("deadline") ? Number(option("deadline")) : undefined;
  const now = flag("real-now") ? () => new Date() : () => new Date(file.fixed_now);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const modelTag = model === MODELS.thinker ? "" : `-${model.split("/").pop()}`;
  const outPath = `benchmark/results/stage2/ng-${stamp}${modelTag}${delayMs ? `-delay${delayMs / 1000}s` : ""}.jsonl`;
  if (!flag("no-save")) mkdirSync("benchmark/results/stage2", { recursive: true });

  console.log(`Model: ${model}${deadlineMs ? `, turn deadline ${secs(deadlineMs)}` : ""}`);
  console.log(`Holding screen after ${secs(holdAfterMs)}${delayMs ? `, forced delay ${secs(delayMs)}` : ""}`);
  console.log(`Clock: ${flag("real-now") ? "real time" : file.fixed_now}\n`);

  let passed = 0;
  let slowestRequestMs = 0;
  for (const c of cases) {
    console.log(`== ${c.id} ${c.title}  (${c.phone})`);
    const store = new MemoryStore();
    const background: Promise<unknown>[] = [];
    const deps = {
      store,
      runTurn: makeRunTurn({ apiKey, model, forceDelayMs: delayMs, deadlineMs }),
      waitUntil: (p: Promise<unknown>) => void background.push(p),
      holdAfterMs,
      now,
    };
    const sessionId = `cli-${c.id}-${Date.now()}`;
    const screens: string[] = [];
    const tools: Transcript["tools"] = [];
    const requests: { sent: string; reply: string; kind: UssdOutcome["kind"]; ms: number }[] = [];
    const turns: unknown[] = [];

    let text = c.turns[0].customer;
    let sent = text;
    let next = 1;
    console.log(`  caller: ${sent}`);
    for (let i = 0; i < 8; i++) {
      const out = await handleUssd({ sessionId, phoneNumber: c.phone, text }, deps);
      slowestRequestMs = Math.max(slowestRequestMs, out.elapsedMs);
      requests.push({ sent, reply: out.reply, kind: out.kind, ms: Math.round(out.elapsedMs) });
      console.log(`  [${secs(out.elapsedMs)}] ${out.kind.toUpperCase()}: ${out.reply.replace(/\n/g, " / ")}`);
      if (out.turn) {
        for (const s of out.turn.steps) {
          console.log(`      ${secs(s.endMs - s.startMs).padStart(8)}  ${s.label}${s.detail ? `  (${s.detail})` : ""}`);
        }
        for (const call of out.turn.calls) {
          const u = call.usage;
          console.log(
            `      model ${call.servedModel || call.model}: first token ${call.ttftMs === null ? "-" : secs(call.ttftMs)}, ` +
              `total ${secs(call.totalMs)}` +
              (u ? `, ${u.completionTokens} out (${u.reasoningTokens} thinking), ${u.cachedTokens}/${u.promptTokens} cached` : ""),
          );
        }
        tools.push(...out.turn.tools.map(({ name, args, result, by }) => ({ name, args, result, by })));
        const { history: _history, ...rest } = out.turn;
        turns.push(rest);
      }
      if (out.kind === "hold") {
        await sleep(pressAfterMs);
        text += "*1";
        sent = "1";
        console.log(`  caller presses 1 after ${secs(pressAfterMs)}`);
        continue;
      }
      screens.push(out.reply);
      const turn = c.turns[next];
      if (out.reply.startsWith("CON ") && turn?.if_asked) {
        text += `*${turn.customer}`;
        sent = turn.customer;
        next++;
        console.log(`  caller: ${sent}`);
        continue;
      }
      break;
    }
    await Promise.allSettled(background);

    const grade = gradeCase(c, { screens, tools });
    if (grade.passed) passed++;
    console.log(grade.passed ? "  PASS" : `  FAIL\n    - ${grade.failures.join("\n    - ")}`);
    console.log();
    if (!flag("no-save")) {
      const row = { id: c.id, model, delayMs, holdAfterMs, deadlineMs, passed: grade.passed, failures: grade.failures, requests, turns };
      appendFileSync(outPath, JSON.stringify(row) + "\n");
    }
  }

  console.log(`Passed ${passed} of ${cases.length}. Slowest single request: ${secs(slowestRequestMs)} (limit 10 s).`);
  if (!flag("no-save")) console.log(`Saved: ${outPath}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
