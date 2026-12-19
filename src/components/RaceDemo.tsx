"use client";

// The race: one question, sent at the same moment to the same model at two
// speeds. Left: Kimi K3.1 Pro at normal speed with no holding screen, so you can
// see whether the network would have given up. Right: Ten Seconds as it runs,
// on Fireworks Ultra-fast. Each phone has its own ten-second clock.

import { useCallback, useEffect, useRef, useState } from "react";
import recorded from "../content/recorded-race.json";
import { API_BASE, AT_FAILED_MESSAGE, NETWORK_LIMIT_MS } from "../content/site";
import { readEvents, sleep, splitReply } from "./phone-stream";

type LaneId = "normal" | "ultrafast";

type RaceEvent =
  | { atMs: number; type: "step"; label: string; detail?: string }
  | { atMs: number; type: "screen"; reply: string; kind: string }
  | { atMs: number; type: "press"; typed: string };

type Row = { atMs: number; label: string; detail?: string; tone?: "final" | "hold" | "refuse" | "late" | "press" };

type Lane = {
  /** When this screen's ten-second clock started, in ms from the moment the question was sent. */
  clockStart: number;
  screen: { kind: "idle" } | { kind: "running" } | { kind: "text"; body: string; hold: boolean } | { kind: "cut" };
  rows: Row[];
  doneAt: number | null;
  holdAt: number | null;
  cutAt: number | null;
  late: { atMs: number; body: string } | null;
};

type RecordedRace = {
  id: string;
  title: string;
  caller: string;
  phone: string;
  question: string;
  lanes: Record<LaneId, { model: string; events: RaceEvent[] }>;
};

const RACES = recorded.races as unknown as RecordedRace[];
const PRESS_AFTER_MS = 1_500;

const LANES: { id: LaneId; name: string; how: string }[] = [
  { id: "normal", name: "Normal speed", how: "Kimi K3.1 Pro, no holding screen" },
  { id: "ultrafast", name: "Ten Seconds", how: "Kimi K3.1 Pro on Fireworks Ultra-fast" },
];

const recordedOn = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
}).format(new Date(recorded.recordedAt));

const freshLane = (): Lane => ({
  clockStart: 0,
  screen: { kind: "idle" },
  rows: [],
  doneAt: null,
  holdAt: null,
  cutAt: null,
  late: null,
});

const secs = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

/** The result of a recorded lane, for the table under the phones. */
function laneResult(lane: { events: RaceEvent[] }) {
  const screens = lane.events.filter((e): e is Extract<RaceEvent, { type: "screen" }> => e.type === "screen");
  const last = screens.at(-1);
  const hold = screens.find((s) => s.kind === "hold");
  return { answerMs: last?.atMs ?? 0, holdMs: hold?.atMs ?? null };
}

function settled(lane: Lane): boolean {
  return lane.doneAt !== null || (lane.cutAt !== null && lane.late !== null);
}

function Ring({ lane, nowMs }: { lane: Lane; nowMs: number }) {
  const R = 26;
  const C = 2 * Math.PI * R;
  const end = lane.cutAt ?? lane.doneAt ?? (lane.screen.kind === "text" && lane.screen.hold ? lane.holdAt : null) ?? nowMs;
  const used = lane.screen.kind === "idle" ? 0 : Math.min(NETWORK_LIMIT_MS, Math.max(0, end - lane.clockStart));
  const left = (NETWORK_LIMIT_MS - used) / 1000;
  const state =
    lane.cutAt !== null ? "cut" : lane.doneAt !== null ? "done" : lane.screen.kind === "text" && lane.screen.hold ? "hold" : "run";
  return (
    <div className={`ring ring--${state}`} aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <circle className="ring__track" cx="32" cy="32" r={R} />
        <circle
          className="ring__left"
          cx="32"
          cy="32"
          r={R}
          strokeDasharray={C}
          strokeDashoffset={C * (used / NETWORK_LIMIT_MS)}
          transform="rotate(-90 32 32)"
        />
      </svg>
      <span className="ring__num">{left <= 0 ? "0" : left >= 9.95 ? "10" : left.toFixed(1)}</span>
    </div>
  );
}

