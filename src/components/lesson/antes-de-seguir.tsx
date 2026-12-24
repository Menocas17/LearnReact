import type { ReactNode } from "react";

/** Pausa para predecir: el alumno piensa la respuesta antes de abrir `<Respuesta>`. */
export function AntesDeSeguir({ children }: { children: ReactNode }) {
  return (
    <aside className="space-y-3 rounded-md border border-primary/30 bg-primary/5 p-4">
      <p className="font-semibold">
        <span aria-hidden>🤔 </span>Antes de seguir
      </p>
      {children}
    </aside>
  );
}

export function Respuesta({ children }: { children: ReactNode }) {
  return (
    <details className="group rounded-md border border-border bg-background">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md px-3 py-2 font-medium text-primary select-none marker:hidden [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="shrink-0 transition-transform group-open:rotate-90">
          ▸
        </span>
        <span className="group-open:hidden">Ver respuesta</span>
        <span className="hidden group-open:inline">Ocultar respuesta</span>
      </summary>
      <div className="space-y-3 border-t border-border px-3 py-3">{children}</div>
    </details>
  );
}
