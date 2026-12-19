// A small streaming client for Fireworks' OpenAI-style chat API.
// Streaming lets us time the first token and stop a call the moment time runs out.

export const FIREWORKS_URL = "https://api.fireworks.ai/inference/v1";

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };

export type ChatMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  // reasoning_content goes back with each assistant turn, so the model keeps its earlier thinking.
  | { role: "assistant"; content: string; reasoning_content?: string; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type ChatRequest = {
  model: string;
  messages: ChatMessage[];
  tools?: readonly unknown[];
  /** "none" stops the model calling tools, for a call that must only write text. */
  toolChoice?: "auto" | "none";
  /** Same value for every call in one USSD session, so the prompt cache is reused. */
  sessionId?: string;
  maxTokens?: number;
  temperature?: number;
  reasoningEffort?: string;
  responseFormat?: unknown;
  signal?: AbortSignal;
};

export type ChatOptions = {
  apiKey: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
};

export type Usage = {
  promptTokens: number;
  completionTokens: number;
  reasoningTokens: number;
  cachedTokens: number;
};

export type ModelCall = {
  model: string;
  servedModel: string;
  content: string;
  reasoning: string;
  toolCalls: ToolCall[];
  finishReason: string | null;
  /** Milliseconds until the first token of any kind, thinking included. */
  ttftMs: number | null;
  totalMs: number;
  usage: Usage | null;
};

export class ModelError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ModelError";
  }
}

type Delta = {
  content?: string | null;
  reasoning_content?: string | null;
  tool_calls?: { index?: number; id?: string; type?: string; function?: { name?: string; arguments?: string } }[];
};

type StreamChunk = {
  model?: string;
  error?: { message?: string } | string;
  choices?: { delta?: Delta; finish_reason?: string | null }[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    completion_tokens_details?: { reasoning_tokens?: number };
    prompt_tokens_details?: { cached_tokens?: number };
  };
};

export async function chatStream(req: ChatRequest, opts: ChatOptions): Promise<ModelCall> {
  const doFetch = opts.fetchImpl ?? fetch;
  const started = performance.now();
  const body: Record<string, unknown> = {
    model: req.model,
    messages: req.messages,
    stream: true,
    stream_options: { include_usage: true },
    max_tokens: req.maxTokens ?? 4096,
  };
  if (req.tools && req.tools.length) body.tools = req.tools;
  if (req.toolChoice) body.tool_choice = req.toolChoice;
  if (req.temperature !== undefined) body.temperature = req.temperature;
  if (req.reasoningEffort) body.reasoning_effort = req.reasoningEffort;
  if (req.responseFormat) body.response_format = req.responseFormat;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${opts.apiKey}`,
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  };
  if (req.sessionId) headers["x-session-affinity"] = req.sessionId;

  const res = await doFetch(`${opts.baseUrl ?? FIREWORKS_URL}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: req.signal,
  });

  if (!res.ok || !res.body) {
    const text = (await res.text().catch(() => "")).slice(0, 300);
    throw new ModelError(`Fireworks returned HTTP ${res.status}: ${text}`, res.status);
  }

  const result: ModelCall = {
    model: req.model,
    servedModel: res.headers.get("x-firerouter-served-model") ?? "",
    content: "",
    reasoning: "",
    toolCalls: [],
    finishReason: null,
    ttftMs: null,
    totalMs: 0,
    usage: null,
  };

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let done = false;

  const handle = (payload: string) => {
    if (payload === "[DONE]") {
      done = true;
      return;
    }
    let chunk: StreamChunk;
    try {
      chunk = JSON.parse(payload);
    } catch {
      return; // ignore a malformed keep-alive line
    }
    if (chunk.error) {
      const message = typeof chunk.error === "string" ? chunk.error : (chunk.error.message ?? "unknown error");
      throw new ModelError(`Fireworks stream error: ${message}`, 0);
    }
    if (!result.servedModel && chunk.model) result.servedModel = chunk.model;
    for (const choice of chunk.choices ?? []) {
      const d = choice.delta ?? {};
      const got = Boolean(d.reasoning_content || d.content || (d.tool_calls && d.tool_calls.length));
      if (got && result.ttftMs === null) result.ttftMs = performance.now() - started;
      if (d.reasoning_content) result.reasoning += d.reasoning_content;
      if (d.content) result.content += d.content;
      for (const t of d.tool_calls ?? []) {
        const i = t.index ?? 0;
        const call = (result.toolCalls[i] ??= { id: "", type: "function", function: { name: "", arguments: "" } });
        if (t.id) call.id = t.id;
        if (t.function?.name && !call.function.name) call.function.name = t.function.name;
        if (t.function?.arguments) call.function.arguments += t.function.arguments;
      }
      if (choice.finish_reason) result.finishReason = choice.finish_reason;
    }
    if (chunk.usage) {
      result.usage = {
        promptTokens: chunk.usage.prompt_tokens ?? 0,
        completionTokens: chunk.usage.completion_tokens ?? 0,
        reasoningTokens: chunk.usage.completion_tokens_details?.reasoning_tokens ?? 0,
        cachedTokens: chunk.usage.prompt_tokens_details?.cached_tokens ?? 0,
      };
    }
  };

  try {
    while (!done) {
      const { value, done: streamDone } = await reader.read();
      if (value) buffer += decoder.decode(value, { stream: true });
      let newline: number;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (line.startsWith("data:")) handle(line.slice(5).trim());
        if (done) break;
      }
      if (streamDone) {
        const last = buffer.trim();
        if (last.startsWith("data:")) handle(last.slice(5).trim());
        break;
      }
    }
  } finally {
    reader.releaseLock?.();
  }

  // Tool calls arrive by index; drop any holes and give every call an id.
  result.toolCalls = result.toolCalls
    .filter(Boolean)
    .map((c, i) => ({ ...c, id: c.id || `call_${i}` }));
  result.totalMs = performance.now() - started;
  return result;
}
