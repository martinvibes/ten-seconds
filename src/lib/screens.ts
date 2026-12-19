// Fixed screens. Each body (after "CON " or "END ") fits 160 phone characters.

export const HELP_LINE = "0800 000 0000";

export const FIXED_SCREENS = {
  menu:
    "CON DemoPay demo help. Type your question in your own words, or reply:\n" +
    "1 Did this money enter?\n2 Report a scam\n3 Change language",
  askAmount: "CON How much did the caller say they sent you? Type the amount, for example 45000.",
  askScamNumber: "CON Type the phone number of the person who tried to scam you.",
  language: "CON Choose a language:\n1 English\n2 Pidgin",
  hold: "CON Still checking your account. Do not send any money yet.\n1 Show my answer",
  fallback:
    "END We could not finish checking. Do NOT send money to anyone until you confirm. " +
    `Dial again in 2 minutes or call ${HELP_LINE}.`,
  outside:
    `END This line cannot help with that. For other questions call ${HELP_LINE}, ` +
    "open day and night. Never share your PIN with anyone.",
  ended: "END This session has ended. Dial again to ask another question.",
} as const;

export type ReplyType = "CON" | "END";

/** Split "CON ..." or "END ..." into its type and the text the phone shows. */
export function parseReply(reply: string): { type: ReplyType | null; body: string } {
  const m = /^\s*(CON|END)\s+([\s\S]*)$/.exec(reply);
  if (!m) return { type: null, body: reply.trim() };
  return { type: m[1] as ReplyType, body: m[2].trim() };
}
