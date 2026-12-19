// The answer engine: look up, think, act, draft. Every step is timed and logged.
// It never throws: if anything fails or time runs out, the reply is the safe fallback.

import { checkScreen, repairNote, trimToScreen } from "./checks";
import { DEMOPAY_TOOLS, runTool, type ToolResult } from "./demopay";
import type { ChatMessage, ChatRequest, ModelCall, ToolCall, Usage } from "./fireworks";
import { toPhoneText } from "./gsm7";
import { SYSTEM_PROMPT } from "./handbook";
import { redactSecrets, type SecretKind } from "./redact";
import { FIXED_SCREENS, parseReply } from "./screens";

export type LlmCaller = (req: ChatRequest) => Promise<ModelCall>;

export type StepKind = "lookup" | "model" | "action" | "check" | "system";
export type Step = { label: string; kind: StepKind; startMs: number; endMs: number; detail?: string };

export type ToolEvent = {
  name: string;
  args: Record<string, unknown>;
  result: ToolResult;
  by: "code" | "model";
  atMs: number;
};

export type CallLog = {
  purpose: "think" | "second-look" | "repair";
  model: string;
  servedModel: string;
  ttftMs: number | null;
  totalMs: number;
  usage: Usage | null;
  finishReason: string | null;
};

export type TurnInput = {
  sessionId: string;
  phone: string;
  now: Date;
  /** Earlier messages in this USSD session, without the system prompt. */
  history: ChatMessage[];
  userText: string;
  model: string;
  llm: LlmCaller;
  /** Hard limit for the whole turn, in milliseconds. */
  deadlineMs?: number;
  /** Test hook: wait this long before the first model call. */
  forceDelayMs?: number;
  /** "pcm" when the caller chose Pidgin in the menu. */
  language?: "en" | "pcm";
  onStep?: (step: Step) => void;
};

export type TurnResult = {
  reply: string;
  outcome: "answered" | "fallback";
  reason?: string;
  history: ChatMessage[];
  steps: Step[];
  tools: ToolEvent[];
  calls: CallLog[];
  redacted: SecretKind[];
  totalMs: number;
};

const MAX_MODEL_CALLS = 4;
const DEFAULT_DEADLINE_MS = 40_000;
/** Ask for a rewrite only when at least this much of the deadline is left. */
const REWRITE_MIN_MS = 3_000;

class TurnTimeout extends Error {
  constructor() {
    super("ran out of time");
  }
}

function lagosClock(now: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new TurnTimeout());
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new TurnTimeout());
    });
  });
}

