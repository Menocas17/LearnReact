"use client";

import { useEffect, useRef, useState } from "react";
import type { Heading } from "./toc";

/** Lista de secciones con resaltado de la sección activa y barra de progreso de lectura. */
export function TocList({ headings, mobile = false }: { headings: Heading[]; mobile?: boolean }) {
  const [active, setActive] = useState<string | null>(null);
  const activeRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const els = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;
    const update = () => {
      // La sección activa es la última cuyo título ya pasó la línea bajo la cabecera.
      let current = els[0].id;
      for (const el of els) if (el.getBoundingClientRect().top <= 120) current = el.id;
      setActive(current);
    };
    const observer = new IntersectionObserver(update, { rootMargin: "-80px 0px -60% 0px", threshold: [0, 1] });
    for (const el of els) observer.observe(el);
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [headings]);

  useEffect(() => {
    if (!mobile) activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [active, mobile]);

  return (
    <ol className="space-y-1 text-sm">
      {headings.map((h) => {
        const isActive = h.id === active;
        return (
          <li key={h.id}>
            <a
              ref={isActive ? activeRef : undefined}
              href={`#${h.id}`}
              aria-current={isActive ? "location" : undefined}
              className={`block min-h-11 rounded border-l-2 px-2 py-2.5 xl:min-h-0 xl:py-1.5 ${
                isActive
                  ? "border-primary bg-subtle font-medium text-foreground"
                  : "border-transparent text-muted hover:bg-subtle hover:text-foreground"
              }`}
            >
              {h.title}
            </a>
          </li>
        );
      })}
    </ol>
  );
}
