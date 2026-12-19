import { describe, expect, it } from "vitest";
import { extractFigures, unsupportedFigures } from "../src/lib/figures";

describe("extractFigures", () => {
  it("finds amounts written in different ways", () => {
    expect(extractFigures("N45,000 or 45000 or 45k or ₦3,200 or N1.5k").amounts).toEqual([45000, 45000, 45000, 3200, 1500]);
  });

  it("finds times, phone numbers and references without counting them as amounts", () => {
    const f = extractFigures("At 9:14 call 0800 000 0000 or 08030001199. Reference: RV-2041.");
    expect(f.times).toEqual(["09:14"]);
    expect(f.phones).toEqual(["08000000000", "08030001199"]);
    expect(f.refs).toEqual(["RV-2041"]);
    expect(f.amounts).toEqual([]);
  });

  it("ignores small menu numbers and hours", () => {
    expect(extractFigures("1 From A. Bello\n2 From C. Okeke. Within 24 hours.").amounts).toEqual([]);
  });
});

describe("unsupportedFigures", () => {
  const evidence = [
    '{"credits":[{"id":"C-7101","amount":"N3,200","sender":"K. Danjuma","when":"today 09:14"}]}',
    "Customer: one man say he send me 45000 by mistake",
    "Help line: 0800 000 0000",
  ];

  it("accepts a reply whose figures all come from the evidence", () => {
    const reply = "No N45,000 entered today. Last credit: N3,200 at 09:14. Call 0800 000 0000.";
    expect(unsupportedFigures(reply, evidence)).toEqual([]);
  });

  it("flags a made-up amount, time, phone number or reference", () => {
    const reply = "N50,000 entered at 10:02. Call 08099999999. Reference: RV-1111.";
    expect(unsupportedFigures(reply, evidence)).toEqual(["N50,000", "10:02", "08099999999", "RV-1111"]);
  });
});
