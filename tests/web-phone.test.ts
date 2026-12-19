import { describe, expect, it } from "vitest";
import type { Step, TurnResult } from "../src/lib/engine";
import { FIXED_SCREENS } from "../src/lib/screens";
import { MemoryStore } from "../src/lib/store";
import type { RunTurn } from "../src/lib/ussd";
import { DEMO_CALLERS, respondToWebPhone, type PhoneEvent, type WebPhoneOptions } from "../src/lib/web-phone";

const SITE = "https://ten-seconds.vercy.fun";

function options(over: Partial<WebPhoneOptions> = {}) {
  let modelRuns = 0;
  const makeRunTurn = (onStep: (step: Step) => void): RunTurn => async () => {
    modelRuns++;
    onStep({ label: "Looked up account", kind: "lookup", startMs: 0, endMs: 0 });
    onStep({ label: "Thought and wrote the reply", kind: "model", startMs: 0, endMs: 1200 });
    return { reply: "END No N45,000 entered your DemoPay.", outcome: "answered", history: [], steps: [], tools: [], calls: [], redacted: [], totalMs: 1200 } as TurnResult;
  };
  const opts: WebPhoneOptions = {
    store: new MemoryStore(),
    makeRunTurn,
    waitUntil: () => {},
    allowedOrigins: [SITE],
    holdAfterMs: 500,
    pollEveryMs: 5,
    ...over,
  };
  return { opts, modelRuns: () => modelRuns };
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://api.example.test/api/phone", {
    method: "POST",
    headers: { "content-type": "application/json", origin: SITE, "x-forwarded-for": "203.0.113.7", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function events(res: Response): Promise<PhoneEvent[]> {
  const text = await res.text();
  return text
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as PhoneEvent);
}

const CALLER = DEMO_CALLERS[0].phone;

describe("respondToWebPhone", () => {
  it("answers a preflight from the website with CORS headers", async () => {
    const { opts } = options();
    const res = await respondToWebPhone(new Request("https://api.example.test/api/phone", { method: "OPTIONS", headers: { origin: SITE } }), opts);
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe(SITE);
  });

  it("shows the menu on dial without running the model", async () => {
    const { opts, modelRuns } = options();
    const res = await respondToWebPhone(post({ sessionId: "web-abcdef12", phoneNumber: CALLER, text: "" }), opts);
    expect(res.headers.get("access-control-allow-origin")).toBe(SITE);
    const all = await events(res);
    expect(all.at(-1)).toMatchObject({ type: "screen", reply: FIXED_SCREENS.menu, kind: "menu" });
    expect(modelRuns()).toBe(0);
  });

  it("streams each step as it happens, then the screen", async () => {
    const { opts } = options();
    const res = await respondToWebPhone(post({ sessionId: "web-abcdef12", phoneNumber: CALLER, text: "someone sent me 45000 by mistake" }), opts);
    expect(res.headers.get("content-type")).toMatch(/ndjson/);
    const all = await events(res);
    expect(all.map((e) => e.type)).toEqual(["step", "step", "screen"]);
    expect(all[0]).toMatchObject({ type: "step", step: { label: "Looked up account" } });
    expect(all[2]).toMatchObject({ type: "screen", reply: "END No N45,000 entered your DemoPay.", kind: "answer" });
  });

  it("only takes the demo's made-up callers", async () => {
    const { opts, modelRuns } = options();
    const res = await respondToWebPhone(post({ sessionId: "web-abcdef12", phoneNumber: "+2348031234567", text: "hi" }), opts);
    expect(res.status).toBe(400);
    expect(modelRuns()).toBe(0);
  });

  it("refuses other websites", async () => {
    const { opts, modelRuns } = options();
    const res = await respondToWebPhone(post({ sessionId: "web-abcdef12", phoneNumber: CALLER, text: "hi" }, { origin: "https://evil.example" }), opts);
    expect(res.status).toBe(403);
    expect(modelRuns()).toBe(0);
  });

  it("rejects a malformed body", async () => {
    const { opts } = options();
    const res = await respondToWebPhone(post("not json"), opts);
    expect(res.status).toBe(400);
  });

  it("slows down one visitor who sends too many requests, and says when to try again", async () => {
    const { opts } = options({ perIpPer10Min: 2 });
    for (let i = 0; i < 2; i++) {
      const ok = await respondToWebPhone(post({ sessionId: `web-abcdef1${i}`, phoneNumber: CALLER, text: "" }), opts);
      expect(ok.status).toBe(200);
      await ok.text();
    }
    const res = await respondToWebPhone(post({ sessionId: "web-abcdef19", phoneNumber: CALLER, text: "" }), opts);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/minutes/);
  });
});
