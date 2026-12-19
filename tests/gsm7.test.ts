import { describe, expect, it } from "vitest";
import { gsm7Length, isGsm7, toPhoneText } from "../src/lib/gsm7";

describe("toPhoneText", () => {
  it("writes the naira sign as N", () => {
    expect(toPhoneText("₦45,000 entered")).toBe("N45,000 entered");
  });

  it("strips dots and tone marks from letters", () => {
    expect(toPhoneText("Ẹ ṣé, owó rẹ̀")).toBe("E se, owo re");
  });

  it("swaps curly quotes, long dashes and ellipses for plain ones", () => {
    expect(toPhoneText("Don’t send “any” money — wait…")).toBe(
      "Don't send \"any\" money - wait...",
    );
  });

  it("drops emoji and tidies the space they leave", () => {
    expect(toPhoneText("Do NOT send money 🚫 now")).toBe("Do NOT send money now");
    expect(toPhoneText("Do NOT send money 🚫")).toBe("Do NOT send money");
  });

  it("keeps line breaks, so menus still work", () => {
    expect(toPhoneText("Which one?\n1 From A. Bello\n2 From C. Okeke")).toBe(
      "Which one?\n1 From A. Bello\n2 From C. Okeke",
    );
  });
});

describe("gsm7Length", () => {
  it("counts plain letters once", () => {
    expect(gsm7Length("END hi")).toBe(6);
  });

  it("counts extension characters such as [ ] and € twice", () => {
    expect(gsm7Length("[x]")).toBe(5);
    expect(gsm7Length("€5")).toBe(3);
  });
});

describe("isGsm7", () => {
  it("accepts the basic phone alphabet", () => {
    expect(isGsm7("Yes, N45,000 from A. Bello entered at 10:02. Reference: RV-2041.")).toBe(true);
  });

  it("rejects the naira sign, tone marks and emoji", () => {
    expect(isGsm7("₦45,000")).toBe(false);
    expect(isGsm7("ẹ")).toBe(false);
    expect(isGsm7("ok 👍")).toBe(false);
  });
});
