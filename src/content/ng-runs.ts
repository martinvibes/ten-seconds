// The Nigerian test runs, read from the raw result files when the site is built,
// so the docs always show exactly what the files say. Server only.

import { readFileSync } from "node:fs";
import { join } from "node:path";

export type CaseResult = {
  id: string;
  title: string;
  passed: boolean;
  /** Seconds for each request the test sent, in order. */
  seconds: number[];
  kinds: string[];
  lastScreen: string;
  failures: string[];
};

export type NgRun = { file: string; label: string; results: CaseResult[]; passed: number; slowestSeconds: number };

const RUNS = [
  { file: "ng-2026-12-19T10-31-35-316Z.jsonl", label: "Run 1" },
  { file: "ng-2026-12-19T12-37-19-235Z.jsonl", label: "Run 2" },
  { file: "ng-2026-12-19T14-05-45-958Z.jsonl", label: "Run 3" },
];

type Row = {
  id: string;
  passed: boolean;
  failures: string[];
  requests: { reply: string; kind: string; ms: number }[];
};

export function loadNgRuns(): NgRun[] {
  const root = process.cwd();
  const cases = JSON.parse(readFileSync(join(root, "benchmark", "ng_ussd.json"), "utf8")) as {
    cases: { id: string; title: string }[];
  };
  const titles = new Map(cases.cases.map((c) => [c.id, c.title]));

  return RUNS.map(({ file, label }) => {
    const lines = readFileSync(join(root, "benchmark", "results", "stage2", file), "utf8").split("\n").filter(Boolean);
    const results = lines.map((line) => {
      const r = JSON.parse(line) as Row;
      return {
        id: r.id,
        title: titles.get(r.id) ?? r.id,
        passed: r.passed,
        seconds: r.requests.map((q) => q.ms / 1000),
        kinds: r.requests.map((q) => q.kind),
        lastScreen: r.requests[r.requests.length - 1]?.reply ?? "",
        failures: r.failures,
      };
    });
    // A request answered by pressing 1 after the holding screen is not a model turn: leave it out of "slowest".
    const slowest = Math.max(...results.flatMap((r) => r.seconds.filter((_, i) => r.kinds[i] !== "hold")));
    return { file, label, results, passed: results.filter((r) => r.passed).length, slowestSeconds: slowest };
  });
}
