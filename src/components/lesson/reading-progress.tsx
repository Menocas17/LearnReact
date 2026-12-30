"use client";

import { useEffect, useRef } from "react";

/**
 * Barra fina de progreso de lectura bajo la cabecera. Mide solo el artículo (no la página
 * entera). Es decorativa (aria-hidden): el índice de la lección ya da la posición a los
 * lectores de pantalla y un progressbar que cambia al hacer scroll sería ruido. Sin
 * transiciones, así que no anima nada con prefers-reduced-motion.
 */
export function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const article = document.querySelector("[data-lesson-article]");
    if (!article) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = article.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const ratio = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${ratio})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-[calc(3.5rem+1px)] z-20 h-0.5">
      <div ref={bar} className="h-full origin-left bg-primary" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}
