// One Africa's Talking USSD request in, one screen out, always inside the time limit.
//
// The clock: the callback arrives at 0 s. If no checked answer is ready by 7.5 s,
// reply with the holding screen and keep the job running (after() on Vercel).
// When the caller presses 1, show the finished answer. After two holding screens,
// send the safe fallback and end the session.

import type { TurnResult } from "./engine";
import type { ChatMessage } from "./fireworks";
import { FIXED_SCREENS } from "./screens";
import type { Store } from "./store";

export type Language = "en" | "pcm";

export type RunTurn = (args: {
  sessionId: string;
  phone: string;
  history: ChatMessage[];
  userText: string;
  now: Date;
  language: Language;
}) => Promise<TurnResult>;

export type UssdRequest = { sessionId: string; serviceCode?: string; phoneNumber: string; text: string };

export type UssdDeps = {
  store: Store;
  runTurn: RunTurn;
  /** Keeps background work alive after the reply is sent (after() on Vercel). */
  waitUntil: (p: Promise<unknown>) => void;
  holdAfterMs?: number;
  pollEveryMs?: number;
  now?: () => Date;
};

export type UssdOutcome = {
  reply: string;
  kind: "menu" | "prompt" | "answer" | "hold" | "fallback" | "ended";
  turn?: TurnResult;
  elapsedMs: number;
};

type Stage = "menu" | "ask_amount" | "ask_scam_number" | "language" | "conversation" | "holding" | "done";
type Session = { stage: Stage; language: Language; history: ChatMessage[]; holds: number; pendingJob?: string };
type JobRecord = { status: "running" } | { status: "done"; turn: TurnResult };

export const HOLD_AFTER_MS = 7_500;
const TTL_SECONDS = 15 * 60;
const MAX_HOLDS = 2;

// Jobs running in this process, per store, so a waiter here can await them directly.
const inflightByStore = new WeakMap<Store, Map<string, Promise<TurnResult>>>();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

function fallbackTurn(history: ChatMessage[], reason: string): TurnResult {
  return {
    reply: FIXED_SCREENS.fallback,
    outcome: "fallback",
    reason,
    history,
    steps: [{ label: "Could not finish, sent the safe answer", kind: "system", startMs: 0, endMs: 0, detail: reason }],
    tools: [],
    calls: [],
    redacted: [],
    totalMs: 0,
  };
}

