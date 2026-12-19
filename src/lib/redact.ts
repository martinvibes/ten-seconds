// Hide PINs, one-time codes, passwords, BVNs and card numbers that a customer
// types into a question, before the model or any log sees them.

export type SecretKind = "PIN" | "one-time code" | "password" | "BVN" | "card number";

const HIDDEN = "[hidden]";
// Little words people put between the keyword and the secret: "pin is 1234", "otp na 4829".
const JOIN = String.raw`((?:\s*(?:[:=-]|\b(?:is|na|be|was|dey|number|no)\b))*\s*)`;

function kindOf(keyword: string): SecretKind {
  const k = keyword.toLowerCase();
  if (k === "pin") return "PIN";
  if (k === "bvn") return "BVN";
  if (k === "cvv") return "card number";
  if (k.startsWith("pass")) return "password";
  return "one-time code";
}

function luhnValid(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

export function redactSecrets(input: string): { text: string; found: SecretKind[] } {
  const found: SecretKind[] = [];
  const note = (kind: SecretKind) => {
    if (!found.includes(kind)) found.push(kind);
  };
  let text = input;

  // Card numbers anywhere: 13 to 19 digits, spaces or dashes allowed, valid check digit.
  text = text.replace(/\b(?:\d[ -]?){12,18}\d\b/g, (m) => {
    const digits = m.replace(/\D/g, "");
    if (digits.length < 13 || digits.length > 19 || !luhnValid(digits)) return m;
    note("card number");
    return HIDDEN;
  });

  // BVN: 11 digits after the word.
  text = text.replace(new RegExp(String.raw`\b(bvn)\b${JOIN}(\d{11})\b`, "gi"), (_m, kw, join) => {
    note(kindOf(kw));
    return `${kw}${join}${HIDDEN}`;
  });

  // Passwords: the next word after the keyword, letters or digits.
  text = text.replace(
    new RegExp(String.raw`\b(password|passcode|passwd)\b${JOIN}(?!\[hidden\])(\S{4,})`, "gi"),
    (_m, kw, join) => {
      note(kindOf(kw));
      return `${kw}${join}${HIDDEN}`;
    },
  );

  // PINs and codes after the keyword: "pin is 1234", "otp na 482913".
  text = text.replace(
    new RegExp(String.raw`\b(pin|otp|one[- ]?time (?:pass)?code|code|token|cvv)\b${JOIN}(\d{3,8})\b`, "gi"),
    (_m, kw, join) => {
      note(kindOf(kw));
      return `${kw}${join}${HIDDEN}`;
    },
  );

  // Secret before the keyword: "4821 na my pin".
  text = text.replace(
    /\b(\d{4,8})(\s+(?:is|na|be)\s+(?:my\s+)?(pin|otp|code|password))\b/gi,
    (_m, _digits, rest, kw) => {
      note(kindOf(kw));
      return `${HIDDEN}${rest}`;
    },
  );

  return { text, found };
}
