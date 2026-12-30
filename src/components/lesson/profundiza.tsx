import type { ReactNode } from "react";

/** Contexto opcional (historia, especificación, casos raros) plegado por defecto. */
export function Profundiza({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <details className="group rounded-md border border-border bg-subtle">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md px-4 py-2.5 font-semibold select-none marker:hidden [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="shrink-0 text-muted transition-transform group-open:rotate-90">
          ▸
        </span>
        <span>
          <span aria-hidden>📚 </span>Para profundizar: {titulo}
        </span>
      </summary>
      <div className="space-y-3 border-t border-border px-4 py-3 text-sm">{children}</div>
    </details>
  );
}
