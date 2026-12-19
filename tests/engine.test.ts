import { describe, expect, it } from "vitest";
import { answerTurn, type LlmCaller } from "../src/lib/engine";
import type { ChatMessage, ChatRequest, ModelCall } from "../src/lib/fireworks";
import { FIXED_SCREENS } from "../src/lib/screens";

const NOW = new Date("2026-12-19T13:00:00+01:00");
const MODEL = "accounts/fireworks/routers/kimi-k3p1-pro-ultrafast";

type Script = Partial<ModelCall> | ((req: ChatRequest) => Promise<ModelCall>);

function scripted(script: Script[]) {
  const requests: { sessionId?: string; toolChoice?: string; messages: ChatMessage[] }[] = [];
  const llm: LlmCaller = async (req) => {
    requests.push({ sessionId: req.sessionId, toolChoice: req.toolChoice, messages: JSON.parse(JSON.stringify(req.messages)) });
    const step = script[Math.min(requests.length - 1, script.length - 1)];
    if (typeof step === "function") return step(req);
    return {
      model: req.model,
      servedModel: "fake-model",
      content: "",
      reasoning: "",
      toolCalls: [],
      finishReason: "stop",
      ttftMs: 1,
      totalMs: 2,
      usage: null,
      ...step,
    };
  };
  return { llm, requests };
}

const turn = (over: Partial<Parameters<typeof answerTurn>[0]> & { llm: LlmCaller }) =>
  answerTurn({
    sessionId: "ATUid_test",
    phone: "+2348010000001",
    now: NOW,
    history: [],
    userText: "one man say he send me 45000 by mistake make i send am back",
    model: MODEL,
    ...over,
  });

const toolMessages = (messages: ChatMessage[]) =>
  messages.filter((m): m is Extract<ChatMessage, { role: "tool" }> => m.role === "tool");

