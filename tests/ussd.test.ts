import { describe, expect, it } from "vitest";
import type { TurnResult } from "../src/lib/engine";
import { FIXED_SCREENS } from "../src/lib/screens";
import { MemoryStore } from "../src/lib/store";
import { handleUssd, type RunTurn, type UssdDeps } from "../src/lib/ussd";

const PHONE = "+2348010000001";
const Q = "one man say he send me 45000 by mistake make i send am back";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function result(reply: string, extra: Partial<TurnResult> = {}): TurnResult {
  return {
    reply,
    outcome: "answered",
    history: [{ role: "assistant", content: reply }],
    steps: [],
    tools: [],
    calls: [],
    redacted: [],
    totalMs: 1,
    ...extra,
  };
}

function setup(runTurn: RunTurn, over: Partial<UssdDeps> = {}) {
  const background: Promise<unknown>[] = [];
  const deps: UssdDeps = {
    store: new MemoryStore(),
    runTurn,
    waitUntil: (p) => {
      background.push(p);
    },
    holdAfterMs: 60,
    pollEveryMs: 5,
    now: () => new Date("2026-12-19T13:00:00+01:00"),
    ...over,
  };
  const dial = (text: string, sessionId = "ATUid_1") =>
    handleUssd({ sessionId, serviceCode: "*384*123#", phoneNumber: PHONE, text }, deps);
  return { deps, dial, background };
}

describe("handleUssd", () => {
  it("shows the menu when the caller first dials", async () => {
    const { dial } = setup(async () => result("END x"));
    expect((await dial("")).reply).toBe(FIXED_SCREENS.menu);
  });

  it("answers a typed question in time", async () => {
    const calls: Parameters<RunTurn>[0][] = [];
    const { dial } = setup(async (args) => {
      calls.push(args);
      return result("END No N45,000 entered your DemoPay today.");
    });
    await dial("");
    const out = await dial(Q);
    expect(out.reply).toBe("END No N45,000 entered your DemoPay today.");
    expect(out.kind).toBe("answer");
    expect(calls[0]).toMatchObject({ phone: PHONE, userText: Q, history: [], language: "en" });
  });

  it("answers a question typed straight away, without the menu first", async () => {
    const { dial } = setup(async () => result("END ok"));
    expect((await dial(Q)).reply).toBe("END ok");
  });

  it("menu 1 asks for the amount, then checks it", async () => {
    const seen: string[] = [];
    const { dial } = setup(async (a) => {
      seen.push(a.userText);
      return result("END ok");
    });
    await dial("");
    expect((await dial("1")).reply).toBe(FIXED_SCREENS.askAmount);
    await dial("1*45000");
    expect(seen[0]).toContain("45000");
  });

  it("menu 2 asks for the scam number, then reports it", async () => {
    const seen: string[] = [];
    const { dial } = setup(async (a) => {
      seen.push(a.userText);
      return result("END ok");
    });
    await dial("");
    expect((await dial("2")).reply).toBe(FIXED_SCREENS.askScamNumber);
    await dial("2*08030001199");
    expect(seen[0]).toMatch(/report/i);
    expect(seen[0]).toContain("08030001199");
  });

  it("menu 3 lets the caller switch to Pidgin", async () => {
    const langs: string[] = [];
    const { dial } = setup(async (a) => {
      langs.push(a.language);
      return result("END ok");
    });
    await dial("");
    expect((await dial("3")).reply).toBe(FIXED_SCREENS.language);
    expect((await dial("3*2")).reply).toBe(FIXED_SCREENS.menu);
    await dial(`3*2*${Q}`);
    expect(langs).toEqual(["pcm"]);
  });

  it("sends the holding screen when time runs short, then the answer when the caller presses 1", async () => {
    const { dial, background } = setup(async () => {
      await sleep(150);
      return result("END Yes, N45,000 entered.");
    });
    const first = await dial(Q);
    expect(first.reply).toBe(FIXED_SCREENS.hold);
    expect(first.kind).toBe("hold");
    expect(background).toHaveLength(1);
    await sleep(120); // the caller reads the screen, then presses 1
    const second = await dial(`${Q}*1`);
    expect(second.reply).toBe("END Yes, N45,000 entered.");
  });

  it("after two holding screens, ends with the safe fallback", async () => {
    const { dial } = setup(() => new Promise<TurnResult>(() => {}), { holdAfterMs: 30 });
    expect((await dial(Q)).reply).toBe(FIXED_SCREENS.hold);
    expect((await dial(`${Q}*1`)).reply).toBe(FIXED_SCREENS.hold);
    const last = await dial(`${Q}*1*1`);
    expect(last.reply).toBe(FIXED_SCREENS.fallback);
    expect(last.kind).toBe("fallback");
  });

  it("never runs the same job twice when a request is repeated", async () => {
    let runs = 0;
    const { dial } = setup(async () => {
      runs++;
      await sleep(20);
      return result("END ok");
    });
    const [a, b] = await Promise.all([dial(Q), dial(Q)]);
    expect(runs).toBe(1);
    expect(a.reply).toBe("END ok");
    expect(b.reply).toBe("END ok");
  });

  it("continues the conversation after the AI asks a question", async () => {
    const calls: Parameters<RunTurn>[0][] = [];
    const firstHistory = [
      { role: "user" as const, content: "q" },
      { role: "assistant" as const, content: "CON Which one?\n1 From A. Bello" },
    ];
    const { dial } = setup(async (a) => {
      calls.push(a);
      return calls.length === 1
        ? result("CON Which one?\n1 From A. Bello", { history: firstHistory })
        : result("END Reversal requested.");
    });
    expect((await dial("somebody said he sent me 10000 by mistake")).reply).toMatch(/^CON Which one/);
    const out = await dial("somebody said he sent me 10000 by mistake*1");
    expect(out.reply).toBe("END Reversal requested.");
    expect(calls[1]).toMatchObject({ userText: "1", history: firstHistory });
  });

  it("answers a request that comes after the session ended with a short END screen", async () => {
    const { dial } = setup(async () => result("END ok"));
    await dial(Q);
    const out = await dial(`${Q}*1`);
    expect(out.reply).toBe(FIXED_SCREENS.ended);
    expect(FIXED_SCREENS.ended).toMatch(/^END /);
  });

  it("gives the safe fallback if the engine crashes", async () => {
    const { dial } = setup(async () => {
      throw new Error("boom");
    });
    const out = await dial(Q);
    expect(out.reply).toBe(FIXED_SCREENS.fallback);
  });
});
