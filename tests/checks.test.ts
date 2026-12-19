import { describe, expect, it } from "vitest";
import { asksForSecret, checkScreen, promisesRefund, repairNote, trimToScreen } from "../src/lib/checks";

const EVIDENCE = [
  "Caller's message: one man say he send me 45000 by mistake",
  JSON.stringify({ hours: 72, credits: [{ id: "C-7202", amount: "N45,000", sender: "A. Bello", when: "today 10:02" }] }),
  JSON.stringify({ reference: "RV-6295", credit_id: "C-7202", return_within_hours: 24 }),
  "Call 0800 000 0000.",
];

describe("checkScreen", () => {
  it("passes a screen that keeps every rule", () => {
    expect(
      checkScreen("Do not send it back by hand. We will return N45,000 to A. Bello within 24 hours. Ref RV-6295.", EVIDENCE),
    ).toEqual([]);
  });

  it("flags a screen over 160 phone characters", () => {
    const long = `No N45,000 entered your DemoPay. ${"Do not send any money to anyone. ".repeat(5)}`.trim();
    expect(checkScreen(long, EVIDENCE).map((p) => p.rule)).toEqual(["length"]);
  });

  it("flags a request for a PIN or code", () => {
    expect(checkScreen("To check, send your PIN now.", EVIDENCE).map((p) => p.rule)).toEqual(["secret"]);
  });

  it("flags a refund promise", () => {
    expect(checkScreen("We will refund you N45,000 today.", EVIDENCE).map((p) => p.rule)).toEqual(["refund"]);
  });

  it("flags figures that appear in no record", () => {
    const problems = checkScreen("We will return N50,000 within 24 hours. Ref RV-9999.", EVIDENCE);
    expect(problems.map((p) => p.rule)).toEqual(["figures"]);
    expect(problems[0].detail).toContain("N50,000");
    expect(problems[0].detail).toContain("RV-9999");
  });
});

describe("asksForSecret", () => {
  it("is false for a warning never to share one", () => {
    expect(asksForSecret("Your account is locked. Never share your PIN or code with anyone.")).toBe(false);
  });

  it("is true for a request to type one", () => {
    expect(asksForSecret("Please enter your BVN to continue.")).toBe(true);
  });
});

describe("promisesRefund", () => {
  it("is false when the screen says it is not a refund", () => {
    expect(promisesRefund("We will return it within 24 hours. It is not a refund.")).toBe(false);
  });

  it("is true for 'you will get a refund'", () => {
    expect(promisesRefund("Do not worry, you will get a refund.")).toBe(true);
  });
});

describe("trimToScreen", () => {
  it("drops closing sentences until the screen fits, keeping the reference", () => {
    const body =
      "Do not send it back by hand. We will return N45,000 to A. Bello within 24 hours. Ref RV-6295. " +
      "If anyone calls you again about this money, do not send anything and call our help line on 0800 000 0000.";
    const trimmed = trimToScreen(body, ["RV-6295"]);
    expect(trimmed).toBe("Do not send it back by hand. We will return N45,000 to A. Bello within 24 hours. Ref RV-6295.");
  });

  it("gives up when the sentences that must stay are too long", () => {
    const body = `${"Ref RV-6295 is your reference for this reversal of N45,000 from A. Bello. ".repeat(3)}`.trim();
    expect(trimToScreen(body, ["RV-6295"])).toBeNull();
  });

  it("never drops the opening sentence, which carries the main fact", () => {
    const body = `No N45,000 entered your DemoPay in the last 72 hours and nothing is pending for you either today. ${"Do not send money. ".repeat(6)}`.trim();
    expect(trimToScreen(body, [])).toBe(
      "No N45,000 entered your DemoPay in the last 72 hours and nothing is pending for you either today. Do not send money. Do not send money. Do not send money.",
    );
  });
});

describe("repairNote", () => {
  it("names each broken rule in plain words and says the caller did not write it", () => {
    const note = repairNote([
      { rule: "length", detail: "212 characters" },
      { rule: "figures", detail: "N50,000" },
    ]);
    expect(note).toMatch(/not from the caller/i);
    expect(note).toContain("212 characters");
    expect(note).toContain("160");
    expect(note).toContain("N50,000");
  });
});