describe("answerTurn", () => {
  it("looks up the account and 72 hours of credits before the model thinks", async () => {
    const { llm, requests } = scripted([{ content: "END No N45,000 entered your DemoPay today." }]);
    const r = await turn({ llm });

    const first = requests[0].messages;
    expect(first[0].role).toBe("system");
    expect(first[1]).toMatchObject({ role: "user" });
    expect(first[1].content).toContain("one man say he send me 45000");
    const tools = toolMessages(first).map((m) => JSON.parse(m.content));
    expect(tools[0]).toMatchObject({ found: true, name: "Titi Adeyemi" });
    expect(tools[1]).toMatchObject({ hours: 72 });
    expect(r.tools.slice(0, 2).map((t) => [t.name, t.by])).toEqual([
      ["get_account", "code"],
      ["list_credits", "code"],
    ]);
    expect(r.reply).toBe("END No N45,000 entered your DemoPay today.");
    expect(r.outcome).toBe("answered");
    expect(r.steps.map((s) => s.label)).toEqual(
      expect.arrayContaining(["Looked up account", "Checked credits, last 72 hours"]),
    );
  });

  it("runs the tools the model asks for and passes its thinking back on the next call", async () => {
    const { llm, requests } = scripted([
      {
        reasoning: "It arrived, so reverse it.",
        toolCalls: [{ id: "call_x", type: "function", function: { name: "request_reversal", arguments: '{"credit_id":"C-7202"}' } }],
        finishReason: "tool_calls",
      },
      { content: "END Yes, N45,000 from A. Bello entered at 10:02. Do not send it back yourself." },
    ]);
    const r = await turn({ llm, phone: "+2348010000002" });

    const second = requests[1].messages;
    const assistant = second.find(
      (m) => m.role === "assistant" && m.tool_calls?.some((c) => c.id === "call_x"),
    ) as Extract<ChatMessage, { role: "assistant" }>;
    expect(assistant.reasoning_content).toBe("It arrived, so reverse it.");
    const reversal = JSON.parse(toolMessages(second).find((m) => m.tool_call_id === "call_x")!.content);
    expect(reversal.reference).toMatch(/^RV-\d{4}$/);
    expect(r.tools.find((t) => t.name === "request_reversal")).toMatchObject({ by: "model" });
    expect(r.calls).toHaveLength(2);
  });

  it("sends the same session id on every model call", async () => {
    const { llm, requests } = scripted([
      { toolCalls: [{ id: "c1", type: "function", function: { name: "freeze_account", arguments: "{}" } }] },
      { content: "END Locked." },
    ]);
    await turn({ llm, phone: "+2348010000005", userText: "I don already give am my OTP" });
    expect(requests.map((r) => r.sessionId)).toEqual(["ATUid_test", "ATUid_test"]);
  });

  it("hides a PIN before the model sees it", async () => {
    const { llm, requests } = scripted([{ content: "END Never share your PIN. Call 0800 000 0000." }]);
    const r = await turn({ llm, phone: "+2348010000006", userText: "my pin is 1234 check my balance" });
    expect(JSON.stringify(requests[0].messages)).not.toContain("1234");
    expect(r.redacted).toEqual(["PIN"]);
  });

  it("treats a reply with no CON or END as END and rewrites it in phone characters", async () => {
    const { llm } = scripted([{ content: "No ₦45,000 entered — do not send money." }]);
    const r = await turn({ llm });
    expect(r.reply).toBe("END No N45,000 entered - do not send money.");
  });

  it("keeps the conversation, so the caller can answer a CON question", async () => {
    const first = scripted([{ content: "CON Two payments of N10,000 came in today. Which one?\n1 From A. Bello, 08:40\n2 From C. Okeke, 11:15" }]);
    const t1 = await turn({ llm: first.llm, phone: "+2348010000000", userText: "somebody said he sent me 10000 by mistake" });
    expect(t1.reply).toMatch(/^CON /);

    const second = scripted([
      { toolCalls: [{ id: "c2", type: "function", function: { name: "request_reversal", arguments: '{"credit_id":"C-7001"}' } }] },
      { content: "END We will return the N10,000 from A. Bello within 24 hours." },
    ]);
    const t2 = await turn({ llm: second.llm, phone: "+2348010000000", history: t1.history, userText: "1" });
    const seen = second.requests[0].messages;
    expect(seen.some((m) => m.role === "assistant" && m.content.startsWith("CON Two payments"))).toBe(true);
    expect(seen[seen.length - 1]).toMatchObject({ role: "user" });
    // The lookups ran once, on the first turn only.
    expect(toolMessages(seen).filter((m) => m.content.includes('"found":true'))).toHaveLength(1);
    expect(t2.reply).toMatch(/^END /);
  });

  it("uses the safe fallback when the model call fails", async () => {
    const { llm } = scripted([
      async () => {
        throw new Error("HTTP 503");
      },
    ]);
    const r = await turn({ llm });
    expect(r.reply).toBe(FIXED_SCREENS.fallback);
    expect(r.outcome).toBe("fallback");
    expect(r.reason).toMatch(/503/);
  });

  it("gives up at its deadline instead of hanging", async () => {
    const { llm } = scripted([
      (req) =>
        new Promise<ModelCall>((_resolve, reject) => {
          req.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    ]);
    const started = Date.now();
    const r = await turn({ llm, deadlineMs: 60 });
    expect(Date.now() - started).toBeLessThan(2000);
    expect(r.reply).toBe(FIXED_SCREENS.fallback);
    expect(r.reason).toMatch(/time/i);
  });

  it("pauses before thinking when a test delay is forced", async () => {
    const { llm } = scripted([{ content: "END ok" }]);
    const r = await turn({ llm, forceDelayMs: 40 });
    expect(r.steps.some((s) => /forced delay/i.test(s.label))).toBe(true);
    expect(r.totalMs).toBeGreaterThanOrEqual(35);
  });

  it("stops after too many rounds of tool calls", async () => {
    const { llm, requests } = scripted([
      { toolCalls: [{ id: "c", type: "function", function: { name: "get_account", arguments: "{}" } }] },
    ]);
    const r = await turn({ llm });
    expect(r.outcome).toBe("fallback");
    expect(requests.length).toBeLessThanOrEqual(5);
  });

  it("asks for simple Pidgin when the caller chose Pidgin, and plain English otherwise", async () => {
    const pidgin = scripted([{ content: "END ok" }]);
    await turn({ llm: pidgin.llm, language: "pcm" });
    expect(pidgin.requests[0].messages[1].content).toMatch(/Reply in simple Nigerian Pidgin/);
    const english = scripted([{ content: "END ok" }]);
    await turn({ llm: english.llm });
    expect(english.requests[0].messages[1].content).not.toMatch(/Pidgin/);
  });

  it("reports each step as it happens", async () => {
    const seen: string[] = [];
    const { llm } = scripted([{ content: "END ok" }]);
    await turn({ llm, onStep: (s) => seen.push(s.label) });
    expect(seen[0]).toBe("Looked up account");
    expect(seen.length).toBeGreaterThanOrEqual(3);
  });
});

describe("screen checks", () => {
  const GOOD = "END No N45,000 entered your DemoPay. Do not send money.";
  const LONG = `END No N45,000 entered your DemoPay in the last 72 hours. ${"Do not send any money to anyone who calls you about it. ".repeat(3)}`.trim();
  const reversal = {
    toolCalls: [{ id: "r1", type: "function" as const, function: { name: "request_reversal", arguments: '{"credit_id":"C-7202"}' } }],
  };
  const NGOZI_LONG =
    "END Do not send it back by hand. We will return N45,000 to A. Bello within 24 hours. Ref RV-6295. " +
    "If anyone calls you again about this money, do not send anything and call our help line on 0800 000 0000.";
  const ngozi = { phone: "+2348010000002", userText: "someone sent me 45000 by mistake, should I send it back?" };

  it("checks a good screen once and sends it as written", async () => {
    const { llm, requests } = scripted([{ content: GOOD }]);
    const r = await turn({ llm });
    expect(requests).toHaveLength(1);
    expect(r.reply).toBe(GOOD);
    expect(r.steps.some((s) => s.kind === "check" && /checked the screen/i.test(s.label))).toBe(true);
  });

  it("asks the model once to rewrite a screen that breaks a rule, with tools switched off", async () => {
    const { llm, requests } = scripted([{ content: LONG }, { content: GOOD }]);
    const r = await turn({ llm });
    expect(requests).toHaveLength(2);
    expect(requests[1].toolChoice).toBe("none");
    const note = requests[1].messages[requests[1].messages.length - 1];
    expect(note.role).toBe("user");
    expect(note.content).toMatch(/not from the caller/i);
    expect(r.reply).toBe(GOOD);
    expect(r.calls.map((c) => c.purpose)).toEqual(["think", "repair"]);
    // The note and the broken draft stay out of the session's history.
    expect(JSON.stringify(r.history)).not.toMatch(/not from the caller/i);
    expect(r.history[r.history.length - 1]).toMatchObject({ role: "assistant", content: GOOD });
  });

  it("names a made-up amount in the rewrite note", async () => {
    const { llm, requests } = scripted([{ content: "END We will return N50,000 within 24 hours." }, { content: GOOD }]);
    const r = await turn({ llm });
    expect(requests[1].messages[requests[1].messages.length - 1].content).toContain("N50,000");
    expect(r.outcome).toBe("answered");
  });

  it("sends the safe answer when the rewrite still asks for a PIN", async () => {
    const { llm } = scripted([{ content: "END To check, send your PIN now." }, { content: "END Please enter your PIN to continue." }]);
    const r = await turn({ llm });
    expect(r.reply).toBe(FIXED_SCREENS.fallback);
    expect(r.outcome).toBe("fallback");
    expect(r.reason).toMatch(/secret/);
  });

  it("trims a final screen that is still too long, keeping the reference", async () => {
    const { llm } = scripted([reversal, { content: NGOZI_LONG }, { content: NGOZI_LONG }]);
    const r = await turn({ llm, ...ngozi });
    expect(r.outcome).toBe("answered");
    expect(r.reply).toBe("END Do not send it back by hand. We will return N45,000 to A. Bello within 24 hours. Ref RV-6295.");
    expect(r.steps.some((s) => /trimmed/i.test(s.label))).toBe(true);
  });

  it("skips the rewrite when too little time is left", async () => {
    const { llm, requests } = scripted([reversal, { content: NGOZI_LONG }]);
    const r = await turn({ llm, ...ngozi, deadlineMs: 1500 });
    expect(requests).toHaveLength(2);
    expect(r.reply).toBe("END Do not send it back by hand. We will return N45,000 to A. Bello within 24 hours. Ref RV-6295.");
  });

  it("never trims a question screen: it sends the safe answer instead", async () => {
    const longQuestion = `CON ${"Which payment do you mean, the first one or the second one that came in today? ".repeat(3)}`.trim();
    const { llm } = scripted([{ content: longQuestion }, { content: longQuestion }]);
    const r = await turn({ llm });
    expect(r.outcome).toBe("fallback");
    expect(r.reason).toMatch(/length/);
  });
});

