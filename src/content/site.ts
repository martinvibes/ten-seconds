// Facts used on the site. Every number says where it comes from: "measured"
// means we ran it; "published" means someone else published it, with a link.

export const REPO_URL = "https://github.com/martinvibes/ten-seconds";

/** Where the phone API lives. Empty means the same site (the server build). */
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

/** The Africa's Talking sandbox channel (a shared sandbox code, not a live one). */
export const USSD_CODE = process.env.NEXT_PUBLIC_USSD_CODE ?? "*384*12016#";

/** What Africa's Talking shows the caller when the callback gives no proper answer in time (SOURCES.atFailed). */
export const AT_FAILED_MESSAGE =
  "Dear customer, the network is experiencing technical problems and your request was not processed. Please try again later";

/** About how long the network waits for each answer (SOURCES.tenSecondRule). */
export const NETWORK_LIMIT_MS = 10_000;

export const SOURCES = {
  somic: {
    name: "GSMA, The State of Mobile Internet Connectivity 2026",
    url: "https://www.gsma.com/somic/wp-content/uploads/2026/09/The-State-of-Mobile-Internet-Connectivity-2026.pdf",
  },
  mobileEconomy: {
    name: "GSMA, The Mobile Economy Africa 2026",
    url: "https://www.gsma.com/about-us/regions/africa/wp-content/uploads/2026/06/AFRICA_ME2026_R_Web.pdf",
  },
  nibss: {
    name: "NIBSS fraud report for 2025, as reported by Vanguard",
    url: "https://allafrica.com/stories/202601230595.html",
  },
  nibssDirect: {
    name: "NIBSS",
    url: "https://nibss-plc.com.ng/digital-payment-fraud-drops-51-to-n25-85b-lagos-accounts-for-63/",
  },
  efina: {
    name: "EFInA, Access to Financial Services in Nigeria 2023",
    url: "https://a2f.ng/wp-content/uploads/2024/07/A2F-2023-SURVEY-REPORT-1.pdf",
  },
  nccUssd: {
    name: "NCC, end-user billing for USSD banking",
    url: "https://www.ncc.gov.ng/frequently-asked-questions/end-user-billing-eub-policy-ussd-banking-transactions-nigeria",
  },
  atUssdCode: {
    name: "Africa's Talking help, \"How do I get a USSD code in Nigeria\" (archived April 2026)",
    url: "https://web.archive.org/web/20260415122449/https://help.africastalking.com/en/articles/2298228-how-do-i-get-a-ussd-code-in-nigeria",
  },
  atSandbox: {
    name: "Africa's Talking help, getting started on the sandbox (archived June 2026)",
    url: "https://web.archive.org/web/20260603211301/https://help.africastalking.com/en/articles/1170660-how-do-i-get-started-on-the-africa-s-talking-sandbox",
  },
  atLimits: {
    name: "Africa's Talking help, USSD session length for Nigerian networks (archived April 2026)",
    url: "https://web.archive.org/web/20260415133923/https://help.africastalking.com/en/articles/2298298-how-long-is-the-duration-of-a-ussd-session-for-nigerian-telcos",
  },
  atFailed: {
    name: "Africa's Talking help, the message callers see when a callback fails (archived April 2026)",
    url: "https://web.archive.org/web/20260415122053/https://help.africastalking.com/en/articles/483613-why-am-i-receiving-dear-customer-the-network-is-experiencing-technical-problems-and-your-request-was-not-processed-please-try-again-later-response-from-at-api",
  },
  tenSecondRule: {
    name: "HelloDuty, getting started with the Africa's Talking USSD API (June 2026)",
    url: "https://helloduty.com/blogs/getting-started-with-the-africas-talking-ussd-api",
  },
  telerivetNg: {
    name: "Telerivet, USSD in Nigeria",
    url: "https://www.telerivet.com/product/ussd/country/ng",
  },
  atSimulator: {
    name: "Africa's Talking simulator",
    url: "https://developers.africastalking.com/simulator",
  },
  afrival: {
    name: "AfriVal open tasks, published runs (open_work_default_episodes.jsonl)",
    url: "https://github.com/martinvibes/ten-seconds/blob/main/benchmark/RESULTS.md",
  },
  ussdAi: { name: "USSD-AI", url: "https://github.com/emmanuelakbi/ussd-ai" },
  afrigpt: {
    name: "Africell AfriGPT",
    url: "https://techafricanews.com/2025/09/29/africell-angola-launches-afrigpt-the-countrys-first-ai-service-via-sms-and-ussd/",
  },
  skydew: { name: "SkyDew", url: "https://skydew.org/" },
} as const;

/** Seconds a screen in AfriVal's USSD tasks. See benchmark/RESULTS.md. */
export const SPEED = [
  {
    model: "Kimi K3.1 Pro",
    how: "Normal speed, max thinking",
    seconds: 26.3,
    over: "54 of 54 runs over 10 s",
    kind: "published" as const,
  },
  {
    model: "DeepSeek V4.1 Flash",
    how: "Normal speed, high thinking",
    seconds: 6.6,
    over: "6 of 54 runs over 10 s",
    kind: "published" as const,
  },
  {
    model: "Kimi K3.1 Pro",
    how: "Fireworks Ultra-fast, default thinking",
    seconds: 5.0,
    over: "1 of 18 runs over 10 s",
    kind: "measured" as const,
  },
  {
    model: "DeepSeek V4.1 Flash 1214",
    how: "Fireworks Ultra-fast, default thinking",
    seconds: 4.3,
    over: "0 of 18 runs over 10 s",
    kind: "measured" as const,
  },
];
