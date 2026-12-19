import { describe, expect, it } from "vitest";
import { ModelError, chatStream, type ChatMessage } from "../src/lib/fireworks";

const chunk = (delta: object, extra: object = {}) =>
  `data: ${JSON.stringify({
    id: "chatcmpl-1",
    model: "kimi-k3p1-pro-ultrafast",
    object: "chat.completion.chunk",
    choices: [{ index: 0, delta, ...extra }],
  })}\n\n`;

const usage = (u: object) =>
  `data: ${JSON.stringify({ id: "chatcmpl-1", choices: [{ index: 0, delta: {} }], usage: u })}\n\n`;

function fakeFetch(body: string, opts: { status?: number; headers?: Record<string, string>; pieceSize?: number } = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fn = async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const bytes = new TextEncoder().encode(body);
    const size = opts.pieceSize ?? bytes.length;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < bytes.length; i += size) controller.enqueue(bytes.slice(i, i + size));
        controller.close();
      },
    });
    return new Response(stream, {
      status: opts.status ?? 200,
      headers: { "content-type": "text/event-stream", ...(opts.headers ?? {}) },
    });
  };
  return { fn: fn as typeof fetch, calls };
}

const TEXT_STREAM =
  chunk({ role: "assistant" }) +
  chunk({ reasoning_content: "I need" }) +
  chunk({ reasoning_content: " to check credits." }) +
  chunk({ content: "END " }) +
  chunk({ content: "No N45,000 entered." }) +
  chunk({}, { finish_reason: "stop" }) +
  usage({
    prompt_tokens: 232,
    completion_tokens: 109,
    completion_tokens_details: { reasoning_tokens: 59 },
    prompt_tokens_details: { cached_tokens: 200 },
  }) +
  "data: [DONE]\n\n";

const TOOL_STREAM =
  chunk({ role: "assistant" }) +
  chunk({ reasoning_content: "Look up credits." }) +
  chunk({ tool_calls: [{ id: "call_a", type: "function", index: 0, function: { name: "list_credits", arguments: "" } }] }) +
  chunk({ tool_calls: [{ index: 0, function: { arguments: "{" } }] }) +
  chunk({ tool_calls: [{ index: 0, function: { arguments: '"hours": 72}' } }] }) +
  chunk({ tool_calls: [{ id: "call_b", type: "function", index: 1, function: { name: "get_account", arguments: "{}" } }] }) +
  chunk({}, { finish_reason: "tool_calls" }) +
  "data: [DONE]\n\n";

const base = { model: "accounts/fireworks/routers/kimi-k3p1-pro-ultrafast" };

describe("chatStream", () => {
  it("collects the thinking, the reply, the served model and the token counts", async () => {
    const { fn } = fakeFetch(TEXT_STREAM, { headers: { "x-firerouter-served-model": "kimi-k3p1-pro-ultrafast" } });
    const r = await chatStream({ ...base, messages: [{ role: "user", content: "hi" }] }, { apiKey: "k", fetchImpl: fn });
    expect(r.content).toBe("END No N45,000 entered.");
    expect(r.reasoning).toBe("I need to check credits.");
    expect(r.servedModel).toBe("kimi-k3p1-pro-ultrafast");
    expect(r.finishReason).toBe("stop");
    expect(r.toolCalls).toEqual([]);
    expect(r.usage).toEqual({ promptTokens: 232, completionTokens: 109, reasoningTokens: 59, cachedTokens: 200 });
    expect(r.ttftMs).not.toBeNull();
    expect(r.ttftMs!).toBeLessThanOrEqual(r.totalMs);
  });

  it("joins tool call pieces by their index", async () => {
    const { fn } = fakeFetch(TOOL_STREAM);
    const r = await chatStream({ ...base, messages: [{ role: "user", content: "hi" }] }, { apiKey: "k", fetchImpl: fn });
    expect(r.finishReason).toBe("tool_calls");
    expect(r.toolCalls).toEqual([
      { id: "call_a", type: "function", function: { name: "list_credits", arguments: '{"hours": 72}' } },
      { id: "call_b", type: "function", function: { name: "get_account", arguments: "{}" } },
    ]);
  });

  it("reads lines that arrive split across network pieces", async () => {
    const { fn } = fakeFetch(TEXT_STREAM + "", { pieceSize: 7 });
    const r = await chatStream({ ...base, messages: [{ role: "user", content: "hi" }] }, { apiKey: "k", fetchImpl: fn });
    expect(r.content).toBe("END No N45,000 entered.");
    expect(r.reasoning).toBe("I need to check credits.");
  });

  it("sends the key, the session id for the prompt cache, and the thinking back unchanged", async () => {
    const { fn, calls } = fakeFetch(TEXT_STREAM);
    const messages: ChatMessage[] = [
      { role: "system", content: "handbook" },
      { role: "user", content: "hi" },
      {
        role: "assistant",
        content: "",
        reasoning_content: "earlier thinking",
        tool_calls: [{ id: "call_a", type: "function", function: { name: "get_account", arguments: "{}" } }],
      },
      { role: "tool", tool_call_id: "call_a", content: '{"found":true}' },
    ];
    await chatStream(
      { ...base, messages, tools: [{ type: "function" }], sessionId: "ATUid_1", maxTokens: 4096, temperature: 1 },
      { apiKey: "secret-key", fetchImpl: fn },
    );
    expect(calls[0].url).toBe("https://api.fireworks.ai/inference/v1/chat/completions");
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer secret-key");
    expect(headers["x-session-affinity"]).toBe("ATUid_1");
    const body = JSON.parse(String(calls[0].init.body));
    expect(body).toMatchObject({ model: base.model, stream: true, max_tokens: 4096, temperature: 1 });
    expect(body.messages[2].reasoning_content).toBe("earlier thinking");
    expect(body.tools).toEqual([{ type: "function" }]);
  });

  it("sends tool_choice only when one is asked for", async () => {
    const asked = fakeFetch(TEXT_STREAM);
    await chatStream(
      { ...base, messages: [{ role: "user", content: "hi" }], tools: [{ type: "function" }], toolChoice: "none" },
      { apiKey: "k", fetchImpl: asked.fn },
    );
    expect(JSON.parse(String(asked.calls[0].init.body)).tool_choice).toBe("none");

    const plain = fakeFetch(TEXT_STREAM);
    await chatStream({ ...base, messages: [{ role: "user", content: "hi" }] }, { apiKey: "k", fetchImpl: plain.fn });
    expect(JSON.parse(String(plain.calls[0].init.body))).not.toHaveProperty("tool_choice");
  });

  it("throws a ModelError with the status when the API refuses", async () => {
    const { fn } = fakeFetch('{"error":{"message":"forbidden"}}', { status: 403 });
    const p = chatStream({ ...base, messages: [{ role: "user", content: "hi" }] }, { apiKey: "k", fetchImpl: fn });
    await expect(p).rejects.toBeInstanceOf(ModelError);
    await expect(p).rejects.toMatchObject({ status: 403 });
  });

  it("throws when the stream carries an error event", async () => {
    const { fn } = fakeFetch('data: {"error":{"message":"overloaded"}}\n\n');
    const p = chatStream({ ...base, messages: [{ role: "user", content: "hi" }] }, { apiKey: "k", fetchImpl: fn });
    await expect(p).rejects.toThrow(/overloaded/);
  });
});
