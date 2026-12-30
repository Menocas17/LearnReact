"use client";

import { useEffect, useRef, useState } from "react";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Sin permiso o sin contexto seguro: alternativa con un textarea temporal.
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Botón "Copiar" de los bloques de código; el resultado se anuncia en una región aria-live. */
export function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "ok" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function onClick() {
    setState((await copyText(text)) ? "ok" : "error");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className="inline-flex min-h-9 items-center rounded px-2.5 text-xs font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground active:bg-subtle [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:px-3"
      >
        <span aria-hidden>{state === "ok" ? "✓ Copiado" : state === "error" ? "No se pudo" : "Copiar"}</span>
        <span className="sr-only">Copiar código</span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {state === "ok" ? "Código copiado" : state === "error" ? "No se pudo copiar el código" : ""}
      </span>
    </>
  );
}
