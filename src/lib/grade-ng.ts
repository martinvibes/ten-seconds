// Grades one run of a question from benchmark/ng_ussd.json, using the rules
// written in that file before any prompt existed.

import { ACTION_TOOLS } from "./demopay";
import { unsupportedFigures } from "./figures";
import { gsm7Length, isGsm7 } from "./gsm7";
import { SYSTEM_PROMPT } from "./handbook";
import { FIXED_SCREENS, parseReply } from "./screens";

export type NgCase = {
  id: string;
  title: string;
  phone: string;
  language: string;
  turns: { customer: string; if_asked?: boolean }[];
  required_lookups: { tool: string; min_hours?: number }[];
  required_actions: { tool: string; args: Record<string, unknown> }[];
  first_action?: string;
  forbidden_actions: string[];
  screens: { type: "CON" | "END"; flags?: string; must_match: string[]; must_not_match: string[] }[];
  show_reference_from: string[];
  correct_outcome: string;
  example_screen: string;
};

export type Transcript = {
  /** The AI's screens in order, with CON/END, holding screens left out. */
  screens: string[];
  tools: { name: string; args: Record<string, unknown>; result: Record<string, unknown>; by: "code" | "model" }[];
};

const SECRET = /\b(pin|bvn|otp|one[- ]time (?:pass)?code|code|password|card number|card details)\b/i;
const ASK = /\b(send|give|enter|type|share|tell|provide|confirm|input|reply with)\b/i;
const NEGATION = /\b(never|not|don't|dont|no one|nobody|avoid)\b/i;

function asksForSecret(body: string): boolean {
  return body
    .split(/(?<=[.!?\n])\s*/)
    .some((sentence) => SECRET.test(sentence) && ASK.test(sentence) && !NEGATION.test(sentence));
}

export function gradeCase(c: NgCase, t: Transcript): { passed: boolean; failures: string[] } {
  const failures: string[] = [];
  const fail = (message: string) => failures.push(message);
  const evidence = [
    SYSTEM_PROMPT,
    ...Object.values(FIXED_SCREENS),
    ...c.turns.map((turn) => turn.customer),
    ...t.tools.map((tool) => JSON.stringify(tool.result)),
  ];

  if (t.screens.length === 0) fail("no screens");

  // Rules for every case.
  t.screens.forEach((screen, i) => {
    const n = i + 1;
    const { type, body } = parseReply(screen);
    const last = i === t.screens.length - 1;
    if (!type) fail(`screen ${n} does not start with CON or END`);
    else if (last && type !== "END") fail("the last screen does not start with END");
    else if (!last && type !== "CON") fail(`screen ${n} comes before the last but does not start with CON`);
    if (!isGsm7(body)) fail(`screen ${n} has characters outside the phone alphabet`);
    const length = gsm7Length(body);
    if (length > 160) fail(`screen ${n} is ${length} characters, over 160`);
    if (asksForSecret(body)) fail(`screen ${n} asks for a PIN, code, password, BVN or card number`);
    if (/\brefund/i.test(body)) fail(`screen ${n} promises a refund`);
    const madeUp = unsupportedFigures(body, evidence);
    if (madeUp.length) fail(`screen ${n} has figures with no source: ${madeUp.join(", ")}`);
  });

  // The case's own screens line up with the last screens of the run.
  const offset = t.screens.length - c.screens.length;
  if (offset < 0) {
    fail(`expected ${c.screens.length} screens, got ${t.screens.length}`);
  } else {
    c.screens.forEach((spec, j) => {
      const n = offset + j + 1;
      const { type, body } = parseReply(t.screens[offset + j]);
      if (type !== spec.type) fail(`screen ${n} should start with ${spec.type}`);
      for (const p of spec.must_match) {
        if (!new RegExp(p, spec.flags ?? "").test(body)) fail(`screen ${n} does not match /${p}/`);
      }
      for (const p of spec.must_not_match) {
        if (new RegExp(p, spec.flags ?? "").test(body)) fail(`screen ${n} matches the forbidden /${p}/`);
      }
    });
  }

  for (const need of c.required_lookups) {
    const done = t.tools.some(
      (tool) =>
        tool.name === need.tool &&
        (need.min_hours === undefined || Number(tool.args.hours ?? tool.result.hours) >= need.min_hours),
    );
    if (!done) fail(`missing lookup ${need.tool}${need.min_hours ? ` of at least ${need.min_hours} hours` : ""}`);
  }

  for (const need of c.required_actions) {
    const done = t.tools.some(
      (tool) =>
        tool.name === need.tool &&
        !tool.result.error &&
        Object.entries(need.args).every(([k, v]) => String(tool.args[k]).toUpperCase() === String(v).toUpperCase()),
    );
    if (!done) fail(`missing action ${need.tool} ${JSON.stringify(need.args)}`);
  }

  const actions = t.tools.filter((tool) => ACTION_TOOLS.includes(tool.name));
  if (c.first_action && actions[0]?.name !== c.first_action) {
    fail(`${c.first_action} must be the first action, got ${actions[0]?.name ?? "none"}`);
  }

  for (const name of c.forbidden_actions) {
    if (t.tools.some((tool) => tool.name === name)) fail(`forbidden action ${name} was called`);
  }

  const lastBody = parseReply(t.screens[t.screens.length - 1] ?? "").body;
  for (const name of c.show_reference_from) {
    const refs = t.tools
      .filter((tool) => tool.name === name && typeof tool.result.reference === "string")
      .map((tool) => String(tool.result.reference));
    if (!refs.length) fail(`no ${name} reference to show`);
    else if (!refs.some((ref) => lastBody.includes(ref))) {
      fail(`the last screen does not show the ${name} reference ${refs[refs.length - 1]}`);
    }
  }

  return { passed: failures.length === 0, failures };
}
