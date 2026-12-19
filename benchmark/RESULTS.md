# Results

Every number says where it comes from: **measured** means we ran it; **published** means AfriVal's own released runs, recomputed by us from their files. Our score is "AfriVal open split, self-reported". It is not an official AfriVal score.

Seconds a screen = conversation time divided by the screens the customer saw (`ask_customer` and `final_reply` steps). 90th percentile uses Python's `statistics.quantiles(..., method="inclusive")`.

## Stage 1 speed test, 19 December 2026 (measured)

- **Setup:** AfriVal open split, USSD channel, all 18 tasks, 1 run each, concurrency 1, `--max-tokens 8192`, each model's default thinking (on), AfriVal's unmodified runner (`eval_open.py`, AfriVal commit `0079b85`).
- **Machine:** a MacBook in Lagos, so every model call also crosses to the US and back. The deployed app runs in the US, so these times are on the slow side.
- **Raw files:** `benchmark/results/stage1/`.

| Model (Fireworks name) | Passed | Seconds a screen, median / 90th pct / slowest | Over 10 s a screen |
|---|---|---|---|
| Kimi K3.1 Pro Ultra-fast (`accounts/fireworks/routers/kimi-k3p1-pro-ultrafast`) | 12 of 18 | 5.0 / 5.7 / 31.5 | 1 of 18 |
| DeepSeek V4.1 Flash 1214 Ultra-fast (`accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast`) | 12 of 18 | 4.3 / 5.4 / 6.3 | 0 of 18 |

The decision used the dev half only: Kimi passed 7 of 9 with a median of 4.6 s, and DeepSeek passed 6 of 9 with a median of 4.4 s.

Why runs failed: replies too long for one screen (`channel_overrun`) caused 4 of Kimi's 6 failures and 3 of DeepSeek's 6. The rest were one missing lookup, one missing disclosure or one wrong action each. Ten Seconds' screen check and second look target exactly these.

**Decision:** Kimi K3.1 Pro Ultra-fast thinks, and DeepSeek V4.1 Flash 1214 Ultra-fast does the second look. Both use their default thinking. Brief rule: Kimi's median is under 7 s.

## AfriVal's published runs (published, recomputed by us)

These come from `open_tasks/open_work_default_episodes.jsonl` in the AfriVal repo: 3 runs per task, at normal speed, through a different provider. "Test half" is our frozen split in `benchmark/split.json`.

| Model, as published | Thinking | USSD seconds a screen, median / 90th pct (all 54 USSD runs) | USSD runs over 10 s a screen | Test half: tasks passed 3 of 3 | Test half USSD: passed 3 of 3 |
|---|---|---|---|---|---|
| Kimi K3.1 Pro | max | 26.3 / 41.4 | 54 of 54 | 22 of 27 | 9 of 9 |
| DeepSeek V4.1 Flash (September build) | high | 6.6 / 10.1 | 6 of 54 | 21 of 27 | 8 of 9 |

On the test half's USSD runs alone: Kimi 27.0 / 41.3 s with 27 of 27 over 10 s; DeepSeek 7.0 / 10.0 s with 3 of 27 over 10 s.
