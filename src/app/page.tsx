export default function Home() {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "48px 20px", lineHeight: 1.55 }}>
      <h1 style={{ fontSize: 32, margin: "0 0 12px" }}>Ten Seconds</h1>
      <p style={{ fontSize: 18, margin: "0 0 16px" }}>
        An AI help line for basic phones with no internet. A caller dials a USSD code and asks in their own words, like
        &ldquo;one man say he send me 45000 by mistake make i send am back&rdquo;. A thinking model checks the wallet, acts, and
        answers on one 160-character screen before the phone network&rsquo;s 10-second limit.
      </p>
      <p style={{ margin: "0 0 16px" }}>
        It runs on the Africa&rsquo;s Talking sandbox, a test network. It is not a live code on Nigerian phone networks.
      </p>
      <footer style={{ marginTop: 40, paddingTop: 16, borderTop: "1px solid #ddd", fontSize: 14 }}>
        DemoPay is fictional. All accounts, people and phone numbers are made up.
      </footer>
    </main>
  );
}
