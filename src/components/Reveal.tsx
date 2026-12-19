"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Shows each [data-reveal] element once, as it scrolls into view. The hidden
// starting state only applies once JavaScript runs (the "js" class), so the
// page is never stuck invisible.
export function Reveal() {
  const pathname = usePathname();
  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.04 },
    );
    items.forEach((el) => observer.observe(el));
    // A safety net: nothing stays hidden for long, whatever happens.
    const safety = window.setTimeout(() => items.forEach((el) => el.classList.add("is-in")), 4000);
    return () => {
      observer.disconnect();
      window.clearTimeout(safety);
    };
  }, [pathname]);
  return null;
}
