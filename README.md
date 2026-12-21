<p align="center">
  <img src="docs/media/logo.svg" width="88" alt="Ten Seconds logo" />
</p>

<h1 align="center">Ten Seconds</h1>

<p align="center"><b>Ask in your own words. Answered in ten seconds.</b><br/>An AI help line for basic phones with no internet, on USSD, built on Kimi K3.1 Pro and Fireworks Ultra-fast.</p>

<p align="center">
  <a href="https://youtu.be/aiBLAPr_H5s"><img alt="Watch the demo video, 3 minutes 51 seconds" src="https://img.shields.io/badge/demo%20video-3%3A51-2ff0d2?style=flat-square&labelColor=07090b&logo=youtube&logoColor=white" /></a>
  <a href="https://ten-seconds.vercy.fun"><img alt="Try it on the website" src="https://img.shields.io/badge/try%20it-the%20website-2ff0d2?style=flat-square&labelColor=07090b" /></a>
  <a href="#on-a-phone-network"><img alt="USSD on the Africa's Talking sandbox" src="https://img.shields.io/badge/USSD-Africa%27s%20Talking%20sandbox-edebe4?style=flat-square&labelColor=07090b" /></a>
  <a href="#how-it-works"><img alt="Kimi K3.1 Pro on Fireworks Ultra-fast" src="https://img.shields.io/badge/model-Kimi%20K3.1%20Pro%20%C2%B7%20Ultra--fast-edebe4?style=flat-square&labelColor=07090b" /></a>
  <a href="#results"><img alt="Median screen 2.79 seconds, measured" src="https://img.shields.io/badge/median%20screen-2.79%20s%2C%20measured-2ff0d2?style=flat-square&labelColor=07090b" /></a>
  <a href="#results"><img alt="0 of 12 screens over 10 seconds, measured" src="https://img.shields.io/badge/over%2010%20s-0%20of%2012%2C%20measured-2ff0d2?style=flat-square&labelColor=07090b" /></a>
  <img alt="123 tests passing" src="https://img.shields.io/badge/tests-123%20passing-edebe4?style=flat-square&labelColor=07090b" />
  <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-edebe4?style=flat-square&labelColor=07090b" />
</p>

<p align="center">
  <a href="https://ten-seconds.vercy.fun"><b>Website</b></a> ·
  <a href="https://youtu.be/aiBLAPr_H5s"><b>Demo video</b></a> ·
  <a href="https://ten-seconds.vercy.fun/docs"><b>Docs</b></a> ·
  <a href="#60-second-tour-for-judges"><b>Tour for judges</b></a> ·
  <a href="#see-it"><b>Screenshots</b></a> ·
  <a href="#results"><b>Results</b></a> ·
  <a href="#honest-limits"><b>Limits</b></a>
</p>

<p align="center">
  <a href="https://ten-seconds.vercy.fun"><img src="docs/media/hero.jpg" width="100%" alt="The Ten Seconds website: Ask in your own words. Answered in ten seconds. Below it, the made-up callers, the phone and the steps of a call." /></a>
</p>

A stranger calls: "I sent you ₦45,000 by mistake. Send it back." On a basic phone with no data, you cannot open an app to
check. Ten Seconds is a USSD code you dial instead. You ask in your own words, and a thinking AI checks the wallet, acts,
checks its own answer and replies on one 160-character screen, before the network hangs up at about 10 seconds.

| Who | What they do on a call |
|---|---|
| **The caller** | Dials a code on any phone, no data needed, and types the question in English or Pidgin. |
| **Kimi K3.1 Pro on Fireworks Ultra-fast** | Reads the wallet records, thinks, takes an action when one is needed (a reversal, a lock, a scam report) and writes one screen. |
| **Plain code** | Hides any PIN before the AI sees it, ties every action to the caller's own number, checks every screen, and gives a safe answer if anything fails. |
| **The network** | Waits about 10 s for each screen. In our last run the median screen took 2.79 s and none took over 10 s *(measured)*. |

Built solo for the **Fireworks Ultra-fast Buildathon, Indie track**.

- Website: https://ten-seconds.vercy.fun
- Demo video: https://youtu.be/aiBLAPr_H5s (3 minutes 51 seconds)
- Docs: https://ten-seconds.vercy.fun/docs
- USSD: Africa's Talking sandbox code `*384*12016#`
- Licence: MIT

