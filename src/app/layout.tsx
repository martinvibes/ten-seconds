import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Ten Seconds",
  description:
    "An AI help line for basic phones with no internet. Ask in your own words over USSD and get a checked answer on one screen, inside the 10-second limit. DemoPay is fictional.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", color: "#111", background: "#fff" }}>
        {children}
      </body>
    </html>
  );
}
