import { describe, expect, it } from "vitest";
import { redactSecrets } from "../src/lib/redact";

describe("redactSecrets", () => {
  it("hides a PIN typed after the word pin", () => {
    const r = redactSecrets("my pin is 1234 check my balance");
    expect(r.text).toBe("my pin is [hidden] check my balance");
    expect(r.found).toEqual(["PIN"]);
  });

  it("hides a PIN typed before the word pin", () => {
    const r = redactSecrets("4821 na my pin");
    expect(r.text).toBe("[hidden] na my pin");
    expect(r.found).toEqual(["PIN"]);
  });

  it("hides a one-time code", () => {
    const r = redactSecrets("the otp na 482913");
    expect(r.text).toBe("the otp na [hidden]");
    expect(r.found).toEqual(["one-time code"]);
  });

  it("hides a card number", () => {
    const r = redactSecrets("card 4111 1111 1111 1111 expired");
    expect(r.text).toBe("card [hidden] expired");
    expect(r.found).toEqual(["card number"]);
  });

  it("hides a BVN", () => {
    const r = redactSecrets("my bvn is 22123456789");
    expect(r.text).toBe("my bvn is [hidden]");
    expect(r.found).toEqual(["BVN"]);
  });

  it("hides a password", () => {
    const r = redactSecrets("my password is mama2020 abeg");
    expect(r.text).toBe("my password is [hidden] abeg");
    expect(r.found).toEqual(["password"]);
  });

  it("keeps amounts and phone numbers", () => {
    const s = "one man say he send me 45000 by mistake, the number na 08030001199";
    expect(redactSecrets(s)).toEqual({ text: s, found: [] });
  });

  it("keeps a message that only mentions a code", () => {
    const s = "I don already give am my OTP";
    expect(redactSecrets(s)).toEqual({ text: s, found: [] });
  });
});
