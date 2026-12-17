"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyReport({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Sin permiso de portapapeles (p. ej. http en el teléfono): selecciona el texto a mano.
      setCopied(false);
      setFailed(true);
    }
  }

  return (
    <div className="space-y-3">
      <Button onClick={copy} className="w-full sm:w-auto">{copied ? "Copiado ✓" : "Copiar resumen"}</Button>
      {failed && (
        <p className="text-sm text-muted" role="status">
          No se pudo copiar automáticamente: toca el texto de abajo, selecciónalo todo y cópialo.
        </p>
      )}
      <textarea
        readOnly
        value={text}
        aria-label="Resumen de progreso"
        onFocus={(e) => e.currentTarget.select()}
        className="h-80 w-full rounded-md border border-border bg-code-bg p-3 font-mono text-xs leading-relaxed sm:h-96 sm:p-4"
      />
    </div>
  );
}
