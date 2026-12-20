// Wiring: which models answer, and how the engine reaches Fireworks.

import { answerTurn, type LlmCaller, type Step } from "./engine";
import { chatStream } from "./fireworks";
import type { RunTurn } from "./ussd";

/** Chosen in Stage 1 from measured runs (benchmark/RESULTS.md). Thinking stays at the default. */
export const MODELS = {
  thinker: "accounts/fireworks/routers/kimi-k3p1-pro-ultrafast",
  secondLook: "accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast",
  normalSpeed: "accounts/fireworks/models/kimi-k3p1-pro",
} as const;

/** Each USSD job stops by this time, well inside the routes' 60-second limit. */
export const JOB_DEADLINE_MS = 30_000;

export function fireworksCaller(apiKey: string): LlmCaller {
  return (req) => chatStream(req, { apiKey });
}

export function makeRunTurn(opts: {
  apiKey: string;
  model?: string;
  forceDelayMs?: number;
  deadlineMs?: number;
  onStep?: (step: Step) => void;
}): RunTurn {
  const llm = fireworksCaller(opts.apiKey);
  return (args) =>
    answerTurn({
      ...args,
      model: opts.model ?? MODELS.thinker,
      llm,
      forceDelayMs: opts.forceDelayMs,
      deadlineMs: opts.deadlineMs ?? JOB_DEADLINE_MS,
      onStep: opts.onStep,
    });
}
