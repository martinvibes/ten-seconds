"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import recorded from "../content/recorded-calls.json";
import { API_BASE, USSD_CODE } from "../content/site";
import { DEMO_CALLERS, displayNumber } from "../lib/demo-callers";
import type { PhoneEvent } from "../lib/web-phone";
import { Ruler, type RulerMark } from "./Ruler";

type Screen =
  | { kind: "idle" }
  | { kind: "running" }
  | { kind: "text"; body: string; open: boolean }
  | { kind: "error"; body: string };

type TraceItem = { atMs: number; label: string; detail?: string; final?: boolean; later?: boolean };

type RecordedCall = (typeof recorded.calls)[number];

const NETWORK_ERROR = "Connection problem or invalid MMI code.";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

function splitReply(reply: string): { open: boolean; body: string } {
  const m = /^\s*(CON|END)\s+([\s\S]*)$/.exec(reply);
  return m ? { open: m[1] === "CON", body: m[2] } : { open: false, body: reply };
}

async function* readEvents(res: Response): AsyncGenerator<PhoneEvent> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let cut = buffer.indexOf("\n");
    while (cut >= 0) {
      const line = buffer.slice(0, cut).trim();
      buffer = buffer.slice(cut + 1);
      if (line) yield JSON.parse(line) as PhoneEvent;
      cut = buffer.indexOf("\n");
    }
  }
  if (buffer.trim()) yield JSON.parse(buffer) as PhoneEvent;
}

function lagosClock(): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" }).format(new Date());
}

const recordedOn = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
}).format(new Date(recorded.recordedAt));

