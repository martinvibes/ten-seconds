// The made-up callers a visitor can pick on the website. A caller's last digit
// decides which fictional DemoPay account answers (data/demopay_accounts.json).
// Plain data, so the browser and the server can both import it.

export const DEMO_CALLERS = [
  {
    phone: "+2348010000001",
    name: "Titi",
    situation: "Nothing came in",
    ask: "one man say he send me 45000 by mistake make i send am back",
  },
  {
    phone: "+2348010000002",
    name: "Ngozi",
    situation: "N45,000 really arrived",
    ask: "someone sent me 45000 by mistake, should I send it back?",
  },
  {
    phone: "+2348010000003",
    name: "Musa",
    situation: "A smaller amount came in",
    ask: "a man says he sent me 45000 by mistake",
  },
  {
    phone: "+2348010000004",
    name: "Grace",
    situation: "The payment is still pending",
    ask: "someone says he sent me 45000 by mistake, did it enter?",
  },
  {
    phone: "+2348010000000",
    name: "Kemi",
    situation: "Two payments of the same amount",
    ask: "somebody said he sent me 10000 by mistake",
  },
  {
    phone: "+2348010000007",
    name: "Tunde",
    situation: "No DemoPay account",
    ask: "someone sent me 45000 by mistake",
  },
] as const;

export type DemoCaller = (typeof DEMO_CALLERS)[number];

/** Spaced like a Nigerian number, for display: +234 801 000 0001. */
export function displayNumber(phone: string): string {
  return phone.replace(/^\+234(\d{3})(\d{3})(\d{4})$/, "+234 $1 $2 $3");
}
