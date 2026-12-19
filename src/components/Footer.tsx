import Link from "next/link";
import { REPO_URL } from "../content/site";

export function Footer() {
  return (
    <footer className="site-footer" data-theme="dark">
      <div className="wrap">
        <p>DemoPay is fictional. All accounts, people and phone numbers are made up. Built for the Fireworks Ultra-fast Buildathon.</p>
        <p className="site-footer__links">
          <Link href="/docs">Docs</Link>
          <a href={REPO_URL}>Source on GitHub</a>
        </p>
      </div>
    </footer>
  );
}
