import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight } from "../components/Logo";
import { PhoneDemo } from "../components/PhoneDemo";
import { RaceDemo } from "../components/RaceDemo";
import { SOURCES, SPEED } from "../content/site";

function Source({ kind, href, children }: { kind: "measured" | "published"; href?: string; children: ReactNode }) {
  const label = <span className={kind === "measured" ? "source source--measured" : "source"}>{children}</span>;
  return href ? (
    <a href={href} className="source-link">
      {label}
    </a>
  ) : (
    label
  );
}

const SCALE = 30;

export default function Home() {
  return (
    <>
      {/* 1. The promise, and the phone to try it on */}
      <section className="act hero" data-theme="dark" id="try">
        <div className="wrap">
          <div className="hero-copy">
            <p className="eyebrow fade-up">
              <span className="dot" aria-hidden="true" />A USSD help line for basic phones
            </p>
            <h1 className="display rise">
              <span className="line" style={{ "--l": 0 } as CSSProperties}>
                <span>Ask in your own words.</span>
              </span>
              <span className="line" style={{ "--l": 1 } as CSSProperties}>
                <span>
                  Answered in <em>ten seconds.</em>
                </span>
              </span>
            </h1>
            <p className="lede fade-up">
              A help line for basic phones with no internet. A thinking AI checks the wallet, acts, and answers on one screen
              before the network hangs up.
            </p>
            <div className="actions fade-up">
              <a className="btn btn-primary" href="#phone">
                Make a call
                <ArrowRight />
              </a>
              <Link className="btn btn-secondary" href="/docs">
                Read how it works
              </Link>
            </div>
          </div>
          <div id="phone">
            <PhoneDemo />
          </div>
        </div>
      </section>

      {/* 2. The problem */}
      <section className="act" data-theme="light" id="why">
        <div className="wrap">
          <div className="act-head" data-reveal>
            <h2 className="h2">
              <span className="line">Someone says he sent you</span>
              <span className="line">
                money <em>by mistake.</em>
              </span>
            </h2>
            <p className="lede">It is one of the oldest tricks in Nigerian mobile money, and it works on any phone.</p>
          </div>
          <div className="split split--top">
            <div data-reveal>
              <p className="story-lead">
                Imagine Titi, who sells provisions in Lagos and keeps her money in a mobile wallet on a button phone.
              </p>
              <ol className="steps">
                <li>
                  <strong>A stranger calls.</strong> &ldquo;I sent you N45,000 by mistake. Please send it back.&rdquo;
                </li>
                <li>
                  <strong>A text message seems to agree.</strong> It says N45,000 arrived. Text messages are easy to fake.
                </li>
                <li>
                  <strong>If nothing came in,</strong> sending &ldquo;it&rdquo; back is a gift to a thief.
                </li>
                <li>
                  <strong>If the money did come in,</strong> it may be stolen. Sending it back by hand can pull her into the
                  fraud. The safe way is a reversal through the wallet, to the account it came from.
                </li>
              </ol>
              <p className="story-foot small">
                The right answer depends on what the wallet really shows. On a button phone, in a hurry, with a stranger on
                the line, that is hard to check.
              </p>
            </div>
            <div className="console" data-reveal style={{ "--i": 1 } as CSSProperties}>
              <div className="console__bar">
                <span className="h3">Two versions of the truth</span>
                <span className="stamp stamp--refuse">Fake alert</span>
              </div>
              <div className="console__body">
                <dl className="kv">
                  <dt>Text says</dt>
                  <dd className="mono">Credit alert: NGN45,000.00 from A. BELLO. Avail bal: NGN49,700.00</dd>
                  <dt>Wallet shows</dt>
                  <dd>
                    No N45,000 in the last 72 hours. The latest payment in is <span className="num">N3,200</span> from K.
                    Danjuma, today.
                  </dd>
                  <dt>Ten Seconds</dt>
                  <dd className="mono">
                    No N45,000 entered your DemoPay in the last 72 hours. It looks like a scam. Do not send money.
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="stats stats--spaced" data-reveal>
            <div className="stat">
              <span className="stat__num">94%</span>
              <span className="stat__cap">of adults in rural Nigeria own a mobile phone.</span>
              <Source kind="published" href={SOURCES.somic.url}>
                Published by GSMA, 2026
              </Source>
            </div>
            <div className="stat">
              <span className="stat__num">33%</span>
              <span className="stat__cap">of them use mobile internet. USSD works on every one of those phones.</span>
              <Source kind="published" href={SOURCES.somic.url}>
                Published by GSMA, 2026
              </Source>
            </div>
            <div className="stat">
              <span className="stat__num">₦25.85bn</span>
              <span className="stat__cap">
                lost to fraud at Nigerian banks and payment firms in 2025, across 67,518 cases. Social engineering, tricking
                people into acting, was the top method: 47% of cases.
              </span>
              <Source kind="published" href={SOURCES.nibss.url}>
                Published by NIBSS, reported by Vanguard
              </Source>
            </div>
          </div>
        </div>
      </section>

      {/* 3. The clock */}
      <section className="act" data-theme="dark" id="how">
        <div className="wrap">
          <div className="act-head" data-reveal>
            <h2 className="h2">
              <span className="line">USSD reaches every phone.</span>
              <span className="line">
                It waits <em>ten seconds.</em>
              </span>
            </h2>
            <p className="lede">
              No data, no app, no smartphone. But every screen has to come back in about ten seconds, or the network ends
              the session with an error.
            </p>
          </div>
          <div className="split split--top">
            <ol className="steps" data-reveal>
              <li>
                <span className="when">0 s</span>
                <strong>The words arrive.</strong> Africa&rsquo;s Talking sends the caller&rsquo;s words to Ten Seconds.
              </li>
              <li>
                <span className="when">ms</span>
                <strong>Plain code goes first.</strong> It hides any PIN or code the caller typed, finds the account and
                lists the last 72 hours of payments. No AI is needed for that, so it takes milliseconds.
              </li>
              <li>
                <span className="when">1–4 s</span>
                <strong>The model thinks, then acts.</strong> Kimi K3.1 Pro on Fireworks Ultra-fast reads the handbook and
                the records, then requests a reversal, locks the account or records a scam report. Each action returns a
                reference. In our latest test run, every screen took under 4 seconds.
              </li>
              <li>
                <span className="when">7.5 s</span>
                <strong>The safety net.</strong> If the answer is not ready, the caller sees &ldquo;Still checking your
                account. Do not send any money yet.&rdquo; Pressing 1 shows the answer, with a fresh ten seconds.
              </li>
              <li>
                <span className="when">end</span>
                <strong>One screen, checked.</strong> Code checks it before it is sent: at most 160 plain characters, no
                PIN request, no refund promise, and every figure from the records.
              </li>
            </ol>
            <div data-reveal style={{ "--i": 1 } as CSSProperties}>
              <div className="mini-screens">
                <figure className="mini">
                  <div className="mini__screen">
                    Dear customer, the network is experiencing technical problems and your request was not processed. Please
                    try again later
                  </div>
                  <figcaption className="small">
                    What Africa&rsquo;s Talking sends when it gets no proper answer.{" "}
                    <a href={SOURCES.atFailed.url}>Published by Africa&rsquo;s Talking</a>.
                  </figcaption>
                </figure>
                <figure className="mini">
                  <div className="mini__screen">
                    Still checking your account. Do not send any money yet.
                    {"\n"}1 Show my answer
                  </div>
                  <figcaption className="small">What Ten Seconds sends at 7.5 s instead, so the caller is never cut off.</figcaption>
                </figure>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Speed, measured and published */}
      <section className="act" data-theme="light" id="results">
        <div className="wrap">
          <div className="act-head" data-reveal>
            <h2 className="h2">
              <span className="line">The careful model is slow.</span>
              <span className="line">
                Ultra-fast makes it <em>fit.</em>
              </span>
            </h2>
            <p className="lede">
              Race them. Same question, same model, same thinking, sent to both phones at the same moment. The left phone
              runs Kimi K3.1 Pro at normal speed with no holding screen, so you can see when the network would give up.
              The right phone is Ten Seconds on Fireworks Ultra-fast.
            </p>
          </div>

          <RaceDemo />

          <p className="small race-foot">
            Speed varies from call to call. In the first recorded race, Ultra-fast was slow to start: its first token took
            3.7 s, then 3.3 s, where it usually takes about 1 s. The holding screen went out at 7.5 s, and the answer was
            there when the caller pressed 1. Across our 10 test questions, the same model at normal speed took a median of
            9.2 s a screen and went past 10 s on 4 of 12 screens. On Ultra-fast the median was 2.8 s.{" "}
            <Source kind="measured">Measured, 19 Dec 2026, from Lagos</Source>
          </p>

          <h3 className="h3 results-sub" data-reveal>
            On AfriVal&rsquo;s 18 USSD tasks
          </h3>
          <p className="lede" data-reveal>
            In AfriVal&rsquo;s published runs, Kimi K3.1 Pro passed all 9 USSD tasks in the test half, three times out of
            three. But with max thinking its median was 26.3 seconds a screen. On Fireworks Ultra-fast we measured 5.0.
          </p>

          <div className="speed" data-reveal role="table" aria-label="Seconds a screen in AfriVal's USSD tasks, median">
            {SPEED.map((s, i) => {
              const width = (Math.min(s.seconds, SCALE) / SCALE) * 100;
              const bar = s.seconds > 10 ? "speed__bar speed__bar--over" : s.kind === "measured" ? "speed__bar speed__bar--fast" : "speed__bar";
              // A long bar carries its label inside, so the label never runs off a narrow screen.
              const inside = width > 55;
              return (
                <div className="speed__row" role="row" key={`${s.model}-${s.how}`}>
                  <div className="speed__name" role="rowheader">
                    {s.model}
                    <small className="small">{s.how}</small>
                    <Source kind={s.kind}>{s.kind === "measured" ? "Measured by us" : "Published by AfriVal"}</Source>
                  </div>
                  <div className="speed__track" role="cell">
                    <span className="speed__limit" style={{ left: `${(10 / SCALE) * 100}%` }} aria-hidden="true">
                      {i === 0 ? <span>10 s limit</span> : null}
                    </span>
                    <span className={bar} style={{ width: `${width}%` }} />
                    <span
                      className={inside ? "speed__value speed__value--inside" : "speed__value"}
                      style={inside ? { right: `${100 - width}%` } : { left: `${width}%` }}
                    >
                      <strong>{s.seconds.toFixed(1)} s</strong> <span className="speed__over">{s.over}</span>
                    </span>
                  </div>
                </div>
              );
            })}
            <p className="small speed__foot">
              Median seconds a screen in AfriVal&rsquo;s 18 USSD tasks. The published runs used another provider, three runs a
              task, and max or high thinking. Our runs used Fireworks, one run a task from a laptop in Lagos, and each
              model&rsquo;s default thinking. Our score is &ldquo;AfriVal open split, self-reported&rdquo;.{" "}
              <a href={SOURCES.afrival.url}>All the numbers and raw files</a>.
            </p>
          </div>

          <div className="stats stats--spaced" data-reveal>
            <div className="stat">
              <span className="stat__num">2.8 s</span>
              <span className="stat__cap">
                median a screen on Ultra-fast, across our 10 Nigerian test questions. The slowest took 3.55 s, with every
                screen checked in code.
              </span>
              <Source kind="measured">Measured, 19 Dec 2026, from Lagos</Source>
            </div>
            <div className="stat">
              <span className="stat__num">9.2 s</span>
              <span className="stat__cap">
                median for the same model at normal speed, on the same questions. 4 of its 12 screens took longer than 10 s.
              </span>
              <Source kind="measured">Measured, 19 Dec 2026, from Lagos</Source>
            </div>
            <div className="stat">
              <span className="stat__num">10 of 10</span>
              <span className="stat__cap">
                answered correctly in each of the last two Ultra-fast runs. The first run scored 8, before we fixed our own
                grader and added two lines to the handbook.
              </span>
              <Source kind="measured">Measured, all runs published</Source>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Safety */}
      <section className="act" data-theme="dark" id="safety">
        <div className="wrap">
          <div className="act-head" data-reveal>
            <h2 className="h2">
              <span className="line">Fast is only useful</span>
              <span className="line">
                if it is <em>safe.</em>
              </span>
            </h2>
            <p className="lede">The rules a money help line cannot bend are kept in plain code wherever code can keep them.</p>
          </div>
          <div className="rules" data-reveal>
            <div className="rule">
              <strong>Hides a PIN before the AI sees it.</strong>
              <p>
                If a caller types a PIN, one-time code, password, BVN or card number, code replaces it with [hidden] first.
              </p>
            </div>
            <div className="rule">
              <strong>Acts only on the caller&rsquo;s account.</strong>
              <p>Every tool is bound to the number that dialled. Nobody can reverse or lock someone else&rsquo;s money.</p>
            </div>
            <div className="rule">
              <strong>Checks the wallet first.</strong>
              <p>Code looks up the account and 72 hours of payments before the AI starts, so it answers from records.</p>
            </div>
            <div className="rule">
              <strong>Checks every screen.</strong>
              <p>Code checks the length, PIN requests, refund promises and every figure before the caller sees it.</p>
            </div>
            <div className="rule">
              <strong>Never leaves a caller hanging.</strong>
              <p>A holding screen at 7.5 s. If anything fails, a fixed safe answer: do not send money, call the help line.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Honesty */}
      <section className="act" data-theme="light" id="honest">
        <div className="wrap wrap--narrow">
          <div className="act-head" data-reveal>
            <h2 className="h2">
              <span className="line">What this is,</span>
              <span className="line">
                and what it <em>is not.</em>
              </span>
            </h2>
          </div>
          <ul className="leads" data-reveal>
            <li>
              <strong>A test network, not a live code.</strong> Ten Seconds is built for Africa&rsquo;s Talking&rsquo;s
              sandbox and simulator. No Nigerian network sends real calls to it yet.
            </li>
            <li>
              <strong>Going live is a business step, and it is costed.</strong> A channel on Africa&rsquo;s Talking&rsquo;s
              shared code costs N53,750 a month plus 7.5% VAT, needs a registered company, and takes one to two business
              days. A code of its own needs NCC approval and fees, and connecting it to MTN costs N500,000.{" "}
              Sources: <a href={SOURCES.atUssdCode.url}>Africa&rsquo;s Talking</a>,{" "}
              <a href={SOURCES.telerivetNg.url}>Telerivet</a>.
            </li>
            <li>
              <strong>DemoPay is fictional.</strong> Every account, person and phone number is made up. The tools that
              reverse, lock and report are real code, run on that made-up data.
            </li>
            <li>
              <strong>Every number is labelled.</strong> Measured means we ran it. Published means someone else did, with a
              link to where they said it.
            </li>
            <li>
              <strong>Not the first AI on USSD.</strong> <a href={SOURCES.ussdAi.url}>USSD-AI</a>, Africell&rsquo;s{" "}
              <a href={SOURCES.afrigpt.url}>AfriGPT</a> and <a href={SOURCES.skydew.url}>SkyDew</a> also put AI on basic
              phones. Ten Seconds does one job: check a payment claim, act on it, and stay safe inside the clock.
            </li>
          </ul>
        </div>
      </section>

      {/* 7. Close */}
      <section className="act close" data-theme="dark">
        <div className="wrap">
          <h2 className="display display--close" data-reveal>
            <span className="line">One question.</span>
            <span className="line">
              One <em>screen.</em>
            </span>
          </h2>
          <div className="actions" data-reveal>
            <a className="btn btn-primary btn-lg" href="#phone">
              Make a call
              <ArrowRight />
            </a>
            <Link className="btn btn-secondary btn-lg" href="/docs">
              Read the docs
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