function parseArgs(json: string): Record<string, unknown> {
  try {
    const v = JSON.parse(json || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/** A short, plain label for the step list under the phone. */
function toolLabel(name: string, args: Record<string, unknown>, result: ToolResult): string {
  if (result.error) return `${name.replace(/_/g, " ")} refused`;
  switch (name) {
    case "get_account":
      return result.found ? "Looked up account" : "Looked up account: none for this number";
    case "list_credits":
      return `Checked credits, last ${result.hours ?? args.hours} hours`;
    case "request_reversal":
      return `Requested reversal ${result.reference}`;
    case "freeze_account":
      return `Locked the account ${result.reference}`;
    case "record_scam_report":
      return `Recorded scam report ${result.reference}`;
    default:
      return name;
  }
}

function shortModel(served: string, requested: string): string {
  const name = (served || requested).split("/").pop() ?? requested;
  return name;
}

export async function answerTurn(input: TurnInput): Promise<TurnResult> {
  const started = performance.now();
  const elapsed = () => performance.now() - started;
  const steps: Step[] = [];
  const tools: ToolEvent[] = [];
  const calls: CallLog[] = [];
  const addStep = (step: Step) => {
    steps.push(step);
    input.onStep?.(step);
  };

  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), input.deadlineMs ?? DEFAULT_DEADLINE_MS);
  const { signal } = controller;

  const ctx = { phone: input.phone, now: input.now };
  const redaction = redactSecrets(input.userText);
  const firstTurn = input.history.length === 0;
  const languageLine =
    input.language === "pcm" ? "\nReply in simple Nigerian Pidgin. All the same rules apply." : "";
  const userMessage: ChatMessage = {
    role: "user",
    content: firstTurn
      ? `Time now: ${lagosClock(input.now)} in Lagos.${languageLine}\nCaller's message: ${redaction.text}`
      : `Caller's reply: ${redaction.text}`,
  };
  const conversation: ChatMessage[] = [...input.history, userMessage];

  const fallback = (reason: string): TurnResult => {
    const t = elapsed();
    addStep({ label: "Could not finish, sent the safe answer", kind: "system", startMs: t, endMs: t, detail: reason });
    return {
      reply: FIXED_SCREENS.fallback,
      outcome: "fallback",
      reason,
      history: [...conversation, { role: "assistant", content: FIXED_SCREENS.fallback }],
      steps,
      tools,
      calls,
      redacted: redaction.found,
      totalMs: t,
    };
  };

  const runAndLog = (call: ToolCall, by: "code" | "model") => {
    const t0 = elapsed();
    const args = parseArgs(call.function.arguments);
    const result = runTool(call.function.name, call.function.arguments, ctx);
    const t1 = elapsed();
    tools.push({ name: call.function.name, args, result, by, atMs: t1 });
    addStep({ label: toolLabel(call.function.name, args, result), kind: by === "code" ? "lookup" : "action", startMs: t0, endMs: t1 });
    conversation.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
  };

  try {
    if (redaction.found.length) {
      const t = elapsed();
      addStep({ label: `Hid the ${redaction.found.join(", ")} from the message`, kind: "check", startMs: t, endMs: t });
    }

    // The lookups every answer needs run as plain code, before the model thinks.
    // This saves a full model round trip and guarantees the 72-hour check (rule 1).
    if (firstTurn) {
      const lookups: ToolCall[] = [
        { id: "call_lookup_account", type: "function", function: { name: "get_account", arguments: "{}" } },
      ];
      const hasAccount = Boolean(runTool("get_account", "{}", ctx).found);
      if (hasAccount) {
        lookups.push({ id: "call_lookup_credits", type: "function", function: { name: "list_credits", arguments: '{"hours":72}' } });
      }
      conversation.push({ role: "assistant", content: "", tool_calls: lookups });
      for (const call of lookups) runAndLog(call, "code");
    }

    if (input.forceDelayMs) {
      const t0 = elapsed();
      await sleep(input.forceDelayMs, signal);
      addStep({ label: `Forced delay for testing, ${Math.round(input.forceDelayMs / 1000)} s`, kind: "system", startMs: t0, endMs: elapsed() });
    }

    let draft: string | null = null;
    for (let i = 0; i < MAX_MODEL_CALLS && draft === null; i++) {
      if (signal.aborted) throw new TurnTimeout();
      const t0 = elapsed();
      const call = await input.llm({
        model: input.model,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...conversation],
        tools: DEMOPAY_TOOLS,
        sessionId: input.sessionId,
        maxTokens: 4096,
        temperature: 1,
        signal,
      });
      const t1 = elapsed();
      calls.push({
        purpose: "think",
        model: input.model,
        servedModel: call.servedModel,
        ttftMs: call.ttftMs,
        totalMs: call.totalMs,
        usage: call.usage,
        finishReason: call.finishReason,
      });
      const tokens = call.usage ? `, ${call.usage.completionTokens} tokens` : "";
      const detail = `${shortModel(call.servedModel, input.model)}${tokens}`;

      if (call.toolCalls.length) {
        addStep({ label: `Thought, then chose ${call.toolCalls.map((c) => c.function.name).join(", ")}`, kind: "model", startMs: t0, endMs: t1, detail });
        conversation.push({
          role: "assistant",
          content: call.content ?? "",
          reasoning_content: call.reasoning,
          tool_calls: call.toolCalls,
        });
        for (const tc of call.toolCalls) runAndLog(tc, "model");
      } else {
        addStep({ label: "Thought and wrote the reply", kind: "model", startMs: t0, endMs: t1, detail });
        draft = call.content.trim();
        conversation.push({ role: "assistant", content: draft, reasoning_content: call.reasoning });
      }
    }

    if (draft === null) return fallback("the model kept calling tools without answering");
    if (!draft) return fallback("the model returned an empty reply");

    // Check the screen before the caller sees it: one screen long, no PIN request,
    // no refund promise, and every figure taken from the records or the caller's words.
    const evidence = () => [
      SYSTEM_PROMPT,
      ...Object.values(FIXED_SCREENS),
      ...conversation.filter((m) => m.role === "user" || m.role === "tool").map((m) => m.content),
    ];
    const toScreen = (text: string) => {
      const parsed = parseReply(text);
      return { type: parsed.type ?? "END", body: toPhoneText(parsed.body) };
    };
    const rules = (list: { rule: string }[]) => list.map((p) => p.rule).join(", ");

    let screen = toScreen(draft);
    let problems = checkScreen(screen.body, evidence());
    {
      const t = elapsed();
      addStep({
        label: problems.length ? `Checked the screen: broke ${rules(problems)}` : "Checked the screen",
        kind: "check",
        startMs: t,
        endMs: t,
        detail: problems.length
          ? problems.map((p) => `${p.rule}: ${p.detail}`).join("; ")
          : "one screen, figures from the records, no PIN request, no refund promise",
      });
    }

    // One rewrite, if there is time. The note and the broken draft stay out of the history.
    if (problems.length && (input.deadlineMs ?? DEFAULT_DEADLINE_MS) - elapsed() >= REWRITE_MIN_MS) {
      const t0 = elapsed();
      const call = await input.llm({
        model: input.model,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...conversation, { role: "user", content: repairNote(problems) }],
        tools: DEMOPAY_TOOLS,
        toolChoice: "none",
        sessionId: input.sessionId,
        maxTokens: 2048,
        temperature: 1,
        signal,
      });
      const t1 = elapsed();
      calls.push({
        purpose: "repair",
        model: input.model,
        servedModel: call.servedModel,
        ttftMs: call.ttftMs,
        totalMs: call.totalMs,
        usage: call.usage,
        finishReason: call.finishReason,
      });
      const text = call.toolCalls.length ? "" : call.content.trim();
      const detail = shortModel(call.servedModel, input.model);
      if (text) {
        screen = toScreen(text);
        problems = checkScreen(screen.body, evidence());
        addStep({
          label: problems.length ? `Rewrote the screen, still broke ${rules(problems)}` : "Rewrote the screen to keep the rules",
          kind: "model",
          startMs: t0,
          endMs: t1,
          detail,
        });
      } else {
        addStep({ label: "Rewrite came back empty", kind: "model", startMs: t0, endMs: t1, detail });
      }
    }

    // A final screen that is only too long can lose closing sentences, never the reference.
    if (problems.length && problems.every((p) => p.rule === "length") && screen.type === "END") {
      const refs = tools.map((t) => t.result.reference).filter((r): r is string => typeof r === "string");
      const trimmed = trimToScreen(screen.body, refs);
      if (trimmed) {
        const t = elapsed();
        addStep({ label: "Trimmed the screen to fit", kind: "check", startMs: t, endMs: t });
        screen = { ...screen, body: trimmed };
        problems = checkScreen(trimmed, evidence());
      }
    }

    if (problems.length) {
      conversation.pop();
      return fallback(`the screen broke a rule: ${rules(problems)}`);
    }

    const reply = `${screen.type} ${screen.body}`;
    // Keep what the caller actually saw, so the next turn starts from the real screen.
    conversation[conversation.length - 1] = {
      ...(conversation[conversation.length - 1] as Extract<ChatMessage, { role: "assistant" }>),
      content: reply,
    };

    return {
      reply,
      outcome: "answered",
      history: conversation,
      steps,
      tools,
      calls,
      redacted: redaction.found,
      totalMs: elapsed(),
    };
  } catch (err) {
    if (signal.aborted || err instanceof TurnTimeout) return fallback("ran out of time");
    return fallback(err instanceof Error ? err.message : String(err));
  } finally {
    clearTimeout(deadline);
  }
}
