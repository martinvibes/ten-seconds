// DemoPay: a fictional wallet. Every account, name, number and payment is made up.
// The account is chosen by the last digit of the caller's phone number.
// Tools are bound to the caller's own number: the model can never pick a phone.

import data from "../../data/demopay_accounts.json";

type CreditStatus = "completed" | "pending" | "reversed";
type CreditRow = {
  id: string;
  amount: number;
  sender: string;
  at: string;
  day_offset: number;
  status: CreditStatus;
};
type AccountRow = { name: string; status: string; language: string; credits: CreditRow[] };

const ACCOUNTS = data.accounts as unknown as Record<string, AccountRow>;
const NO_ACCOUNT = "No DemoPay account for this number.";
const LAGOS_OFFSET_MS = 60 * 60 * 1000; // Lagos is UTC+1 all year.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type Account = { name: string; status: string; language: string };
export type CreditView = {
  id: string;
  amount: string;
  sender: string;
  when: string;
  status: CreditStatus;
  time: Date;
};
export type ToolContext = { phone: string; now: Date };
export type ToolResult = Record<string, unknown>;

export function formatNaira(amount: number): string {
  return `N${new Intl.NumberFormat("en-US").format(amount)}`;
}

function accountRow(phone: string): AccountRow | null {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  return ACCOUNTS[digits[digits.length - 1]] ?? null;
}

export function accountForPhone(phone: string): Account | null {
  const row = accountRow(phone);
  return row ? { name: row.name, status: row.status, language: row.language } : null;
}

function lagosDay(d: Date): { y: number; m: number; day: number } {
  const t = new Date(d.getTime() + LAGOS_OFFSET_MS);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), day: t.getUTCDate() };
}

function lagosTime(y: number, m: number, day: number, hhmm: string): Date {
  const [hh, mm] = hhmm.split(":").map(Number);
  return new Date(Date.UTC(y, m, day, hh, mm) - LAGOS_OFFSET_MS);
}

function creditTime(row: CreditRow, now: Date): Date {
  const { y, m, day } = lagosDay(now);
  let t = lagosTime(y, m, day - row.day_offset, row.at);
  // Never show money from the future: a "today" time still to come counts as yesterday's.
  if (row.day_offset === 0 && t.getTime() > now.getTime()) t = lagosTime(y, m, day - 1, row.at);
  return t;
}

function whenLabel(t: Date, now: Date): string {
  const a = lagosDay(now);
  const b = lagosDay(t);
  const daysAgo = Math.round((Date.UTC(a.y, a.m, a.day) - Date.UTC(b.y, b.m, b.day)) / 86_400_000);
  const local = new Date(t.getTime() + LAGOS_OFFSET_MS);
  const hhmm = `${String(local.getUTCHours()).padStart(2, "0")}:${String(local.getUTCMinutes()).padStart(2, "0")}`;
  if (daysAgo === 0) return `today ${hhmm}`;
  if (daysAgo === 1) return `yesterday ${hhmm}`;
  return `${b.day} ${MONTHS[b.m]} ${hhmm}`;
}

function allCredits(row: AccountRow, now: Date): CreditView[] {
  return row.credits
    .map((c) => {
      const time = creditTime(c, now);
      return {
        id: c.id,
        amount: formatNaira(c.amount),
        sender: c.sender,
        when: whenLabel(time, now),
        status: c.status,
        time,
      };
    })
    .sort((p, q) => q.time.getTime() - p.time.getTime());
}

/** Credits into the caller's DemoPay in the last `hours` hours, newest first. */
export function listCredits(phone: string, now: Date, hours: number): CreditView[] {
  const row = accountRow(phone);
  if (!row) return [];
  const since = now.getTime() - hours * 3_600_000;
  return allCredits(row, now).filter(
    (c) => c.time.getTime() >= since && c.time.getTime() <= now.getTime(),
  );
}

