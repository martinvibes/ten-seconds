"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";

// The header has no fill of its own. It takes the colours of whichever section
// sits under it, so it stays readable over both dark and light sections.
export function Header() {
  const pathname = usePathname();
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const update = () => {
      const under = document
        .elementsFromPoint(window.innerWidth / 2, 34)
        .find((el) => !el.closest(".site-header") && el.closest("[data-theme]"));
      const next = under?.closest("[data-theme]")?.getAttribute("data-theme") === "light" ? "light" : "dark";
      setTheme(next);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  const onDocs = pathname?.startsWith("/docs");
  return (
    <header className="site-header" data-theme={theme}>
      <div className="site-header__bar">
        <Link className="brand" href="/" aria-label="Ten Seconds, home">
          <LogoMark />
          Ten Seconds
        </Link>
        <nav className="nav" aria-label="Main">
          <Link className="nav-extra" href="/#how">
            How it works
          </Link>
          <Link className="nav-extra" href="/#results">
            Results
          </Link>
          <Link href="/docs" aria-current={onDocs ? "page" : undefined}>
            Docs
          </Link>
          <Link className="btn btn-primary btn-sm" href="/#try">
            Try the phone
          </Link>
        </nav>
      </div>
    </header>
  );
}