> **DemoPay is fictional.** Every account, person, phone number and payment here is made up. Every number in this README
> is labelled **measured** (we ran it) or **published** (someone else did, with a link).

---

## Demo video

<p align="center">
  <a href="https://youtu.be/aiBLAPr_H5s"><img src="https://img.youtube.com/vi/aiBLAPr_H5s/maxresdefault.jpg" width="100%" alt="Watch the Ten Seconds demo video on YouTube" /></a>
</p>

**[Watch it on YouTube](https://youtu.be/aiBLAPr_H5s)**. It runs 3 minutes 51 seconds, narrated by the builder in their own voice. The calls in it
are real recordings from the website and from our own Africa's Talking sandbox call.

| Time | What it shows |
|---|---|
| [0:00](https://youtu.be/aiBLAPr_H5s?t=0) | The problem: "I sent you money by mistake" |
| [0:15](https://youtu.be/aiBLAPr_H5s?t=15) | How big it is: fraud figures and who has no mobile internet |
| [0:34](https://youtu.be/aiBLAPr_H5s?t=34) | USSD's 10-second limit, and why a careful model at normal speed misses it |
| [0:57](https://youtu.be/aiBLAPr_H5s?t=57) | Ten Seconds in one line |
| [1:10](https://youtu.be/aiBLAPr_H5s?t=70) | A live call as Titi, in Pidgin, step by step |
| [1:52](https://youtu.be/aiBLAPr_H5s?t=112) | The race, and 24 timed answers against the 10 s line |
| [2:15](https://youtu.be/aiBLAPr_H5s?t=135) | Our own call on the Africa's Talking sandbox |
| [2:23](https://youtu.be/aiBLAPr_H5s?t=143) | The rules kept in plain code |
| [2:38](https://youtu.be/aiBLAPr_H5s?t=158) | Ngozi: the money really arrived, so it books a reversal |
| [2:48](https://youtu.be/aiBLAPr_H5s?t=168) | How it was built: Claude Code through Fireworks Nexus |
| [3:11](https://youtu.be/aiBLAPr_H5s?t=191) | My favorite feature about Fireworks Nexus, with the measured example |
| [3:40](https://youtu.be/aiBLAPr_H5s?t=220) | Where to try it |

## The problem

The trick is simple. A stranger says he sent you money by mistake and asks you to send it back. Either nothing came in
(the text was fake), or stolen money did come in and sending it on by hand pulls you into the fraud. The right answer
depends on what the wallet records show, and that is hard to check on a button phone with someone pressing you on the
line.

- In rural Nigeria, 94% of adults own a mobile phone, but only 33% use mobile internet. *Published: [GSMA, The State of Mobile Internet Connectivity 2026](https://www.gsma.com/somic/wp-content/uploads/2026/09/The-State-of-Mobile-Internet-Connectivity-2026.pdf).*
- Nigerian banks and payment firms reported ₦25.85 billion lost to fraud in 2025, across 67,518 cases. Social engineering, tricking people into acting, was the top method, at 47% of cases. *Published: [NIBSS](https://nibss-plc.com.ng/digital-payment-fraud-drops-51-to-n25-85b-lagos-accounts-for-63/), reported by [Vanguard](https://allafrica.com/stories/202601230595.html).* This covers all fraud, not only this scam.

USSD reaches those phones, but it gives each screen about 10 seconds. A careful thinking model at normal speed took up to
11.71 s on our questions *(measured)*, so it would often be cut off. Fireworks Ultra-fast is what makes a thinking model
fit inside a USSD screen.

## 60-second tour for judges

No account and no phone needed.

1. Open **[ten-seconds.vercy.fun](https://ten-seconds.vercy.fun)** and press **Make a call**.
2. Pick **Titi** ("Nothing came in"). Tap `one man say he send me 45000 by mistake make i send am back`. Each step and its
   time appear beside the phone, and the answer says no ₦45,000 came in. Do not send money.
3. Pick **Ngozi** ("N45,000 really arrived") and ask the same thing in your own words. This time the money is there, so
   it books a reversal and gives a reference such as `RV-6295`.
4. Tap `a man called and asked for my PIN to fix my account`. It never asks for a PIN, and a PIN you type is hidden
   before the AI sees it.
5. Scroll to the race and press **Start the race**. One question goes to Kimi K3.1 Pro at normal speed and to Ten Seconds
   on Ultra-fast at the same moment.
6. Open **[the docs](https://ten-seconds.vercy.fun/docs)** for a call step by step, the rules, the tests and the limits.

### On a phone network

The USSD line runs on Africa's Talking's free sandbox, code `*384*12016#`. Open
https://developers.africastalking.com/simulator (a free Africa's Talking account works if it asks you to sign in), enter a
real Nigerian number in full with the `+`, open USSD and dial the code. We called it this way on 20 Dec 2026 and got the
answer shown below. Full steps: [docs, *Try it*](https://ten-seconds.vercy.fun/docs#try).

## See it

Every picture below is the published website or our own Africa's Talking simulator call. No mock-ups. The people are
made-up DemoPay accounts.

<table>
  <tr>
    <td width="50%"><img src="docs/media/titi-best.jpg" alt="Titi's call: no N45,000 entered, do not send money, with each step timed" /><br/><sub><b>Nothing came in.</b> Titi's live call, answered in 1.42 s. The steps and their times are listed beside the phone.</sub></td>
    <td width="50%"><img src="docs/media/ngozi-final.jpg" alt="Ngozi's call: do not send it back by hand, reversal RV-6295" /><br/><sub><b>The money really arrived.</b> The AI chose a reversal and quoted its reference, all in 3.54 s.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/race.png" alt="The race: normal speed 7.80 s against Ultra-fast 1.88 s" /><br/><sub><b>The race.</b> The same question at the same moment: 7.80 s at normal speed, 1.88 s on Ultra-fast. One of three recorded races; in another, Ultra-fast was slower (see <a href="#results">Results</a>).</sub></td>
    <td><img src="docs/media/safety.jpg" alt="The safety rules kept in plain code" /><br/><sub><b>Rules in plain code.</b> What a money help line cannot bend is not left to the AI.</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="25%"><img src="docs/media/at-menu.png" alt="The DemoPay menu on the Africa's Talking simulator" /><br/><sub><b>The menu</b> on the Africa's Talking sandbox.</sub></td>
    <td width="25%"><img src="docs/media/at-answer.png" alt="The answer on the Africa's Talking simulator: only N2,000 came in" /><br/><sub><b>The answer</b> on the sandbox. Amina is a made-up account.</sub></td>
    <td width="50%"><img src="docs/media/docs.jpg" alt="The docs page" /><br/><sub><b>The docs.</b> The problem, a call step by step, the engine, the rules, the tests and the limits.</sub></td>
  </tr>
</table>

## How it works

```mermaid
sequenceDiagram
    autonumber
    actor C as Caller (basic phone)
    participant AT as Africa's Talking USSD
    participant S as Ten Seconds (Railway)
    participant K as Kimi K3.1 Pro, Fireworks Ultra-fast
    participant W as DemoPay wallet (fictional)

    C->>AT: Dials *384*12016#, types the question
    AT->>S: POST /api/ussd/<secret>
    S->>S: Hide any PIN, code or card number (plain code)
    S->>W: Look up the caller's account and 72 h of payments
    S->>K: Question + records + handbook
    K->>W: Act if needed: reversal, lock or scam report (bound to the caller's number)
    K-->>S: One screen of text
    S->>S: Check the screen: length, no PIN request, no refund promise, every figure real
    S-->>AT: CON or END, at most 160 basic-phone characters
    AT-->>C: The answer, inside about 10 s
```

**The clock.** The network waits about 10 s for each screen.
- **7.5 s:** if no checked answer is ready, the caller gets a holding screen and the work carries on. Pressing 1 shows the answer, with a fresh 10 s.
- **After two holding screens:** the caller gets a fixed safe answer: do not send money, call the help line.
- **9 s:** the callback always answers by now.

**The checks.** Every screen is checked in code before it is sent:

| Check | What it blocks |
|---|---|
| Fits one screen | Anything over 160 characters after conversion to basic phone letters |
| Never asks for a secret | Any request for a PIN, BVN, one-time code, password or card number |
| Never promises a refund | Any line that promises a refund |
| Figures are real | Any amount, time, phone number or reference not found in the records, the handbook or the caller's own words |

A screen that breaks a rule goes back to the model once, with a note saying what is wrong and tools switched off. A final
screen that is only too long loses closing sentences, never the reference. Anything else gets the safe answer.

**Bound to the caller.** No tool takes a phone number: the caller's own number is filled in by code, so the model cannot
touch another account.

## How Fireworks is used

| Fireworks piece | What Ten Seconds does with it |
|---|---|
| **Ultra-fast** (`kimi-k3p1-pro-ultrafast`) | Answers every call. Thinking, tool calls and the reply fit inside one USSD screen's 10 s. |
| **Kimi K3.1 Pro at normal speed** | The left phone in the race and the speed comparison, so the difference is measured, not claimed. |
| **Streaming and `x-session-affinity`** | Streaming is on, and the session id reuses the prompt cache across the screens of one call. |
| **Nexus** | Development ran through the Fireworks Nexus gateway, and the app calls Fireworks with the Nexus key. See [How Nexus was used](#how-nexus-was-used). |

## Results

Every number is labelled **measured** (we ran it) or **published** (someone else did, with a link). All raw files are in [`benchmark/`](benchmark/).

### Our 10 Nigerian questions

These are 10 USSD questions in English and Pidgin, written before any prompt work. They are in [`benchmark/ng_ussd.json`](benchmark/ng_ussd.json), with a grader that checks the lookups, the action, the words used and the forbidden words. Each run sent every question once through the full USSD path, from a laptop in Lagos.

| Run (19 Dec 2026, measured) | Model | Passed | Median a screen | Slowest | Screens over 10 s |
|---|---|---|---|---|---|
| Run 1 | Kimi K3.1 Pro, Ultra-fast | 8 of 10 | 2.11 s | 6.10 s, plus one holding screen at 7.50 s | 0 of 12 |
| Run 2 | Kimi K3.1 Pro, Ultra-fast | 10 of 10 | 2.55 s | 5.30 s | 0 of 12 |
| Run 3, screens checked in code | Kimi K3.1 Pro, Ultra-fast | 10 of 10 | 2.79 s | 3.55 s | 0 of 12 |
| Same model, normal speed, no holding screen | Kimi K3.1 Pro | 10 of 10 | 9.18 s | 11.71 s | 4 of 12 |

**Run 1's two failures:**
- One was our grader's bug: "we can" matched inside "we cannot".
- The other was a numbering mismatch on two equal payments.

We fixed the grader with a test, and added two lines to the handbook: list payments earliest first, and reply in English unless the caller chose Pidgin. Ten questions, one run each, is a check, not a benchmark.

### The race (measured, recorded once each, in a fixed order)

| Race | Normal speed | Ten Seconds on Ultra-fast |
|---|---|---|
| Ngozi, the money really arrived | 6.39 s | 9.01 s (holding screen at 7.50 s) |
| Titi, nothing came in | 7.80 s | 1.88 s |
| Chidi, someone asked for a PIN | 8.19 s | 4.73 s |

In Ngozi's race, Ultra-fast was slow to start: its first token took 3.7 s, then 3.3 s, where it usually takes about 1 s. The holding screen covered it.

### AfriVal's 18 USSD tasks

[AfriVal](https://github.com/afrival/afrival-study-2026) is a public benchmark of African customer-service tasks. Our score is "AfriVal open split, self-reported"; it is not an official AfriVal score.

| Model and setting | Passed | Median a screen | Runs over 10 s | Label |
|---|---|---|---|---|
| Kimi K3.1 Pro, Fireworks Ultra-fast, default thinking | 12 of 18 | 5.0 s | 1 of 18 | measured, one run a task, from Lagos |
| DeepSeek V4.1 Flash 1214, Fireworks Ultra-fast, default thinking | 12 of 18 | 4.3 s | 0 of 18 | measured, one run a task, from Lagos |
| Kimi K3.1 Pro, normal speed, max thinking, another provider | 9 of 9 test-half tasks, every run | 26.3 s | 54 of 54 | published by AfriVal |
| DeepSeek V4.1 Flash, normal speed, high thinking, another provider | 8 of 9 test-half tasks, every run | 6.6 s | 6 of 54 | published by AfriVal |

**The split.** Within each channel, case IDs are sorted by SHA-256. The first 9 are dev and the last 9 are test ([`benchmark/split.json`](benchmark/split.json)), saved before any prompt work. Our AfriVal rows are the bare model through AfriVal's unmodified runner. Ten Seconds itself, with its checks, has not been scored on AfriVal.

Details and commands: [`benchmark/RESULTS.md`](benchmark/RESULTS.md).

## Run it yourself

You need Node 22 and a Fireworks API key.

```bash
npm install
npm test                       # 123 tests, no network needed
FIREWORKS_API_KEY=... npm run ng   # the 10 Nigerian questions, live
FIREWORKS_API_KEY=... npm run dev  # the website on http://localhost:3000
```

Hosting: the website is on [Vercy](https://vercy.fun) (`vercy deploy`, `nextjs-server` type, with `NEXT_PUBLIC_API_BASE` set to the phone line's address). The phone line and every model call run on [Railway](https://railway.com) (`railway up`), as one long-lived Node server, with `FIREWORKS_API_KEY`, `USSD_CALLBACK_TOKEN` and `WEB_ORIGINS` set there. We first ran both on Vercy's free 105 MB server, but answers there took 10 to 12 s against 1 to 2 s on Railway, past Africa's Talking's limit. *Measured on 20 Dec 2026, three questions each.*

| Setting | What it is |
|---|---|
| `FIREWORKS_API_KEY` | Required for live answers. Keep it in `.env.local`; it is never committed. |
| `USSD_CALLBACK_TOKEN` | The secret part of the Africa's Talking callback URL, `/api/ussd/<token>`. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Optional Upstash Redis for sessions across servers. Without them, memory is used. |
| `WEB_ORIGINS` | Websites allowed to call `/api/phone` from a browser. |
| `NEXT_PUBLIC_USSD_CODE` | The code shown on the website's phone. Defaults to the sandbox code `*384*12016#`. |

**Model settings** (in [`src/lib/runtime.ts`](src/lib/runtime.ts) and [`src/lib/engine.ts`](src/lib/engine.ts)):

| Role | Model |
|---|---|
| Answers every call | `accounts/fireworks/routers/kimi-k3p1-pro-ultrafast` |
| The race's left phone and the speed comparison | `accounts/fireworks/models/kimi-k3p1-pro` |

- Default thinking, temperature 1.
- Max tokens: 4,096 per answer and 2,048 for a rewrite.
- Streaming is on, and the session id is sent as `x-session-affinity` so the prompt cache is reused.
- Each job stops after 30 s.

## Honest limits

- **Not live.** It runs on Africa's Talking's sandbox. No Nigerian network sends real calls to it.
- **Fake accounts.** DemoPay is fictional; there is no real wallet behind it.
- **Languages.** English and Pidgin only. Hausa, Yoruba and Igbo are not supported.
- **Not measured yet:** how much time a caller saves. That needs real people, and we have not run those interviews.
- **Where it still fails:**
  - Speed varies, and a slow first token can still push an answer past 7.5 s, as in Ngozi's race. The holding screen catches it, but the caller has to press 1.
  - The figure check only knows the records it was given, the handbook and the caller's words.
- **A planned fifth check**, a second look by another model, is not built.

## What it would take to go live

- **A live short code.** Africa's Talking's shared code costs ₦53,750 a month plus VAT. A dedicated code also needs NCC approval and fees.
- **A wallet partner.** A real wallet must let the help line act on its accounts.
- **More languages** and interviews with real callers.

## How Nexus was used

Development ran in Claude Code through the Fireworks Nexus gateway; the first session ran before Nexus was connected, and is logged as such. The app itself calls Fireworks models with the Nexus key. Every session is in [`NEXUS_LOG.md`](NEXUS_LOG.md): what was asked, which model served it, and what it produced.

## Credits and disclosure

- **Built with AI.** The planning brief was drafted with Claude. The code was written with Claude Code (Claude Opus 5.5) through Fireworks Nexus, on a Claude subscription.
- **Benchmark.** [AfriVal](https://github.com/afrival/afrival-study-2026) by Njenga Kariuki (code MIT, tasks CC BY 4.0).
- **Africa's Talking.** Its USSD sandbox and documentation.
- **Demo video.** [https://youtu.be/aiBLAPr_H5s](https://youtu.be/aiBLAPr_H5s). Narrated by the builder in their own voice. Motion graphics made with [HyperFrames](https://hyperframes.heygen.com). Music: "Deep Urban" from [Mixkit](https://mixkit.co/free-stock-music/) (Mixkit free licence). Sound effects from the HyperFrames sound kit (Pixabay licence).
- **Licence.** MIT, see [LICENSE](LICENSE).