// Deterministic 4-digit references, so a repeated request gets the same code.
function reference(prefix: string, key: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${prefix}-${1000 + (h % 9000)}`;
}

export const DEMOPAY_TOOLS = [
  {
    type: "function",
    function: {
      name: "get_account",
      description:
        "Look up the caller's DemoPay account: name, status (active or frozen) and language. " +
        "The caller's own phone number is used automatically.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "list_credits",
      description:
        "List money that entered the caller's DemoPay, newest first: credit id, amount, sender, " +
        "when it entered (Lagos time) and status (completed, pending or reversed).",
      parameters: {
        type: "object",
        properties: {
          hours: {
            type: "integer",
            description: "How many hours back to look, 1 to 720. Use at least 72 for a sent-by-mistake claim.",
          },
        },
        required: ["hours"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "record_scam_report",
      description: "Record a scam report for the caller. Returns a reference code to show them.",
      parameters: {
        type: "object",
        properties: {
          scam_number: { type: "string", description: "The phone number that contacted the caller, if given." },
          claimed_amount: { type: "integer", description: "The amount in naira the scammer claimed, if any." },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "request_reversal",
      description:
        "Ask DemoPay to return a completed credit to its sender, so the customer never sends money back " +
        "by hand. Returns a reference code and how many hours it takes.",
      parameters: {
        type: "object",
        properties: {
          credit_id: { type: "string", description: "The id of a completed credit from list_credits, like C-7202." },
        },
        required: ["credit_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "freeze_account",
      description:
        "Lock the caller's DemoPay so no money can leave it. Use it first if they already shared a PIN, " +
        "password or one-time code. Returns a reference code.",
      parameters: { type: "object", properties: {} },
    },
  },
] as const;

export type ToolName = (typeof DEMOPAY_TOOLS)[number]["function"]["name"];
export const ACTION_TOOLS: readonly string[] = ["record_scam_report", "request_reversal", "freeze_account"];

function parseArgs(json: string): Record<string, unknown> | null {
  if (!json || !json.trim()) return {};
  try {
    const v = JSON.parse(json);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Run one DemoPay tool for the caller. Never throws: problems come back as { error }. */
export function runTool(name: string, argsJson: string, ctx: ToolContext): ToolResult {
  const args = parseArgs(argsJson);
  if (!args) return { error: "The arguments were not valid JSON." };
  const row = accountRow(ctx.phone);

  switch (name) {
    case "get_account":
      return row
        ? { found: true, name: row.name, status: row.status, language: row.language }
        : { found: false, message: NO_ACCOUNT };

    case "list_credits": {
      if (!row) return { found: false, message: NO_ACCOUNT };
      const asked = Math.trunc(Number(args.hours));
      const hours = Number.isFinite(asked) && asked > 0 ? Math.min(asked, 720) : 72;
      const credits = listCredits(ctx.phone, ctx.now, hours).map(({ time: _time, ...rest }) => rest);
      return { hours, credits };
    }

    case "record_scam_report": {
      const scamNumber = typeof args.scam_number === "string" ? args.scam_number.trim() : "";
      const claimed = Number(args.claimed_amount);
      const result: ToolResult = {
        recorded: true,
        reference: reference("SR", `${ctx.phone}|${scamNumber}|${Number.isFinite(claimed) ? claimed : ""}`),
      };
      if (scamNumber) result.scam_number = scamNumber;
      if (Number.isFinite(claimed) && claimed > 0) result.claimed_amount = formatNaira(claimed);
      return result;
    }

    case "request_reversal": {
      if (!row) return { error: NO_ACCOUNT };
      const id = typeof args.credit_id === "string" ? args.credit_id.trim().toUpperCase() : "";
      const credit = allCredits(row, ctx.now).find((c) => c.id === id);
      if (!credit) return { error: `No credit ${id || "(none given)"} on this account.` };
      if (credit.status === "pending") {
        return { error: `${id} is still pending. It has not arrived, so there is nothing to return yet.` };
      }
      if (credit.status === "reversed") return { error: `${id} was already returned to its sender.` };
      return {
        reference: reference("RV", `${ctx.phone}|${id}`),
        credit_id: id,
        amount: credit.amount,
        sender: credit.sender,
        return_within_hours: 24,
      };
    }

    case "freeze_account":
      if (!row) return { error: NO_ACCOUNT };
      return { reference: reference("FZ", ctx.phone), status: "frozen" };

    default:
      return { error: `Unknown tool ${name}.` };
  }
}
