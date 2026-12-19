"use client";

import { useEffect, useState } from "react";

export type TocItem = { id: string; label: string };

// The contents list beside the docs. It marks the section being read, so a
// reader always knows where they are in a long page.
export function DocsToc({ items }: { items: TocItem[] }) {
  const [current, setCurrent] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const sections = items.map((i) => document.getElementById(i.id)).filter((el): el is HTMLElement => Boolean(el));
    if (!sections.length) return;
    const update = () => {
      // The current section is the last one whose top has passed a line near the top of the screen.
      const line = window.innerHeight * 0.28;
      let id = sections[0].id;
      for (const el of sections) {
        if (el.getBoundingClientRect().top - line <= 0) id = el.id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        id = sections[sections.length - 1].id;
      }
      setCurrent(id);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items]);

  // On narrow screens the list is a row of chips: keep the current one in view.
  useEffect(() => {
    const link = document.querySelector<HTMLAnchorElement>(`.toc a[href="#${current}"]`);
    const list = link?.closest<HTMLElement>(".toc");
    if (!link || !list || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({ left: link.offsetLeft - 16, behavior: "smooth" });
  }, [current]);

  return (
    <nav className="toc" aria-label="On this page">
      {items.map((item) => (
        <a key={item.id} href={`#${item.id}`} aria-current={item.id === current ? "true" : undefined}>
          {item.label}
        </a>
      ))}
    </nav>
  );
}
