#!/usr/bin/env python3
"""Seconds a screen for one AfriVal results file, overall and for each half of the split.

Usage: python3 benchmark/speed.py benchmark/results/stage1/kimi-ultrafast.jsonl

"Seconds a screen" is conversation time divided by the screens the customer saw
(ask_customer and final_reply steps), as in the brief's Stage 1 script.
"""
from __future__ import annotations

import json
import pathlib
import statistics
import sys

SPLIT = json.loads(pathlib.Path(__file__).with_name("split.json").read_text())


def screens(row: dict) -> int:
    kinds = [(t.get("parsed") or {}).get("type") for t in row["trace"]]
    return max(1, sum(k in ("ask_customer", "final_reply") for k in kinds))


def report(label: str, rows: list[dict]) -> None:
    if not rows:
        print(f"{label}: no finished runs")
        return
    sec = sorted(r["latency_s"] / screens(r) for r in rows)
    p90 = statistics.quantiles(sec, n=10, method="inclusive")[8] if len(sec) > 1 else sec[0]
    print(
        f"{label}: finished {len(rows)} | passed {sum(bool(r['passed']) for r in rows)}"
        f" | seconds a screen: median {statistics.median(sec):.1f}, p90 {p90:.1f}, slowest {sec[-1]:.1f}"
        f" | over 10 s a screen: {sum(x > 10 for x in sec)} of {len(sec)}"
    )


def main() -> None:
    rows = [json.loads(line) for line in open(sys.argv[1]) if line.strip()]
    rows = [r for r in rows if r["channel"] == "ussd"]
    done = [r for r in rows if r["completed"]]
    if not done:
        sys.exit("No finished runs. First error: " + str(rows[0]["api_error"] if rows else "file is empty"))
    print(f"finished {len(done)} of {len(rows)}")
    report("all USSD", done)
    for part in ("dev", "test"):
        ids = set(SPLIT["channels"]["ussd"][part])
        report(f"{part} half", [r for r in done if r["case_id"] in ids])


if __name__ == "__main__":
    main()