export async function handleUssd(req: UssdRequest, deps: UssdDeps): Promise<UssdOutcome> {
  const started = performance.now();
  const elapsed = () => performance.now() - started;
  const holdAfter = deps.holdAfterMs ?? HOLD_AFTER_MS;
  const pollEvery = deps.pollEveryMs ?? 250;
  const now = deps.now ?? (() => new Date());
  const { store } = deps;
  let inflight = inflightByStore.get(store);
  if (!inflight) inflightByStore.set(store, (inflight = new Map()));

  const text = (req.text ?? "").trim();
  const sessionKey = `ussd:session:${req.sessionId}`;
  const replyKey = `ussd:reply:${req.sessionId}:${text}`;

  // The same request twice (a network retry) gets the same screen.
  const repeated = await store.get<UssdOutcome>(replyKey);
  if (repeated) return { ...repeated, elapsedMs: elapsed() };

  const finish = async (out: Omit<UssdOutcome, "elapsedMs">, session: Session): Promise<UssdOutcome> => {
    await store.set(sessionKey, session, TTL_SECONDS);
    await store.set(replyKey, { reply: out.reply, kind: out.kind }, TTL_SECONDS);
    return { ...out, elapsedMs: elapsed() };
  };

  if (text === "") {
    return finish({ reply: FIXED_SCREENS.menu, kind: "menu" }, { stage: "menu", language: "en", history: [], holds: 0 });
  }

  const parts = text.split("*");
  const newest = parts[parts.length - 1].trim();
  // A question typed straight away, with no menu first, starts a session here.
  const session: Session = (await store.get<Session>(sessionKey)) ?? {
    stage: "menu",
    language: "en",
    history: [],
    holds: 0,
  };

  const finishTurn = (turn: TurnResult) => {
    const next: Session = {
      ...session,
      stage: turn.reply.startsWith("CON ") ? "conversation" : "done",
      history: turn.history,
      holds: 0,
      pendingJob: undefined,
    };
    return finish({ reply: turn.reply, kind: turn.outcome === "fallback" ? "fallback" : "answer", turn }, next);
  };

  // Wait for a job until this request's own time is up. Null if it is not ready.
  const waitFor = async (jobKey: string): Promise<TurnResult | null> => {
    const budget = holdAfter - elapsed();
    const local = inflight.get(jobKey);
    if (local) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<null>((r) => (timer = setTimeout(() => r(null), Math.max(0, budget))));
      try {
        return await Promise.race([local, timeout]);
      } finally {
        clearTimeout(timer);
      }
    }
    while (elapsed() < holdAfter) {
      const record = await store.get<JobRecord>(jobKey);
      if (record?.status === "done") return record.turn;
      await sleep(Math.min(pollEvery, holdAfter - elapsed()));
    }
    const record = await store.get<JobRecord>(jobKey);
    return record?.status === "done" ? record.turn : null;
  };

  const startTurn = async (userText: string): Promise<UssdOutcome> => {
    const jobKey = `ussd:job:${req.sessionId}:${text}`;
    if (await store.setIfAbsent(jobKey, { status: "running" }, TTL_SECONDS)) {
      const job = Promise.resolve()
        .then(() =>
          deps.runTurn({
            sessionId: req.sessionId,
            phone: req.phoneNumber,
            history: session.history,
            userText,
            now: now(),
            language: session.language,
          }),
        )
        .catch((err) => fallbackTurn(session.history, err instanceof Error ? err.message : String(err)))
        .then(async (turn) => {
          await store.set(jobKey, { status: "done", turn } satisfies JobRecord, TTL_SECONDS);
          inflight.delete(jobKey);
          return turn;
        });
      inflight.set(jobKey, job);
      deps.waitUntil(job);
    }
    const turn = await waitFor(jobKey);
    if (turn) return finishTurn(turn);
    return finish({ reply: FIXED_SCREENS.hold, kind: "hold" }, { ...session, stage: "holding", holds: 1, pendingJob: jobKey });
  };

  switch (session.stage) {
    case "menu":
      if (newest === "1") return finish({ reply: FIXED_SCREENS.askAmount, kind: "prompt" }, { ...session, stage: "ask_amount" });
      if (newest === "2") return finish({ reply: FIXED_SCREENS.askScamNumber, kind: "prompt" }, { ...session, stage: "ask_scam_number" });
      if (newest === "3") return finish({ reply: FIXED_SCREENS.language, kind: "prompt" }, { ...session, stage: "language" });
      return startTurn(newest);

    case "ask_amount":
      return startTurn(`Someone says they sent me ${newest} by mistake. Did it enter my DemoPay?`);

    case "ask_scam_number":
      return startTurn(`I want to report a scam number: ${newest}`);

    case "language":
      return finish(
        { reply: FIXED_SCREENS.menu, kind: "menu" },
        { ...session, stage: "menu", language: newest === "2" ? "pcm" : "en" },
      );

    case "conversation":
      return startTurn(newest);

    case "holding": {
      const turn = session.pendingJob ? await waitFor(session.pendingJob) : null;
      if (turn) return finishTurn(turn);
      if (session.holds >= MAX_HOLDS) {
        return finish({ reply: FIXED_SCREENS.fallback, kind: "fallback" }, { ...session, stage: "done" });
      }
      return finish({ reply: FIXED_SCREENS.hold, kind: "hold" }, { ...session, holds: session.holds + 1 });
    }

    case "done":
      return finish({ reply: FIXED_SCREENS.ended, kind: "ended" }, session);
  }
}
