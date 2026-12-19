#!/usr/bin/env python3
"""Which Fireworks models can this key call, and how fast?

Reads the key from FIREWORKS_API_KEY and never prints it:

    FIREWORKS_API_KEY="$(nexus key export)" python3 benchmark/check_models.py [model ...]

For each model: HTTP status, seconds, the model that actually served the call
(x-firerouter-served-model header or the response's model field), whether the
reply carried reasoning, and the token counts.
"""
from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.request

URL = "https://api.fireworks.ai/inference/v1/chat/completions"
DEFAULT_MODELS = [
    "accounts/fireworks/routers/kimi-k3p1-pro-ultrafast",
    "accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast",
    "accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast",
    "kimi-k3p1-pro-ultrafast",
    "deepseek-v4p1-flash-1214-ultrafast",
    "accounts/fireworks/models/kimi-k3p1-pro",
    "accounts/fireworks/models/deepseek-v4p1-flash-1017",
    "accounts/fireworks/models/deepseek-v4p1-flash-1214",
    "auto",
]


def call(model: str, key: str) -> dict:
    body = json.dumps({
        "model": model,
        "max_tokens": 1024,
        "messages": [{"role": "user", "content": "Reply with the word ready."}],
    }).encode("utf-8")
    req = urllib.request.Request(URL, data=body, method="POST", headers={
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    })
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            status, headers, data = resp.status, resp.headers, json.loads(resp.read())
    except urllib.error.HTTPError as e:
        status, headers = e.code, e.headers
        data = {"error": e.read().decode("utf-8", "replace")[:240]}
    except Exception as e:  # network errors, timeouts
        status, headers, data = "ERR", {}, {"error": str(e)[:240]}
    seconds = time.perf_counter() - t0
    msg = ((data.get("choices") or [{}])[0].get("message") or {}) if isinstance(data, dict) else {}
    usage = data.get("usage") or {} if isinstance(data, dict) else {}
    details = usage.get("completion_tokens_details") or {}
    return {
        "model": model,
        "status": status,
        "seconds": round(seconds, 2),
        "served_header": headers.get("x-firerouter-served-model") if headers else None,
        "served_field": data.get("model") if isinstance(data, dict) else None,
        "reply": (msg.get("content") or "").strip()[:40],
        "has_reasoning": bool(msg.get("reasoning_content")),
        "prompt_tokens": usage.get("prompt_tokens"),
        "completion_tokens": usage.get("completion_tokens"),
        "reasoning_tokens": details.get("reasoning_tokens"),
        "error": data.get("error") if isinstance(data, dict) else None,
    }


def main() -> None:
    key = os.environ.get("FIREWORKS_API_KEY")
    if not key:
        sys.exit('Set FIREWORKS_API_KEY first, for example: FIREWORKS_API_KEY="$(nexus key export)"')
    results = [call(m, key) for m in (sys.argv[1:] or DEFAULT_MODELS)]
    for r in results:
        print(json.dumps(r, ensure_ascii=False))


if __name__ == "__main__":
    main()
