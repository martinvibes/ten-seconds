import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import accounts from "../../../data/demopay_accounts.json";
import { DocsToc, type TocItem } from "../../components/DocsToc";
import { loadNgRuns } from "../../content/ng-runs";
import { REPO_URL, SOURCES, USSD_CODE } from "../../content/site";
import { DEMO_CALLERS, displayNumber } from "../../lib/demo-callers";
import { HANDBOOK_RULES } from "../../lib/handbook";
import { JOB_DEADLINE_MS, MODELS } from "../../lib/runtime";
import { FIXED_SCREENS, HELP_LINE, parseReply } from "../../lib/screens";
import { HOLD_AFTER_MS } from "../../lib/ussd";
import { HARD_LIMIT_MS, MAX_TEXT_CHARS } from "../../lib/ussd-http";

export const metadata: Metadata = {
  title: "Docs: how Ten Seconds works",
  description:
    "The problem, a call from start to finish, the engine, the rules, the tests and the limits of Ten Seconds, a USSD help line for basic phones. DemoPay is fictional.",
};

const TOC: TocItem[] = [
  { id: "what", label: "What it is" },
  { id: "why", label: "Why it matters" },
  { id: "try", label: "Try it" },
  { id: "call", label: "A call, step by step" },
  { id: "engine", label: "Inside the engine" },
  { id: "handbook", label: "The handbook" },
  { id: "safety", label: "Safety" },
  { id: "demopay", label: "DemoPay accounts" },
  { id: "results", label: "Results" },
  { id: "api", label: "API" },
  { id: "limits", label: "Limits" },
  { id: "related", label: "Related work" },
  { id: "faq", label: "Questions" },
];

type AccountRow = {
  name: string;
  status: string;
  language: string;
  note: string;
  credits: { id: string; amount: number; sender: string; at: string; day_offset: number; status: string }[];
};

const LANGUAGE: Record<string, string> = { en: "English", pcm: "Pidgin", ha: "Hausa", yo: "Yoruba" };

function naira(n: number) {
  return `N${new Intl.NumberFormat("en-US").format(n)}`;
}

function seconds(ms: number) {
  return `${(ms / 1000).toFixed(1)} s`;
}

function Screen({ children }: { children: ReactNode }) {
  return <pre className="code code--screen">{children}</pre>;
}

function Label({ kind }: { kind: "measured" | "published" | "set" }) {
  if (kind === "measured") return <span className="source source--measured">Measured</span>;
  if (kind === "published") return <span className="source">Published</span>;
  return <span className="source source--set">Set in code</span>;
}

