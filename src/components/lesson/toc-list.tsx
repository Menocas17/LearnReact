"use client";

import { useEffect, useRef, useState } from "react";
import type { Heading } from "./toc";

/** Id de la sección que se está leyendo: la última cuyo título ya pasó la línea bajo la cabecera. */
export function useActiveHeading(headings: Heading[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const els = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;
    const update = () => {
      let current: string | null = null;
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
  return active;
}

/** Texto del resumen del índice móvil: muestra la sección actual para saber dónde estás. */
export function TocSummaryLabel({ headings }: { headings: Heading[] }) {
  const active = useActiveHeading(headings);
  const current = headings.find((h) => h.id === active);
  return (
    <span className="min-w-0 truncate">
      {current ? (
        <>
          <span className="text-muted">Estás en · </span>
          {current.title}
        </>
      ) : (
        <>En esta lección · {headings.length} secciones</>
      )}
    </span>
  );
}

/** Lista de secciones con resaltado de la sección activa. */
export function TocList({ headings, mobile = false }: { headings: Heading[]; mobile?: boolean }) {
  const active = useActiveHeading(headings);
  const activeRef = useRef<HTMLAnchorElement | null>(null);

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