export function PhoneDemo() {
  const [mode, setMode] = useState<"recorded" | "live">("recorded");
  const [callerIndex, setCallerIndex] = useState(0);
  const [screen, setScreen] = useState<Screen>({ kind: "idle" });
  const [draft, setDraft] = useState("");
  const [trace, setTrace] = useState<TraceItem[]>([]);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [clock, setClock] = useState("13:00");
  const [recordingTitle, setRecordingTitle] = useState<string>(recorded.calls[0].title);

  const session = useRef<{ id: string; inputs: string[] } | null>(null);
  const sweep = useRef<number | null>(null);
  const replay = useRef<{ cancelled: boolean } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const caller = DEMO_CALLERS[callerIndex];

  useEffect(() => {
    setClock(lagosClock());
    const id = window.setInterval(() => setClock(lagosClock()), 20_000);
    return () => window.clearInterval(id);
  }, []);

  const stopSweep = useCallback((finalMs?: number) => {
    if (sweep.current !== null) cancelAnimationFrame(sweep.current);
    sweep.current = null;
    if (finalMs !== undefined) setNowMs(finalMs);
  }, []);

  const startSweep = useCallback(() => {
    stopSweep();
    const start = performance.now();
    const tick = () => {
      setNowMs(performance.now() - start);
      sweep.current = requestAnimationFrame(tick);
    };
    setNowMs(0);
    sweep.current = requestAnimationFrame(tick);
    return start;
  }, [stopSweep]);

  const cancelReplay = useCallback(() => {
    if (replay.current) replay.current.cancelled = true;
    replay.current = null;
  }, []);

  // ----- Recorded calls: real timings, played back as they happened -----

  const playRecording = useCallback(
    async (call: RecordedCall, instant = false) => {
      cancelReplay();
      const token = { cancelled: false };
      replay.current = token;
      session.current = null;
      setMode("recorded");
      setRecordingTitle(call.title);
      setNote(null);
      const index = DEMO_CALLERS.findIndex((c) => c.phone === call.phone);
      if (index >= 0) setCallerIndex(index);

      for (const s of call.screens) {
        if (token.cancelled) return;
        const { open, body } = splitReply(s.reply);
        const items: TraceItem[] = s.steps.map((x) => ({
          atMs: x.atMs,
          label: x.step.label,
          detail: x.step.detail,
          later: x.atMs > s.elapsedMs,
        }));
        const done: TraceItem = {
          atMs: s.elapsedMs,
          label: s.kind === "hold" ? "Sent the holding screen" : s.kind === "menu" ? "Showed the menu" : "Sent the answer",
          final: true,
        };
        if (instant) {
          setTrace([...items.filter((i) => !i.later), done, ...items.filter((i) => i.later)]);
          setNowMs(s.elapsedMs);
          setScreen({ kind: "text", body, open });
          continue;
        }
        if (s.typed !== null) {
          for (let i = 1; i <= s.typed.length; i++) {
            if (token.cancelled) return;
            setDraft(s.typed.slice(0, i));
            await sleep(s.typed.length < 3 ? 260 : 26);
          }
          await sleep(420);
          setDraft("");
        } else {
          setScreen({ kind: "idle" });
          await sleep(1100);
        }
        if (token.cancelled) return;
        setScreen({ kind: "running" });
        setTrace([]);
        const start = startSweep();
        for (const item of items.filter((i) => !i.later)) {
          await sleep(start + item.atMs - performance.now());
          if (token.cancelled) return;
          setTrace((t) => [...t, item]);
        }
        await sleep(start + s.elapsedMs - performance.now());
        if (token.cancelled) return;
        stopSweep(s.elapsedMs);
        setTrace((t) => [...t, done, ...items.filter((i) => i.later)]);
        setScreen({ kind: "text", body, open });
        await sleep(s.kind === "menu" ? 1300 : 2200);
      }
      if (!token.cancelled) {
        setNote("That was a recorded call. Pick a caller and press the green key to make your own, live.");
        replay.current = null;
      }
    },
    [cancelReplay, startSweep, stopSweep],
  );

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const first = recorded.calls[0];
    if (reduce) {
      void playRecording(first, true);
      return;
    }
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          void playRecording(first);
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelReplay();
      stopSweep();
    };
  }, [playRecording, cancelReplay, stopSweep]);

  // ----- Live calls: the real engine, through the same USSD logic -----

  const sendLive = useCallback(
    async (text: string) => {
      const current = session.current;
      if (!current) return false;
      setScreen({ kind: "running" });
      setTrace([]);
      setNote(null);
      const start = startSweep();
      try {
        const res = await fetch(`${API_BASE}/api/phone`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sessionId: current.id, phoneNumber: caller.phone, text }),
        });
        if (!res.ok || !res.body) {
          const problem = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(problem?.error ?? `The demo server answered with status ${res.status}.`);
        }
        let ended = false;
        for await (const event of readEvents(res)) {
          const at = performance.now() - start;
          if (event.type === "step") {
            setTrace((t) => [...t, { atMs: at, label: event.step.label, detail: event.step.detail }]);
            continue;
          }
          stopSweep(at);
          const { open, body } = splitReply(event.reply);
          const label = event.kind === "hold" ? "Sent the holding screen" : event.kind === "menu" ? "Showed the menu" : "Sent the answer";
          setTrace((t) => [...t, { atMs: at, label, final: true }]);
          setScreen({ kind: "text", body, open });
          if (!open) session.current = null;
          ended = true;
        }
        if (!ended) throw new Error("The answer was cut off on the way.");
        return true;
      } catch (error) {
        stopSweep();
        session.current = null;
        setScreen({ kind: "error", body: NETWORK_ERROR });
        setNote(
          `${error instanceof Error ? error.message : "The demo server could not be reached."} The recorded calls below still show the real thing.`,
        );
        return false;
      }
    },
    [caller.phone, startSweep, stopSweep],
  );

  const dial = useCallback(async () => {
    cancelReplay();
    setMode("live");
    setDraft("");
    session.current = { id: `web-${crypto.randomUUID()}`, inputs: [] };
    return sendLive("");
  }, [cancelReplay, sendLive]);

  const submit = useCallback(
    async (value: string) => {
      const answer = value.trim();
      if (!answer || !session.current) return;
      session.current.inputs.push(answer);
      setDraft("");
      await sendLive(session.current.inputs.join("*"));
    },
    [sendLive],
  );

  const ask = useCallback(
    async (question: string) => {
      cancelReplay();
      setMode("live");
      if (!session.current || screen.kind !== "text" || !screen.open) {
        const ok = await dial();
        if (!ok) return;
      }
      for (let i = 1; i <= question.length; i++) {
        setDraft(question.slice(0, i));
        await sleep(14);
      }
      await submit(question);
    },
    [cancelReplay, dial, screen, submit],
  );

  const hangUp = useCallback(() => {
    cancelReplay();
    stopSweep();
    session.current = null;
    setScreen({ kind: "idle" });
    setDraft("");
  }, [cancelReplay, stopSweep]);

  const pickCaller = (index: number) => {
    hangUp();
    setMode("live");
    setCallerIndex(index);
    setTrace([]);
    setNowMs(null);
    setNote(null);
  };

  const pressKey = (key: string) => {
    if (screen.kind === "text" && screen.open) {
      setDraft((d) => d + key);
      input.current?.focus();
    }
  };

  const pressCall = () => {
    if (screen.kind === "text" && screen.open && draft.trim()) void submit(draft);
    else if (screen.kind !== "running" && (screen.kind !== "text" || !screen.open)) void dial();
  };

  const busy = screen.kind === "running";
  const canType = screen.kind === "text" && screen.open && mode === "live";
  const marks: RulerMark[] = trace.filter((t) => !t.later).map((t) => ({ atMs: t.atMs, label: t.label, final: t.final }));
  const caption =
    mode === "recorded"
      ? `Recorded call, ${recordedOn} in Lagos: ${recordingTitle}`
      : `Live call as ${caller.name}, timed in your browser`;

  return (
    <div className="demo-wrap" ref={root}>
      <div className="demo">
        <div className="demo-side">
          <div>
            <span className="field-label" id="callers-label">
              Call as
            </span>
            <div className="callers" role="group" aria-labelledby="callers-label">
              {DEMO_CALLERS.map((c, i) => (
                <button key={c.phone} type="button" className="caller" aria-pressed={i === callerIndex} onClick={() => pickCaller(i)}>
                  <span className="caller__name">{c.name}</span>
                  <span className="caller__what">{c.situation}</span>
                  <span className="caller__num">{displayNumber(c.phone)}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="field-label">Ask</span>
            <div className="chips">
              {[caller.ask, "a man called and asked for my PIN to fix my account", "abeg borrow me 20000"].map((q) => (
                <button key={q} type="button" className="chip" disabled={busy} onClick={() => void ask(q)}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="phone-col">
          <div className="phone">
            <div className="phone__speaker" />
            <div className="phone__screen">
              <div className="phone__status" aria-hidden="true">
                <span className="bars">
                  <i style={{ height: 4 }} />
                  <i style={{ height: 6 }} />
                  <i style={{ height: 8 }} />
                  <i style={{ height: 10 }} />
                </span>
                <span>DemoPay demo</span>
                <span>{clock}</span>
              </div>
              <div className="phone__body" aria-live="polite">
                {screen.kind === "idle" ? (
                  <div className="phone__running">
                    <span className="phone__dial">{USSD_CODE || "*384*…#"}</span>
                    <span>{mode === "live" ? "Press the green key to dial" : "Dialling…"}</span>
                  </div>
                ) : screen.kind === "running" ? (
                  <div className="phone__running">
                    <span className="spinner" aria-hidden="true" />
                    <span>USSD code running…</span>
                  </div>
                ) : (
                  screen.body
                )}
              </div>
              {screen.kind === "text" && screen.open ? (
                <form
                  className="phone__form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submit(draft);
                  }}
                >
                  <input
                    ref={input}
                    className="phone__input"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    aria-label="Your reply"
                    placeholder={canType ? "Type a reply" : ""}
                    readOnly={!canType}
                    maxLength={160}
                    autoComplete="off"
                  />
                  <div className="phone__soft">
                    <button type="button" className="softkey" onClick={hangUp}>
                      Cancel
                    </button>
                    <button type="submit" className="softkey" disabled={!canType || !draft.trim()}>
                      Send
                    </button>
                  </div>
                </form>
              ) : screen.kind === "text" || screen.kind === "error" ? (
                <div className="phone__form">
                  <div className="phone__soft">
                    <span />
                    <button type="button" className="softkey" onClick={hangUp}>
                      OK
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
            <div className="phone__keys">
              <button type="button" className="key key--call" aria-label="Call or send" onClick={pressCall} disabled={busy}>
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M5.3 2.5 3.6 2.4c-.6 0-1.2.5-1.2 1.2.1 5.5 4.5 9.9 10 10 .7 0 1.2-.6 1.2-1.2l-.1-1.7-2.7-1-1.4 1.4A8 8 0 0 1 5 6.7l1.4-1.4-1.1-2.8Z"
                    fill="currentColor"
                  />
                </svg>
              </button>
              <span className="key key--nav" aria-hidden="true" />
              <button type="button" className="key key--end" aria-label="Hang up" onClick={hangUp}>
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M2 9.6c3.6-3 8.4-3 12 0l-1.4 1.8-2.5-1V8.7a7 7 0 0 0-4.2 0v1.7l-2.5 1L2 9.6Z" fill="currentColor" />
                </svg>
              </button>
              {[
                ["1", ""],
                ["2", "abc"],
                ["3", "def"],
                ["4", "ghi"],
                ["5", "jkl"],
                ["6", "mno"],
                ["7", "pqrs"],
                ["8", "tuv"],
                ["9", "wxyz"],
                ["*", ""],
                ["0", "+"],
                ["#", ""],
              ].map(([k, sub]) => (
                <button key={k} type="button" className="key" onClick={() => pressKey(k)} disabled={!canType}>
                  <span>
                    {k}
                    {sub ? <small>{sub}</small> : null}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <p className="small phone-caption">
            Calling as {caller.name}, {displayNumber(caller.phone)}. Made up, like every DemoPay account.
          </p>
        </div>

        <div className="trace" data-theme="dark">
        <div className="trace__bar">
          <span className="h3">What happened</span>
          <span className={mode === "live" ? "stamp stamp--allow" : "stamp stamp--accent"}>{mode === "live" ? "Live" : "Recorded"}</span>
        </div>
        <div className="trace__body">
          <p className="small trace__caption">{caption}</p>
          {trace.length === 0 ? (
            <p className="trace__empty">Each step shows up here with the moment it happened.</p>
          ) : (
            <ol className="trace__rows">
              {trace.map((t, i) => (
                <li key={`${t.atMs}-${i}`} className={t.later ? "trace__row trace__row--later" : "trace__row"}>
                  <time>{(t.atMs / 1000).toFixed(2)} s</time>
                  <span>
                    {t.label}
                    {t.later ? <small>Kept working in the background after the holding screen</small> : null}
                    {t.detail ? <small>{t.detail}</small> : null}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {note ? <p className="note trace__note">{note}</p> : null}
          <div className="replays">
            <span className="field-label">Watch a recorded call</span>
            <div className="chips">
              {recorded.calls.map((call) => (
                <button key={call.id} type="button" className="chip" onClick={() => void playRecording(call)}>
                  {call.title}
                </button>
              ))}
            </div>
          </div>
        </div>
        </div>
      </div>

      <Ruler marks={marks} nowMs={nowMs} caption={caption} />
    </div>
  );
}
