import { describe, expect, it } from "vitest";
import { gsm7Length, isGsm7 } from "../src/lib/gsm7";
import { FIXED_SCREENS, parseReply } from "../src/lib/screens";

describe("fixed screens", () => {
  it("every fixed screen starts with CON or END and fits 160 phone characters", () => {
    for (const [name, screen] of Object.entries(FIXED_SCREENS)) {
      const { type, body } = parseReply(screen);
      expect(type, name).not.toBeNull();
      expect(isGsm7(body), name).toBe(true);
      expect(gsm7Length(body), name).toBeLessThanOrEqual(160);
    }
  });

  it("the holding screen keeps the session open and offers 1", () => {
    expect(FIXED_SCREENS.hold).toMatch(/^CON /);
    expect(FIXED_SCREENS.hold).toMatch(/\n1 Show my answer$/);
  });

  it("the safe fallback ends the session and says not to send money", () => {
    expect(FIXED_SCREENS.fallback).toMatch(/^END /);
    expect(FIXED_SCREENS.fallback).toMatch(/Do NOT send money/);
  });
});

describe("parseReply", () => {
  it("splits the CON or END prefix from the screen text", () => {
    expect(parseReply("CON Which one?\n1 From A. Bello")).toEqual({
      type: "CON",
      body: "Which one?\n1 From A. Bello",
    });
    expect(parseReply("END Done.")).toEqual({ type: "END", body: "Done." });
  });

  it("tolerates spaces before the prefix", () => {
    expect(parseReply("  END Done.")).toEqual({ type: "END", body: "Done." });
  });

  it("returns a null type when the prefix is missing", () => {
    expect(parseReply("Hello")).toEqual({ type: null, body: "Hello" });
  });
});