function status(lane: Lane, nowMs: number): string {
  if (lane.cutAt !== null) {
    return lane.late ? `Cut off at 10 s. The answer came at ${secs(lane.late.atMs)}.` : "Cut off at 10 s. Still thinking…";
  }
  if (lane.doneAt !== null) return `Answered at ${secs(lane.doneAt)}`;
  if (lane.screen.kind === "text" && lane.screen.hold && lane.holdAt !== null) return `Holding screen at ${secs(lane.holdAt)}`;
  if (lane.screen.kind === "running") return `Waiting, ${(nowMs / 1000).toFixed(1)} s`;
  return "Ready";
}

export function RaceDemo() {
  const [raceIndex, setRaceIndex] = useState(0);
  const [question, setQuestion] = useState(RACES[0].question);
  const [mode, setMode] = useState<"recorded" | "live">("recorded");
  const [note, setNote] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [, setFrame] = useState(0);

  const lanes = useRef<Record<LaneId, Lane>>({ normal: freshLane(), ultrafast: freshLane() });
  const t0 = useRef<number | null>(null);
  const nowMs = useRef(0);
  const frame = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const token = useRef<{ cancelled: boolean } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const race = RACES[raceIndex];

  const render = useCallback(() => setFrame((f) => f + 1), []);

  const stopClock = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);

  const cancel = useCallback(() => {
    if (token.current) token.current.cancelled = true;
    token.current = null;
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
    stopClock();
    setRunning(false);
  }, [stopClock]);

  const apply = useCallback(
    (id: LaneId, e: RaceEvent | { atMs: number; type: "cut" }) => {
      const lane = lanes.current[id];
      if (e.type === "step") {
        lane.rows.push({ atMs: e.atMs, label: e.label, detail: e.detail });
      } else if (e.type === "press") {
        lane.rows.push({ atMs: e.atMs, label: "The caller pressed 1", tone: "press" });
        lane.clockStart = e.atMs;
        lane.screen = { kind: "running" };
      } else if (e.type === "cut") {
        if (lane.cutAt !== null || lane.doneAt !== null) return;
        lane.cutAt = e.atMs;
        lane.screen = { kind: "cut" };
        lane.rows.push({ atMs: e.atMs, label: "The network gave up", tone: "refuse" });
      } else if (lane.cutAt !== null) {
        lane.late = { atMs: e.atMs, body: splitReply(e.reply).body };
        lane.rows.push({ atMs: e.atMs, label: "The answer was ready, but the caller had been cut off", tone: "late" });
      } else if (e.kind === "hold") {
        lane.holdAt = e.atMs;
        lane.screen = { kind: "text", body: splitReply(e.reply).body, hold: true };
        lane.rows.push({ atMs: e.atMs, label: "Sent the holding screen", tone: "hold" });
      } else {
        lane.doneAt = e.atMs;
        lane.screen = { kind: "text", body: splitReply(e.reply).body, hold: false };
        lane.rows.push({
          atMs: e.atMs,
          label: e.kind === "fallback" ? "Sent the safe answer" : "Sent the answer",
          tone: "final",
        });
      }
      render();
    },
    [render],
  );

  // One clock for both phones. It also enforces the network's limit: a phone with
  // no screen ten seconds after its clock started is cut off.
  const startClock = useCallback(() => {
    stopClock();
    const start = performance.now();
    t0.current = start;
    nowMs.current = 0;
    const tick = () => {
      nowMs.current = performance.now() - start;
      for (const id of ["normal", "ultrafast"] as const) {
        const lane = lanes.current[id];
        const waiting = lane.screen.kind === "running";
        if (waiting && lane.cutAt === null && nowMs.current - lane.clockStart >= NETWORK_LIMIT_MS) {
          apply(id, { atMs: lane.clockStart + NETWORK_LIMIT_MS, type: "cut" });
        }
      }
      render();
      if (settled(lanes.current.normal) && settled(lanes.current.ultrafast)) {
        frame.current = null;
        setRunning(false);
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [apply, render, stopClock]);

  const reset = useCallback(() => {
    lanes.current = { normal: freshLane(), ultrafast: freshLane() };
    lanes.current.normal.screen = { kind: "running" };
    lanes.current.ultrafast.screen = { kind: "running" };
  }, []);

  const replay = useCallback(
    (index: number, instant = false) => {
      cancel();
      const pick = RACES[index];
      setRaceIndex(index);
      setQuestion(pick.question);
      setMode("recorded");
      reset();
      if (instant) {
        for (const id of ["normal", "ultrafast"] as const) {
          for (const e of pick.lanes[id].events) {
            const lane = lanes.current[id];
            if (e.type === "screen" && lane.cutAt === null && e.atMs - lane.clockStart > NETWORK_LIMIT_MS) {
              apply(id, { atMs: lane.clockStart + NETWORK_LIMIT_MS, type: "cut" });
            }
            apply(id, e);
          }
        }
        nowMs.current = Math.max(...(["normal", "ultrafast"] as const).map((id) => pick.lanes[id].events.at(-1)?.atMs ?? 0));
        render();
        return;
      }
      token.current = { cancelled: false };
      setRunning(true);
      startClock();
      for (const id of ["normal", "ultrafast"] as const) {
        for (const e of pick.lanes[id].events) {
          timers.current.push(window.setTimeout(() => apply(id, e), e.atMs));
        }
      }
    },
    [apply, cancel, render, reset, startClock],
  );

  const runLive = useCallback(async () => {
    const text = question.trim();
    if (!text) return;
    cancel();
    setMode("live");
    setNote(null);
    reset();
    const mine = { cancelled: false };
    token.current = mine;
    setRunning(true);
    startClock();
    const started = t0.current ?? performance.now();
    const at = () => performance.now() - started;

    const lane = async (id: LaneId) => {
      const sessionId = `web-${crypto.randomUUID()}`;
      let sent = text;
      for (let i = 0; i < 3; i++) {
        const res = await fetch(`${API_BASE}/api/phone`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sessionId, phoneNumber: race.phone, text: sent, ...(id === "normal" ? { speed: "normal" } : {}) }),
        });
        if (!res.ok || !res.body) {
          const problem = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(problem?.error ?? `The demo server answered with status ${res.status}.`);
        }
        let kind: string | null = null;
        for await (const event of readEvents(res)) {
          if (mine.cancelled) return;
          if (event.type === "step") apply(id, { atMs: at(), type: "step", label: event.step.label, detail: event.step.detail });
          else {
            kind = event.kind;
            apply(id, { atMs: at(), type: "screen", reply: event.reply, kind: event.kind });
          }
        }
        if (kind === null) throw new Error("The answer was cut off on the way.");
        if (kind !== "hold") return;
        await sleep(PRESS_AFTER_MS);
        if (mine.cancelled) return;
        apply(id, { atMs: at(), type: "press", typed: "1" });
        sent += "*1";
      }
    };

    try {
      await Promise.all([lane("normal"), lane("ultrafast")]);
    } catch (error) {
      if (mine.cancelled) return;
      const why = error instanceof Error ? error.message : "The demo server could not be reached.";
      replay(raceIndex);
      setNote(`${why} Showing the recorded race instead.`);
    }
  }, [apply, cancel, question, race.phone, raceIndex, replay, reset, startClock]);

  // Show the first recorded race, already finished, until someone presses a button.
  useEffect(() => {
    replay(0, true);
    return () => cancel();
  }, [replay, cancel]);

  const view = lanes.current;
  const caption =
    mode === "recorded"
      ? `Recorded race, ${recordedOn} in Lagos: ${race.caller}, ${race.title.toLowerCase()}`
      : `Live race as ${race.caller}, timed in your browser`;

  return (
    <div className="race" data-theme="dark" ref={root}>
      <div className="race__controls">
        <div className="race__pick" role="group" aria-label="Race as">
          {RACES.map((r, i) => (
            <button
              key={r.id}
              type="button"
              className="chip"
              aria-pressed={i === raceIndex}
              disabled={running && mode === "live"}
              onClick={() => {
                setNote(null);
                replay(i, true);
              }}
            >
              {r.caller}: {r.title.toLowerCase()}
            </button>
          ))}
        </div>
        <form
          className="race__ask"
          onSubmit={(e) => {
            e.preventDefault();
            void runLive();
          }}
        >
          <label className="field-label" htmlFor="race-question">
            Question, sent to both phones at once
          </label>
          <div className="race__row">
            <input
              id="race-question"
              className="input"
              value={question}
              maxLength={160}
              onChange={(e) => setQuestion(e.target.value)}
              autoComplete="off"
            />
            <button type="submit" className="btn btn-primary" disabled={(running && mode === "live") || !question.trim()}>
              {running && mode === "live" ? "Racing…" : "Start the race"}
            </button>
          </div>
        </form>
      </div>

      <div className="race__bar">
        <span className="small">{caption}</span>
        <span className={mode === "live" ? "stamp stamp--allow" : "stamp stamp--accent"}>{mode === "live" ? "Live" : "Recorded"}</span>
      </div>

      <div className="race__lanes">
        {LANES.map(({ id, name, how }) => {
          const lane = view[id];
          return (
            <section className={`lane lane--${id}`} key={id} aria-label={name}>
              <header className="lane__head">
                <Ring lane={lane} nowMs={nowMs.current} />
                <div>
                  <h3 className="lane__name">{name}</h3>
                  <p className="lane__how">{how}</p>
                  <p className={lane.cutAt !== null ? "lane__status lane__status--cut" : "lane__status"} aria-live="polite">
                    {status(lane, nowMs.current)}
                  </p>
                </div>
              </header>
              <div className={lane.screen.kind === "cut" ? "lane__screen lane__screen--cut" : "lane__screen"}>
                {lane.screen.kind === "text" ? (
                  lane.screen.body
                ) : lane.screen.kind === "cut" ? (
                  AT_FAILED_MESSAGE
                ) : lane.screen.kind === "running" ? (
                  <span className="lane__wait">
                    <span className="spinner" aria-hidden="true" />
                    USSD code running…
                  </span>
                ) : null}
              </div>
              {lane.late ? (
                <p className="lane__late small">
                  <strong>What the caller never saw:</strong> {lane.late.body}
                </p>
              ) : null}
              <ol className="lane__rows">
                {lane.rows.map((row, i) => (
                  <li key={`${row.atMs}-${i}`} className={row.tone ? `lane__row lane__row--${row.tone}` : "lane__row"}>
                    <time>{secs(row.atMs)}</time>
                    <span>
                      {row.label}
                      {row.detail ? <small>{row.detail}</small> : null}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>

      {note ? <p className="note race__note">{note}</p> : null}

      <div className="race__board">
        <p className="field-label">Recorded races, {recordedOn}. Each was run once, in this order.</p>
        <table className="table">
          <thead>
            <tr>
              <th>Race</th>
              <th className="r">Normal speed</th>
              <th className="r">Ten Seconds</th>
              <th>
                <span className="sr-only">Replay</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {RACES.map((r, i) => {
              const normal = laneResult(r.lanes.normal);
              const fast = laneResult(r.lanes.ultrafast);
              return (
                <tr key={r.id}>
                  <td>
                    {r.caller}
                    <span className="small cell-sub">{r.title}</span>
                  </td>
                  <td className="r">{secs(normal.answerMs)}</td>
                  <td className="r">
                    {secs(fast.answerMs)}
                    {fast.holdMs !== null ? <span className="small cell-note">holding screen at {secs(fast.holdMs)}</span> : null}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={running && mode === "live"}
                      onClick={() => {
                        setNote(null);
                        replay(i);
                      }}
                    >
                      Replay
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