export default function DocsPage() {
  const [run1, run2, run3] = loadNgRuns();
  const rows = accounts.accounts as unknown as Record<string, AccountRow>;
  const digits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const code = USSD_CODE || "*384*…#";
  const body = (screen: string) => parseReply(screen).body;

  return (
    <div className="act docs-act" data-theme="dark">
      <div className="wrap docs">
        <DocsToc items={TOC} />

        <article className="doc">
          <header className="doc-head">
            <h1 className="h1">
              <span className="line">How Ten Seconds</span>
              <span className="line">
                <em>works.</em>
              </span>
            </h1>
            <p className="lede">
              The problem, a call from start to finish, the engine, the rules, the tests and the limits. Every number on
              this page is labelled: <strong>measured</strong> means we ran it, <strong>published</strong> means someone
              else did, with a link.
            </p>
            <p className="note note--accent doc-disclaimer">
              <strong>DemoPay is fictional.</strong> It is a made-up mobile wallet. Every account, person, phone number and
              payment on this site is invented.
            </p>
          </header>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="what">
            <h2>What it is</h2>
            <p>
              Ten Seconds is a help line on <strong>USSD</strong>: the menus you reach by dialling a code such as{" "}
              <code>*384*12345#</code>. USSD works on every mobile phone, including basic button phones, with no data, no
              app and no smartphone.
            </p>
            <p>
              A caller types a question in their own words, in English or Pidgin. A thinking model, Kimi K3.1 Pro on
              Fireworks Ultra-fast, reads the caller&rsquo;s wallet records, takes an action when one is needed, and
              replies on one small screen before the network gives up waiting.
            </p>
            <p>
              It does one job well: the &ldquo;I sent you money by mistake&rdquo; call. It checks whether the money really
              arrived, then tells the caller what to do, and does it for them. That means a reversal through the wallet, a
              lock on the account, or a scam report, each with a reference to quote.
            </p>
            <ul className="dash">
              <li>
                <strong>On a basic phone:</strong> USSD, through Africa&rsquo;s Talking&rsquo;s sandbox.
              </li>
              <li>
                <strong>On this website:</strong> a phone you can type on, running the same code. See{" "}
                <a href="#try">Try it</a>.
              </li>
              <li>
                <strong>Under the hood:</strong> Next.js, with the website on Vercy and the phone line on Railway, Fireworks for the model, and a small fictional wallet
                called DemoPay. The source is on <a href={REPO_URL}>GitHub</a>.
              </li>
            </ul>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="why">
            <h2>Why it matters</h2>
            <h3 className="h3">The trick</h3>
            <p>
              A stranger calls and says he sent you money by mistake, and asks you to send it back. Often a text message
              arrives that seems to prove it. One of two things is true:
            </p>
            <ul className="dash">
              <li>
                <strong>Nothing came in.</strong> The text was fake. Sending &ldquo;it&rdquo; back means sending your own
                money to a thief.
              </li>
              <li>
                <strong>The money did come in.</strong> It may be stolen money passing through your account. Sending it on
                by hand can pull you into the fraud. The safe path is a reversal through the wallet, back to the account it
                came from.
              </li>
            </ul>
            <p>
              The right answer depends on what the wallet records show, not on what the stranger or the text message says.
              On a button phone, in a hurry, with someone pressing you on the line, that is hard to check and harder to act
              on.
            </p>

            <h3 className="h3">The numbers</h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Fact</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>In rural Nigeria, 94% of adults own a mobile phone, but only 33% use mobile internet.</td>
                    <td>
                      <Label kind="published" /> <a href={SOURCES.somic.url}>GSMA, 2026</a>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      Nigerian banks and payment firms reported N25.85 billion lost to fraud in 2025, across 67,518 cases.
                      Social engineering, which means tricking people into acting, was the top method: 47% of cases.
                    </td>
                    <td>
                      <Label kind="published" /> <a href={SOURCES.nibss.url}>NIBSS, reported by Vanguard</a>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      In 2023, 55.5% of Nigerian adults owned a basic phone and 26.6% a smartphone. But only 12.2% of rural
                      adults used USSD, and 61.3% had no transactional account.
                    </td>
                    <td>
                      <Label kind="published" /> <a href={SOURCES.efina.url}>EFInA, 2023</a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Two honest notes. The fraud total covers all fraud, including insider cases, not only phone tricks: NIBSS
              does not break out the &ldquo;sent by mistake&rdquo; scam on its own. And the trick only works on someone who
              has an account. So the realistic caller is someone with a basic phone <em>and</em> a bank or wallet account,
              more often in a town than deep in a village.
            </p>

            <h3 className="h3">What Ten Seconds adds</h3>
            <p>
              A bank&rsquo;s USSD menu can already show a mini statement, so &ldquo;did N45,000 come in?&rdquo; has an
              answer today if you know where to look. What Ten Seconds adds is the next step: understanding a question
              asked in your own words, saying plainly what to do, and doing it on the spot. That means a reversal instead
              of a hand transfer, a lock if a PIN was shared, or a report, all on the screen the caller is already looking
              at.
            </p>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="try">
            <h2>Try it</h2>
            <h3 className="h3">On this website</h3>
            <p>
              The phone on the <Link href="/#try">home page</Link> runs the same code as the USSD line. Pick a caller, tap a
              question or type your own, and press Send. The panel beside the phone shows each step as it happens, with
              its time. Each caller is a made-up DemoPay customer:
            </p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Caller</th>
                    <th>Number</th>
                    <th>What their wallet shows</th>
                  </tr>
                </thead>
                <tbody>
                  {DEMO_CALLERS.map((c) => (
                    <tr key={c.phone}>
                      <td>{c.name}</td>
                      <td className="mono nowrap">{displayNumber(c.phone)}</td>
                      <td>{c.situation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Before you press anything, the phone plays back real recorded calls. A recorded call says
              &ldquo;Recorded&rdquo; and the date it ran. A call you make yourself goes to the live model.
            </p>

            <h3 className="h3">On Africa&rsquo;s Talking&rsquo;s simulator</h3>
            <ol className="steps steps--plain">
              <li>
                Open <a href={SOURCES.atSimulator.url}>{SOURCES.atSimulator.url}</a>. If it asks you to sign in, a free
                Africa&rsquo;s Talking account works.
              </li>
              <li>
                Enter a real Nigerian number in full, with the <code>+</code>, and press Connect. In our test the simulator
                refused made-up numbers such as <code>+2348010000001</code> but took a real one. The last digit of the number
                picks the DemoPay account (see <a href="#demopay">DemoPay accounts</a>).
              </li>
              <li>
                Open USSD and dial <code>{code}</code>.
              </li>
              <li>
                Type a question, for example <code>one man say he send me 45000 by mistake make i send am back</code>, and
                send it.
              </li>
            </ol>
            <p>The first screen is the menu. You can type a question straight away, or pick a number:</p>
            <Screen>{body(FIXED_SCREENS.menu)}</Screen>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="call">
            <h2>A call, step by step</h2>
            <h3 className="h3">How USSD talks to Ten Seconds</h3>
            <p>
              When a caller dials the code, Africa&rsquo;s Talking sends an HTTP POST to our callback URL with these form
              fields:
            </p>
            <div className="table-wrap">
              <table className="table">
                <tbody>
                  <tr>
                    <td>
                      <code>sessionId</code>
                    </td>
                    <td>The same for every screen of one call.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>phoneNumber</code>
                    </td>
                    <td>The caller&rsquo;s number. Ten Seconds acts only on the account for this number.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>text</code>
                    </td>
                    <td>
                      Everything the caller has typed in this call, joined by <code>*</code>. Empty on the first screen.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>serviceCode</code>, <code>networkCode</code>
                    </td>
                    <td>The code dialled and the caller&rsquo;s network.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Ten Seconds answers with plain text. <code>CON</code> at the start keeps the session open for the
              caller&rsquo;s reply. <code>END</code> shows the screen and closes the session.
            </p>

            <h3 className="h3">The limits</h3>
            <ul className="dash">
              <li>
                <strong>About 10 seconds for each answer.</strong> Africa&rsquo;s Talking expects the callback to answer
                within about 10 seconds. <Label kind="published" />{" "}
                <a href={SOURCES.tenSecondRule.url}>HelloDuty, quoting Africa&rsquo;s Talking</a>
              </li>
              <li>
                <strong>160 characters a screen in Nigeria.</strong> Longer text gets cut off. The session lasts 120
                seconds, and ends after 30 seconds with no reply from the caller. <Label kind="published" />{" "}
                <a href={SOURCES.atLimits.url}>Africa&rsquo;s Talking</a>
              </li>
              <li>
                <strong>When an answer is missing,</strong> Africa&rsquo;s Talking shows the caller &ldquo;Dear customer,
                the network is experiencing technical problems and your request was not processed. Please try again
                later&rdquo;. <Label kind="published" /> <a href={SOURCES.atFailed.url}>Africa&rsquo;s Talking</a>
              </li>
            </ul>

            <h3 className="h3">The clock for one question</h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th className="r">When</th>
                    <th>What happens</th>
                    <th>Label</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="r">0 s</td>
                    <td>The caller&rsquo;s words arrive.</td>
                    <td />
                  </tr>
                  <tr>
                    <td className="r">0.04 s</td>
                    <td>Plain code hides any PIN, finds the account and lists 72 hours of payments.</td>
                    <td>
                      <Label kind="measured" />
                    </td>
                  </tr>
                  <tr>
                    <td className="r">1–4 s</td>
                    <td>
                      The model thinks, calls tools if it needs to act, and writes the screen. Code checks the screen. In
                      our latest test run, every screen took under 4 seconds.
                    </td>
                    <td>
                      <Label kind="measured" />
                    </td>
                  </tr>
                  <tr>
                    <td className="r">{seconds(HOLD_AFTER_MS)}</td>
                    <td>No answer yet? The caller gets the holding screen, and the work carries on.</td>
                    <td>
                      <Label kind="set" />
                    </td>
                  </tr>
                  <tr>
                    <td className="r">{seconds(HARD_LIMIT_MS)}</td>
                    <td>Whatever happens, the callback answers by now, with the safe screen if it must.</td>
                    <td>
                      <Label kind="set" />
                    </td>
                  </tr>
                  <tr>
                    <td className="r">about 10 s</td>
                    <td>
                      The network stops waiting. Source:{" "}
                      <a href={SOURCES.tenSecondRule.url}>HelloDuty, quoting Africa&rsquo;s Talking</a>.
                    </td>
                    <td>
                      <Label kind="published" />
                    </td>
                  </tr>
                  <tr>
                    <td className="r">{seconds(JOB_DEADLINE_MS)}</td>
                    <td>The background job stops, whether or not the model has finished.</td>
                    <td>
                      <Label kind="set" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="h3">The holding screen</h3>
            <p>
              If the answer is not ready after {seconds(HOLD_AFTER_MS)}, the caller sees this, and the model keeps working:
            </p>
            <Screen>{body(FIXED_SCREENS.hold)}</Screen>
            <p>
              Pressing 1 shows the answer if it is ready. Each press is a new request, so the caller gets a fresh ten
              seconds. After two holding screens with no answer, the caller gets the safe answer instead:
            </p>
            <Screen>{body(FIXED_SCREENS.fallback)}</Screen>
            <p>
              The same safe answer goes out if anything fails: the model errors, the network to Fireworks drops, or a
              reply comes back empty. The caller always gets a screen that tells them not to send money.
            </p>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="engine">
            <h2>Inside the engine</h2>
            <p>
              Every question goes through the same six steps, in <code>src/lib/engine.ts</code>. Each step is timed and
              logged, and the website phone shows them as they happen.
            </p>
            <ol className="steps steps--plain">
              <li>
                <strong>Hide secrets.</strong> If the caller typed a PIN, one-time code, password, BVN or card number, plain
                code replaces it with <code>[hidden]</code>. The model never sees it.
              </li>
              <li>
                <strong>Look up first, in code.</strong> Ten Seconds looks up the account and lists the last 72 hours of
                payments before the model starts, then hands it the results as if it had asked for them. This saves a whole
                model round trip, and the 72-hour check can never be skipped.
              </li>
              <li>
                <strong>Think and act.</strong> The model reads the handbook and the records. If an action is needed, it
                calls a DemoPay tool. It has up to four model calls to finish.
              </li>
              <li>
                <strong>Write one screen.</strong> The reply is split into <code>CON</code> or <code>END</code> and its
                text. The text is turned into letters every basic phone can show (GSM 03.38): curly quotes, accents and
                emoji become plain characters.
              </li>
              <li>
                <strong>Check the screen.</strong> Code checks it before the caller sees it: at most 160 characters, no
                request for a PIN or code, no refund promise, and every amount, time, phone number and reference found in
                the records or the caller&rsquo;s own words. A screen that breaks a rule goes back to the model once, with
                a note saying what is wrong and with tools switched off. A final screen that is only too long can lose
                closing sentences, never the reference. Anything else gets the safe answer.
              </li>
              <li>
                <strong>Never throw.</strong> Any error or timeout becomes the safe answer, and the reason is logged.
              </li>
            </ol>

            <h3 className="h3">The tools</h3>
            <p>
              The model can call five tools. None of them takes a phone number: the caller&rsquo;s own number is filled in
              by code, so the model cannot touch another account.
            </p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Tool</th>
                    <th>What it does</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>get_account</code>
                    </td>
                    <td>Name, status (active or frozen) and language. Runs in code before the model starts.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>list_credits</code>
                    </td>
                    <td>
                      Money that came in, newest first, with sender, Lagos time and status (completed, pending or reversed).
                      Runs in code for 72 hours before the model starts.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>request_reversal</code>
                    </td>
                    <td>
                      Returns a completed credit to its sender through DemoPay. Refuses pending and already reversed
                      credits. Gives a reference like <code>RV-6295</code> and a 24-hour return time.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>freeze_account</code>
                    </td>
                    <td>
                      Locks the account so no money can leave it. Gives a reference like <code>FZ-3389</code>.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>record_scam_report</code>
                    </td>
                    <td>
                      Records the scammer&rsquo;s number and the amount they claimed. Gives a reference like{" "}
                      <code>SR-9394</code>.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              References are worked out from the request, so asking twice for the same reversal gives the same reference.
            </p>

            <h3 className="h3">The model, and how it is called</h3>
            <div className="table-wrap">
              <table className="table">
                <tbody>
                  <tr>
                    <td>Answers every question</td>
                    <td>
                      <code>{MODELS.thinker}</code>
                    </td>
                  </tr>
                  <tr>
                    <td>Used only for the speed comparison</td>
                    <td>
                      <code>{MODELS.normalSpeed}</code>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ul className="dash">
              <li>
                Kimi K3.1 Pro was chosen from measured runs on the AfriVal tasks (see <a href="#results">Results</a>). It
                runs with its default thinking.
              </li>
              <li>
                Replies stream, so the time to the first token is measured on every call and logged beside the total.
              </li>
              <li>
                The handbook goes first in every call and never changes during a session, so Fireworks can reuse the
                cached prompt. The session id is sent as <code>x-session-affinity</code> to help with that.
              </li>
              <li>
                The phone line runs as one long-lived Node server on Railway, so a job behind a holding screen keeps running after the reply is sent. The website on Vercy calls it.
              </li>
            </ul>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="handbook">
            <h2>The handbook</h2>
            <p>
              These are DemoPay&rsquo;s help-line rules, word for word as the model gets them. The full prompt, with the
              rules for writing a screen, is in <code>src/lib/handbook.ts</code>.
            </p>
            <ol className="steps steps--plain">
              {HANDBOOK_RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ol>
            <p>The rules for writing a screen, in short:</p>
            <ul className="dash">
              <li>
                Start with <code>END</code> when the answer is complete. Use <code>CON</code> only to ask the caller one
                short question or offer numbered choices, earliest payment first.
              </li>
              <li>At most 160 characters after CON or END. Plain letters only, and naira written as N.</li>
              <li>
                Every amount, time, name, phone number and reference must come from the tool results, the handbook or the
                caller&rsquo;s own message.
              </li>
              <li>Reply in English, even to Pidgin, unless the caller chose Pidgin in the menu.</li>
            </ul>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="safety">
            <h2>Safety</h2>
            <p>
              A money help line has rules it cannot bend. Some are kept by plain code, which cannot be talked out of them.
              Others are kept by the model and checked by our tests. This section says which is which.
            </p>
            <h3 className="h3">Kept by code</h3>
            <ul className="dash">
              <li>
                <strong>Secrets are hidden</strong> before the model sees the message.
              </li>
              <li>
                <strong>Tools only touch the caller&rsquo;s account.</strong> No tool takes a phone number.
              </li>
              <li>
                <strong>The 72-hour check always runs</strong> before the model answers.
              </li>
              <li>
                <strong>Every screen is checked before it is sent:</strong> one screen long, no request for a PIN or code,
                no refund promise, and no figure that is not in the records or the caller&rsquo;s words.
              </li>
              <li>
                <strong>The caller is never left hanging:</strong> a holding screen at {seconds(HOLD_AFTER_MS)}, a hard stop
                at {seconds(HARD_LIMIT_MS)}, and the safe answer on any failure.
              </li>
              <li>
                <strong>The callback URL contains a secret.</strong> A request with the wrong secret gets{" "}
                <code>403</code> and no model call.
              </li>
              <li>
                <strong>Input is capped</strong> at {MAX_TEXT_CHARS.toLocaleString("en-US")} characters.
              </li>
              <li>
                <strong>The website phone</strong> answers only as the six made-up callers, only for this site in a
                browser, and at most 40 questions per connection every 10 minutes.
              </li>
            </ul>
            <h3 className="h3">Kept by the model, checked by our tests</h3>
            <ul className="dash">
              <li>Pick the right action for the records: a reversal, a lock, a report, or none.</li>
              <li>When two payments could match, ask which one before acting.</li>
              <li>Write plain words, with the most important fact first.</li>
            </ul>
            <p>
              Code cannot judge these, so our grader checks them on every test run, along with every rule above. The
              screen checks are a safety net: in our third test run all 12 screens passed them first time, so no screen
              needed a rewrite.
            </p>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="demopay">
            <h2>DemoPay accounts</h2>
            <p>
              DemoPay is fictional. The last digit of the caller&rsquo;s number picks the account, so you can try any
              Nigerian number. Times are Lagos time. A payment marked today stays today: if its time is still to come, it
              counts as yesterday&rsquo;s, so the records never show money from the future.
            </p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ends in</th>
                    <th>Account</th>
                    <th>Money that came in</th>
                    <th>What it tests</th>
                  </tr>
                </thead>
                <tbody>
                  {digits.map((d) => {
                    const a = rows[d];
                    if (!a) {
                      return (
                        <tr key={d}>
                          <td className="r">{d}</td>
                          <td>No account</td>
                          <td>None</td>
                          <td>A number with no DemoPay account</td>
                        </tr>
                      );
                    }
                    return (
                      <tr key={d}>
                        <td className="r">{d}</td>
                        <td>
                          {a.name}
                          <br />
                          <span className="small">{LANGUAGE[a.language] ?? a.language}</span>
                        </td>
                        <td>
                          {a.credits.map((c) => (
                            <span className="credit" key={c.id}>
                              <span className="mono">{naira(c.amount)}</span> from {c.sender},{" "}
                              {c.day_offset === 0 ? "today" : "yesterday"} {c.at}
                              {c.status !== "completed" ? `, ${c.status}` : ""}
                            </span>
                          ))}
                        </td>
                        <td>{a.note.charAt(0).toUpperCase() + a.note.slice(1)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p>
              The help line number on every screen, <code>{HELP_LINE}</code>, is made up too.
            </p>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="results">
            <h2>Results</h2>
            <h3 className="h3">Our Nigerian test questions</h3>
            <p>
              Ten questions written for this project, in English and Pidgin, each checked by a grader: the right lookups,
              the right action, the right words, and none of the forbidden ones. The questions and the grader are in{" "}
              <code>benchmark/ng_ussd.json</code>. Each run sent every question once, through the full USSD path, from a
              laptop in Lagos.
            </p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Case</th>
                    <th>Question</th>
                    <th className="r">{run3.label}</th>
                    <th className="r">Seconds</th>
                  </tr>
                </thead>
                <tbody>
                  {run3.results.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">{r.id}</td>
                      <td>{r.title}</td>
                      <td className="r">{r.passed ? "Pass" : "Fail"}</td>
                      <td className="r nowrap">{r.seconds.map((s) => s.toFixed(1)).join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              <Label kind="measured" /> {run3.label}, the first with every screen checked in code:{" "}
              <strong>{run3.passed} of 10 passed</strong>, and the slowest screen took{" "}
              <strong>{run3.slowestSeconds.toFixed(2)} s</strong>. Two numbers in a row mean two screens: a question, then
              the caller&rsquo;s reply.
            </p>
            <p>
              <Label kind="measured" /> {run2.label}: <strong>{run2.passed} of 10 passed</strong>, slowest screen{" "}
              {run2.slowestSeconds.toFixed(2)} s.
            </p>
            <p>
              <Label kind="measured" /> {run1.label}, the first of the day: <strong>{run1.passed} of 10 passed</strong>, and
              one question needed the holding screen. The two failures, and what we changed:
            </p>
            <ul className="dash">
              <li>
                <strong>NG08 was our grader&rsquo;s bug.</strong> The reply was right (&ldquo;we cannot lend money&rdquo;),
                but the grader&rsquo;s pattern for a forbidden promise also matched &ldquo;we can&rdquo; inside &ldquo;we
                cannot&rdquo;. We fixed the pattern, added tests for it, and recorded the change in the case file.
              </li>
              <li>
                <strong>NG10 was a mismatch between the model and the test.</strong> With two N10,000 payments, the model
                listed the newest first. The test always answers 1 and expects the earliest payment, so the other payment was
                reversed. We added one line to the handbook, list payments earliest first, so 1 is always the earliest. We
                also added: reply in English unless the caller chose Pidgin.
              </li>
            </ul>
            <p>
              Ten questions, one run each, is a check, not a benchmark. All three runs&rsquo; raw files are in{" "}
              <code>benchmark/results/stage2/</code>.
            </p>

            <h3 className="h3">Speed on the AfriVal tasks</h3>
            <p>
              AfriVal is a public benchmark of African customer-service tasks, published on 3 December 2026, with a USSD
              channel. We used its 18 open USSD tasks and its unmodified runner. We call our score &ldquo;AfriVal open split, self-reported&rdquo;: it is not an
              official AfriVal score.
            </p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Model and setting</th>
                    <th className="r">Passed</th>
                    <th className="r">Median</th>
                    <th className="r">Over 10 s</th>
                    <th>Label</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      Kimi K3.1 Pro
                      <br />
                      <span className="small">Fireworks Ultra-fast, default thinking</span>
                    </td>
                    <td className="r">12 of 18</td>
                    <td className="r">5.0 s</td>
                    <td className="r">1 of 18</td>
                    <td>
                      <Label kind="measured" />
                    </td>
                  </tr>
                  <tr>
                    <td>
                      DeepSeek V4.1 Flash 1214
                      <br />
                      <span className="small">Fireworks Ultra-fast, default thinking</span>
                    </td>
                    <td className="r">12 of 18</td>
                    <td className="r">4.3 s</td>
                    <td className="r">0 of 18</td>
                    <td>
                      <Label kind="measured" />
                    </td>
                  </tr>
                  <tr>
                    <td>
                      Kimi K3.1 Pro
                      <br />
                      <span className="small">Another provider, normal speed, max thinking</span>
                    </td>
                    <td className="r">
                      9 of 9
                      <span className="small cell-note">test half, every run</span>
                    </td>
                    <td className="r">26.3 s</td>
                    <td className="r">54 of 54</td>
                    <td>
                      <Label kind="published" />
                    </td>
                  </tr>
                  <tr>
                    <td>
                      DeepSeek V4.1 Flash
                      <br />
                      <span className="small">Another provider, normal speed, high thinking</span>
                    </td>
                    <td className="r">
                      8 of 9
                      <span className="small cell-note">test half, every run</span>
                    </td>
                    <td className="r">6.6 s</td>
                    <td className="r">6 of 54</td>
                    <td>
                      <Label kind="published" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Our runs used one run per task, from a laptop in Lagos, so every call also crossed to the US and back. The
              published runs used three runs per task. Most of our failures were replies too long for one screen: 4 of
              Kimi&rsquo;s 6. All numbers, commands and raw files are in{" "}
              <a href={`${REPO_URL}/blob/main/benchmark/RESULTS.md`}>benchmark/RESULTS.md</a>.
            </p>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="api">
            <h2>API</h2>
            <h3 className="h3">
              <code>POST /api/ussd/&lt;secret&gt;</code>
            </h3>
            <p>
              The Africa&rsquo;s Talking callback. It takes the form fields above and answers{" "}
              <code>text/plain</code> starting with <code>CON</code> or <code>END</code>. The secret is part of the URL
              and is not published.
            </p>
            <ul className="dash">
              <li>
                A wrong secret gets <code>403</code> and <code>END This line is not available.</code>
              </li>
              <li>
                A request without <code>sessionId</code> or <code>phoneNumber</code> gets <code>400</code>.
              </li>
              <li>
                <code>GET</code> with the right secret returns a one-line health check.
              </li>
            </ul>

            <h3 className="h3">
              <code>POST /api/phone</code>
            </h3>
            <p>
              The website phone. It runs the same USSD logic and streams each step as it happens. Send JSON:
            </p>
            <pre className="code">{`{
  "sessionId": "web-3f9c2a1b-7d4e",      // "web-" then 8 to 64 letters, digits or dashes
  "phoneNumber": "+2348010000001",        // one of the six demo callers
  "text": ""                              // everything typed this call, joined by *
}`}</pre>
            <p>
              The answer is newline-delimited JSON: one <code>step</code> line for each step, then one{" "}
              <code>screen</code> line. For example:
            </p>
            <pre className="code">{`{"type":"step","step":{"label":"Looked up account","kind":"lookup","startMs":36.9,"endMs":36.9}}
{"type":"step","step":{"label":"Checked credits, last 72 hours","kind":"lookup","startMs":36.9,"endMs":40.2}}
{"type":"step","step":{"label":"Thought and wrote the reply","kind":"model","startMs":40.2,"endMs":4258.6}}
{"type":"screen","reply":"END No N45,000 entered your DemoPay in the last 72 hours. ...","kind":"answer","elapsedMs":4261}`}</pre>
            <ul className="dash">
              <li>
                Browsers on other websites get <code>403</code>. Requests with no <code>Origin</code> header, like{" "}
                <code>curl</code>, are allowed and count against the same limits.
              </li>
              <li>
                More than 40 questions from one connection in 10 minutes, or 3,000 in a day across everyone, gets{" "}
                <code>429</code>.
              </li>
            </ul>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="limits">
            <h2>Limits</h2>
            <ul className="dash">
              <li>
                <strong>A test network, not a live code.</strong> Ten Seconds is built for Africa&rsquo;s Talking&rsquo;s
                sandbox. No Nigerian network sends real calls to it.
              </li>
              <li>
                <strong>Going live is a business step, and it is costed.</strong> Africa&rsquo;s Talking&rsquo;s shared
                code costs N53,750 a month plus 7.5% VAT, after checks on a registered company.{" "}
                <Label kind="published" /> <a href={SOURCES.atUssdCode.url}>Africa&rsquo;s Talking</a>. Setup usually
                takes one to two business days. <Label kind="published" />{" "}
                <a href={SOURCES.telerivetNg.url}>Telerivet</a>. A code of its own needs NCC approval and fees, and
                connecting it to MTN costs N500,000. <Label kind="published" />{" "}
                <a href={SOURCES.atUssdCode.url}>Africa&rsquo;s Talking</a>
              </li>
              <li>
                <strong>Callers pay for USSD.</strong> Under Nigeria&rsquo;s end-user billing, a USSD banking session costs
                the caller N6.98 of airtime for up to 120 seconds. <Label kind="published" />{" "}
                <a href={SOURCES.nccUssd.url}>NCC</a>
              </li>
              <li>
                <strong>Speed varies.</strong> In our second and third test runs the model&rsquo;s first token came back
                in a median of 1.0 second. In the recorded calls on the home page it took from 1.0 to 6.5 seconds, and the
                slowest call needed two holding screens. <Label kind="measured" />
              </li>
              <li>
                <strong>English and Pidgin only.</strong> Hausa, Yoruba and Igbo are not supported yet.
              </li>
              <li>
                <strong>DemoPay is fictional.</strong> A real service would need a real wallet&rsquo;s systems and
                permission to act on its accounts.
              </li>
            </ul>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section" id="related">
            <h2>Related work</h2>
            <p>Ten Seconds is not the first AI on USSD. Others we know of:</p>
            <ul className="dash">
              <li>
                <a href={SOURCES.ussdAi.url}>USSD-AI</a> puts a general AI assistant on USSD and SMS through Africa&rsquo;s
                Talking. It was built in early December 2026 for another hackathon.
              </li>
              <li>
                <a href={SOURCES.afrigpt.url}>AfriGPT</a> from Africell Angola answers questions over SMS and USSD.
              </li>
              <li>
                <a href={SOURCES.skydew.url}>SkyDew</a> turns phones that can use SMS or USSD into an AI terminal.
              </li>
            </ul>
            <p>
              Ten Seconds is narrower on purpose. It answers one kind of money question, acts on the caller&rsquo;s account
              with tools, and is built around the ten-second clock: a holding screen, a hard stop and a safe answer.
            </p>
          </section>

          {/* ------------------------------------------------------------------ */}
          <section className="doc-section faq" id="faq">
            <h2>Questions</h2>
            <details>
              <summary>Is this live on a real network?</summary>
              <p>
                No. It is built for Africa&rsquo;s Talking&rsquo;s free sandbox, which you reach through their simulator. Going
                live costs money and needs a registered company. See <a href="#limits">Limits</a>.
              </p>
            </details>
            <details>
              <summary>Why USSD, and not WhatsApp or an app?</summary>
              <p>
                Because the people most exposed to this trick are often on basic phones, or have no data. USSD works on
                every phone on the network, with no internet and nothing to install.
              </p>
            </details>
            <details>
              <summary>Why a thinking model, and not a fixed menu?</summary>
              <p>
                Callers describe what happened in their own words: &ldquo;45k&rdquo;, &ldquo;my customer talk say&rdquo;,
                &ldquo;I don already give am my OTP&rdquo;. The model maps that onto the records and picks the right action.
                The menu still has fixed options for people who prefer them.
              </p>
            </details>
            <details>
              <summary>What happens if the model is slow or down?</summary>
              <p>
                At {seconds(HOLD_AFTER_MS)} the caller gets the holding screen while the work carries on. If there is still
                no answer, or anything fails, the caller gets the safe answer: do not send money, try again, or call the
                help line.
              </p>
            </details>
            <details>
              <summary>What stops the AI from making up a number?</summary>
              <p>
                Code checks every amount, time, phone number and reference on the screen against the records and the
                caller&rsquo;s own words before it is sent. A figure from nowhere sends the screen back for one rewrite.
                If it still fails, the caller gets the safe answer instead.
              </p>
            </details>
            <details>
              <summary>What if a caller types their PIN?</summary>
              <p>
                It is hidden before the model sees the message. If the caller says they already shared a PIN or code, the
                handbook says to lock the account first and give the help line.
              </p>
            </details>
            <details>
              <summary>Could someone reverse or lock another person&rsquo;s money?</summary>
              <p>
                No. Every tool works only on the account of the number that is calling, and none of them takes a phone
                number from the model.
              </p>
            </details>
            <details>
              <summary>Is DemoPay a real wallet?</summary>
              <p>
                No. DemoPay is fictional. Every account, person, number and payment is invented for this demo.
              </p>
            </details>
          </section>
        </article>
      </div>
    </div>
  );
}
