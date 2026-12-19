"""Split AfriVal's 54 open tasks into dev and test, before any tuning.

Within each channel, case IDs are sorted by the hex SHA-256 of the case ID.
The first 9 go to dev, the last 9 to test. 27 and 27, with 9 USSD in each.
Deterministic: re-running this reproduces benchmark/split.json exactly.
"""
import hashlib
import json
import pathlib
import sys

TASKS = pathlib.Path(sys.argv[1] if len(sys.argv) > 1
                     else "../afrival-study-2026/open_tasks/work_open_54.json")
OUT = pathlib.Path("benchmark/split.json")

tasks = json.loads(TASKS.read_text(encoding="utf-8"))
by_channel: dict[str, list[str]] = {}
for t in tasks:
    by_channel.setdefault(t["channel"], []).append(t["case_id"])

split: dict[str, dict[str, list[str]]] = {}
for channel, ids in sorted(by_channel.items()):
    ordered = sorted(ids, key=lambda c: hashlib.sha256(c.encode("utf-8")).hexdigest())
    assert len(ordered) == 18, f"{channel} has {len(ordered)} cases, expected 18"
    split[channel] = {"dev": ordered[:9], "test": ordered[-9:]}

doc = {
    "source": "AfriVal open split, work_open_54.json",
    "method": "per channel, case IDs sorted by hex SHA-256; first 9 dev, last 9 test",
    "frozen": "2026-12-19, before any prompt was written",
    "channels": split,
    "counts": {
        "dev": sum(len(v["dev"]) for v in split.values()),
        "test": sum(len(v["test"]) for v in split.values()),
    },
}
OUT.write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")
print(f"wrote {OUT}: dev {doc['counts']['dev']}, test {doc['counts']['test']}")
for channel, v in split.items():
    print(f"  {channel}: dev {len(v['dev'])}, test {len(v['test'])}")
