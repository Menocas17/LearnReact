"use client";

import dynamic from "next/dynamic";
import { useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { revealSolution } from "@/app/modulos/actions";

// Sandpack inyecta estilos y un iframe en el cliente: no se renderiza en el servidor.
const ExerciseSandbox = dynamic(() => import("./exercise-sandbox"), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-md bg-subtle sm:h-80" />,
});

type Props = {
  id: string;
  title: string;
  instructions: string;
  starter: Readonly<Record<string, string>>;
  tests: Readonly<Record<string, string>>;
  hints: readonly string[];
  label?: string;
  /** Sustituye la cabecera por defecto (título e instrucciones). */
  header?: ReactNode;
};

export function ExerciseClient({ id, title, instructions, starter, tests, hints, label = "Ejercicio", header }: Props) {
  const [hintCount, setHintCount] = useState(0);
  const [solution, setSolution] = useState<Record<string, string> | null>(null);
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [solutionError, setSolutionError] = useState(false);

  return (
    <section className="not-prose space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
      {header ?? (
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="text-sm leading-relaxed">{instructions}</p>
          <p className="text-xs text-muted">
            Los tests son la especificación: léelos, escribe tu solución y ejecútalos.
          </p>
        </div>
      )}

      <ExerciseSandbox id={id} starter={starter} tests={tests} />

      <div aria-live="polite">
        {hintCount > 0 && (
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
            {hints.slice(0, hintCount).map((hint, i) => (
              <li key={hint}>
                <span className="sr-only">Pista {i + 1}: </span>
                {hint}
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {hintCount < hints.length && (
          <Button variant="secondary" onClick={() => setHintCount((n) => n + 1)}>
            {hintCount === 0 ? "Ver una pista" : `Otra pista (${hintCount}/${hints.length})`}
          </Button>
        )}
        {!solution && !confirming && (
          <Button variant="ghost" disabled={pending} onClick={() => setConfirming(true)}>
            Ver solución
          </Button>
        )}
      </div>

      {!solution && confirming && (
        <div role="group" aria-label="Confirmar ver la solución" className="space-y-3 rounded-md border border-border bg-subtle p-3 text-sm">
          <p>Intenta resolverlo antes: ver la solución no cuenta como aprobado. ¿Mostrarla igualmente?</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  setSolutionError(false);
                  try {
                    setSolution(await revealSolution(id));
                  } catch {
                    setSolutionError(true);
                  }
                })
              }
            >
              {pending ? "Cargando…" : "Sí, mostrar solución"}
            </Button>
            <Button variant="ghost" autoFocus disabled={pending} onClick={() => setConfirming(false)}>
              Seguir intentándolo
            </Button>
          </div>
          {solutionError && (
            <p role="alert" className="text-hueco">
              No se pudo cargar la solución. Inténtalo de nuevo.
            </p>
          )}
        </div>
      )}

      {solution &&
        Object.entries(solution).map(([file, code]) => (
          <div key={file} className="space-y-1">
            <p className="font-mono text-xs text-muted [overflow-wrap:anywhere]">{file} (solución de referencia)</p>
            <pre className="overflow-x-auto rounded-md border border-border bg-code-bg p-3 font-mono text-[13px] sm:p-4 sm:text-sm">
              {code}
            </pre>
          </div>
        ))}
    </section>
  );
}
