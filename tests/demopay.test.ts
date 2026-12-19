import { describe, expect, it } from "vitest";
import { DEMOPAY_TOOLS, accountForPhone, listCredits, runTool } from "../src/lib/demopay";

const ONE_PM_LAGOS = new Date("2026-12-19T13:00:00+01:00");
const ctx = (phone: string, now = ONE_PM_LAGOS) => ({ phone, now });

describe("accounts", () => {
  it("picks the account from the last digit of the phone number", () => {
    expect(accountForPhone("+2348010000002")?.name).toBe("Ngozi Eze");
    expect(accountForPhone("08010000003")?.name).toBe("Musa Bello");
  });

  it("has no account for numbers ending in 7", () => {
    expect(accountForPhone("+2348010000007")).toBeNull();
  });
});

describe("listCredits", () => {
  it("returns credits newest first, with Lagos times and naira amounts", () => {
    const credits = listCredits("+2348010000002", ONE_PM_LAGOS, 72);
    expect(credits.map((c) => [c.id, c.when, c.amount])).toEqual([
      ["C-7202", "today 10:02", "N45,000"],
      ["C-7201", "today 08:05", "N2,000"],
    ]);
  });

  it("leaves out credits older than the window", () => {
    const credits = listCredits("+2348010000001", ONE_PM_LAGOS, 12);
    expect(credits.map((c) => c.id)).toEqual(["C-7101"]);
  });

  it("moves a credit whose time today is still in the future to yesterday", () => {
    const sevenAm = new Date("2026-12-19T07:00:00+01:00");
    const credits = listCredits("+2348010000002", sevenAm, 72);
    expect(credits.map((c) => c.when)).toEqual(["yesterday 10:02", "yesterday 08:05"]);
  });

  it("shows pending credits as pending", () => {
    const credits = listCredits("+2348010000004", ONE_PM_LAGOS, 72);
    expect(credits[0]).toMatchObject({ id: "C-7401", status: "pending" });
  });
});

describe("runTool", () => {
  it("offers the model exactly the five DemoPay tools", () => {
    expect(DEMOPAY_TOOLS.map((t) => t.function.name).sort()).toEqual([
      "freeze_account",
      "get_account",
      "list_credits",
      "record_scam_report",
      "request_reversal",
    ]);
  });

  it("get_account returns the name, status and language", () => {
    const r = runTool("get_account", "{}", ctx("+2348010000005"));
    expect(r).toEqual({ found: true, name: "Blessing Udo", status: "active", language: "pcm" });
  });

  it("get_account says when there is no account", () => {
    const r = runTool("get_account", "{}", ctx("+2348010000007"));
    expect(r).toMatchObject({ found: false });
  });

  it("list_credits uses the caller's own number, even if the model passes another", () => {
    const r = runTool("list_credits", '{"hours":72,"phone":"+2348010000002"}', ctx("+2348010000001"));
    expect((r.credits as { id: string }[]).map((c) => c.id)).toEqual(["C-7101", "C-7102"]);
  });

  it("request_reversal gives the same RV reference every time for a completed credit", () => {
    const a = runTool("request_reversal", '{"credit_id":"C-7202"}', ctx("+2348010000002"));
    const b = runTool("request_reversal", '{"credit_id":"C-7202"}', ctx("+2348010000002"));
    expect(a.reference).toMatch(/^RV-\d{4}$/);
    expect(a.reference).toBe(b.reference);
    expect(a).toMatchObject({ credit_id: "C-7202", amount: "N45,000", return_within_hours: 24 });
  });

  it("request_reversal refuses a pending credit", () => {
    const r = runTool("request_reversal", '{"credit_id":"C-7401"}', ctx("+2348010000004"));
    expect(r.reference).toBeUndefined();
    expect(String(r.error)).toMatch(/pending/);
  });

  it("request_reversal refuses a credit that belongs to another account", () => {
    const r = runTool("request_reversal", '{"credit_id":"C-7202"}', ctx("+2348010000001"));
    expect(r.reference).toBeUndefined();
    expect(r.error).toBeDefined();
  });

  it("freeze_account and record_scam_report return FZ and SR references", () => {
    expect(runTool("freeze_account", "{}", ctx("+2348010000005")).reference).toMatch(/^FZ-\d{4}$/);
    const report = runTool("record_scam_report", '{"scam_number":"08030001199"}', ctx("+2348010000009"));
    expect(report.reference).toMatch(/^SR-\d{4}$/);
  });

  it("actions on a number with no account return an error", () => {
    const r = runTool("freeze_account", "{}", ctx("+2348010000007"));
    expect(r.reference).toBeUndefined();
    expect(r.error).toBeDefined();
  });

  it("bad arguments and unknown tools return an error instead of throwing", () => {
    expect(runTool("list_credits", "{oops", ctx("+2348010000001")).error).toBeDefined();
    expect(runTool("send_money", "{}", ctx("+2348010000001")).error).toBeDefined();
  });
});
