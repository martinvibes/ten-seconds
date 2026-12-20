# Ten Seconds

A help line for basic phones with no internet: the caller dials a USSD code, asks in their own words whether money "sent by mistake" really arrived, and a thinking AI checks the wallet, acts, and answers on one 160-character screen before the network hangs up at about 10 seconds.

![The race on the website: the same question sent at the same moment to Kimi K3.1 Pro at normal speed (left, 7.80 s) and to Ten Seconds on Fireworks Ultra-fast (right, 1.88 s)](docs/race.png)

*One of three recorded races on the home page. All three are shown there, including the one where Ultra-fast was slower (see [Results](#results)).*

**DemoPay is fictional.** Every account, person, phone number and payment here is made up.

Built solo for the Fireworks Ultra-fast Buildathon, Indie track.

## Try it

- **Website:** https://ten-seconds.vercy.fun
  - **The phone:** pick a made-up caller, then tap a question or type your own. Try `one man say he send me 45000 by mistake make i send am back` as Titi. Expect an answer in a few seconds, with each step and its time listed beside the phone.
  - **The race:** press **Start the race** to send one question to both phones at once.
- **Docs:** https://ten-seconds.vercy.fun/docs explains the problem, a call step by step, the engine, the rules, the tests and the limits.
- **Africa's Talking simulator:** the USSD line runs on Africa's Talking's free sandbox, on the sandbox code `*384*12016#`. We called it through their simulator on 20 Dec 2026 and got an answer. The steps are in the docs, under *Try it*.

## Who it helps

The trick: a stranger says he sent you money by mistake and asks you to send it back. Either nothing came in (the text was fake), or stolen money did come in and sending it on by hand pulls you into the fraud. The right answer depends on what the wallet records show, and that is hard to check on a button phone with someone pressing you on the line.

- In rural Nigeria, 94% of adults own a mobile phone, but only 33% use mobile internet. *Published: [GSMA, The State of Mobile Internet Connectivity 2026](https://www.gsma.com/somic/wp-content/uploads/2026/09/The-State-of-Mobile-Internet-Connectivity-2026.pdf).*
- Nigerian banks and payment firms reported ₦25.85 billion lost to fraud in 2025, across 67,518 cases. Social engineering, tricking people into acting, was the top method, at 47% of cases. *Published: [NIBSS](https://nibss-plc.com.ng/digital-payment-fraud-drops-51-to-n25-85b-lagos-accounts-for-63/), reported by [Vanguard](https://allafrica.com/stories/202601230595.html).* This covers all fraud, not only this scam.
- **Not measured yet:** how much time a caller saves. That needs real people, and we have not run those interviews.
- **What stands in the way of real use:**
  - **A live short code.** Africa's Talking's shared code costs ₦53,750 a month plus VAT. A dedicated code also needs NCC approval and fees.
  - **A wallet partner.** A real wallet must let the help line act on its accounts.

## How it works

```
caller ──USSD──▶ Africa's Talking ──POST──▶ /api/ussd/<secret> (Railway)
                                              │
     1. hide any PIN, code or card number ────┤  plain code, milliseconds
     2. look up the account, list 72 h of     │
        payments                              │
     3. Kimi K3.1 Pro on Fireworks Ultra-fast │  thinks, calls DemoPay tools:
        (up to 4 model calls)                 │  reversal, lock, scam report
     4. split into CON/END, basic phone       │
        letters only                          │
     5. check the screen in code ─────────────┤  one rewrite, a trim, or the
                                              │  safe answer
     6. any error → the safe answer           │
caller ◀── one screen, ≤160 characters ───────┘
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

A screen that breaks a rule goes back to the model once, with a note saying what is wrong and tools switched off. A final screen that is only too long loses closing sentences, never the reference. Anything else gets the safe answer.

A planned fifth check, a second look by another model, is not built.

**Bound to the caller.** No tool takes a phone number: the caller's own number is filled in by code, so the model cannot touch another account.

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

## Limits

- **Not live.** It runs on Africa's Talking's sandbox. No Nigerian network sends real calls to it.
- **Fake accounts.** DemoPay is fictional; there is no real wallet behind it.
- **Languages.** English and Pidgin only. Hausa, Yoruba and Igbo are not supported.
- **Where it still fails:**
  - Speed varies, and a slow first token can still push an answer past 7.5 s, as in the first race. The holding screen catches it, but the caller has to press 1.
  - The figure check only knows the records it was given, the handbook and the caller's words.

## How Nexus was used

Development ran in Claude Code through the Fireworks Nexus gateway; the first session ran before Nexus was connected, and is logged as such. The app itself calls Fireworks models with the Nexus key. Every session is in [`NEXUS_LOG.md`](NEXUS_LOG.md): what was asked, which model served it, and what it produced.

## Credits and disclosure

- **Built with AI.** The planning brief was drafted with Claude. The code was written with Claude Code (Claude Opus 5.5) through Fireworks Nexus, on a Claude subscription.
- **Benchmark.** [AfriVal](https://github.com/afrival/afrival-study-2026) by Njenga Kariuki (code MIT, tasks CC BY 4.0).
- **Africa's Talking.** Its USSD sandbox and documentation.
- **Demo video.** Narrated by the builder in their own voice. Motion graphics made with [HyperFrames](https://hyperframes.heygen.com). Music: "Deep Urban" from [Mixkit](https://mixkit.co/free-stock-music/) (Mixkit free licence). Sound effects from the HyperFrames sound kit (Pixabay licence).
- **Licence.** MIT, see [LICENSE](LICENSE).
