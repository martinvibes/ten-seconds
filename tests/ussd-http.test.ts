import { describe, expect, it } from "vitest";
import type { TurnResult } from "../src/lib/engine";
import { FIXED_SCREENS } from "../src/lib/screens";
import { MemoryStore, type Store } from "../src/lib/store";
import type { RunTurn, UssdDeps } from "../src/lib/ussd";
import { respondToUssd } from "../src/lib/ussd-http";

function deps(over: Partial<UssdDeps> = {}) {
  let modelRuns = 0;
  const runTurn: RunTurn = async () => {
    modelRuns++;
    return { reply: "END ok", outcome: "answered", history: [], steps: [], tools: [], calls: [], redacted: [], totalMs: 1 } as TurnResult;
  };
  const d: UssdDeps = { store: new MemoryStore(), runTurn, waitUntil: () => {}, holdAfterMs: 60, pollEveryMs: 5, ...over };
  return { d, modelRuns: () => modelRuns };
}

// What Africa's Talking sends: a form POST.
function atPost(fields: Record<string, string>) {
  return new Request("https://example.test/api/ussd/t0ken", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields).toString(),
  });
}

const DIAL = { sessionId: "ATUid_1", serviceCode: "*384*10010#", phoneNumber: "+2348010000001", networkCode: "62130", text: "" };

describe("respondToUssd", () => {
  it("answers an Africa's Talking form POST with the menu, as plain text", async () => {
    const { d } = deps();
    const res = await respondToUssd(atPost(DIAL), { token: "t0ken", expectedToken: "t0ken", deps: d });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^text\/plain/);
    expect(await res.text()).toBe(FIXED_SCREENS.menu);
  });

  it("refuses a wrong callback token and never runs the model", async () => {
    const { d, modelRuns } = deps();
    const res = await respondToUssd(atPost({ ...DIAL, text: "who sent me money" }), { token: "guess", expectedToken: "t0ken", deps: d });
    expect(res.status).toBe(403);
    expect(modelRuns()).toBe(0);
  });

  it("turns away a POST without sessionId or phoneNumber", async () => {
    const { d } = deps();
    const res = await respondToUssd(atPost({ text: "" }), { token: "t0ken", expectedToken: "t0ken", deps: d });
    expect(res.status).toBe(400);
    expect(await res.text()).toMatch(/^END /);
  });

  it("ends the session on impossibly long input without running the model", async () => {
    const { d, modelRuns } = deps();
    const res = await respondToUssd(atPost({ ...DIAL, text: "a".repeat(2001) }), { token: "t0ken", expectedToken: "t0ken", deps: d });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(FIXED_SCREENS.ended);
    expect(modelRuns()).toBe(0);
  });

  it("sends the safe answer, not an error, when the store fails", async () => {
    const broken: Store = {
      get: async () => {
        throw new Error("redis down");
      },
      set: async () => {},
      setIfAbsent: async () => true,
    };
    const { d } = deps({ store: broken });
    const res = await respondToUssd(atPost({ ...DIAL, text: "1" }), { token: "t0ken", expectedToken: "t0ken", deps: d });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(FIXED_SCREENS.fallback);
  });

  it("sends the safe answer before the phone network gives up when something hangs", async () => {
    const hanging: Store = { get: () => new Promise(() => {}), set: async () => {}, setIfAbsent: async () => true };
    const { d } = deps({ store: hanging });
    const started = Date.now();
    const res = await respondToUssd(atPost({ ...DIAL, text: "1" }), { token: "t0ken", expectedToken: "t0ken", deps: d, hardLimitMs: 50 });
    expect(await res.text()).toBe(FIXED_SCREENS.fallback);
    expect(Date.now() - started).toBeLessThan(1000);
  });
});
