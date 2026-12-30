"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { revealSolution } from "@/app/modulos/actions";

// Sandpack inyecta estilos y un iframe en el cliente: no se renderiza en el servidor.
const ExerciseSandbox = dynamic(() => import("./exercise-sandbox"), {
  ssr: false,
  loading: () => <SandboxPlaceholder />,
});

function SandboxPlaceholder() {
  return <div className="h-72 animate-pulse rounded-md bg-subtle sm:h-80" />;
}

/**
 * Monta el editor solo cuando el ejercicio está cerca del viewport: Sandpack y CodeMirror pesan
 * varios MB de JS y no hacen falta hasta que el lector llega al ejercicio.
 */
function LazySandbox(props: React.ComponentProps<typeof ExerciseSandbox>) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref}>{near ? <ExerciseSandbox {...props} /> : <SandboxPlaceholder />}</div>;
}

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

      <LazySandbox id={id} starter={starter} tests={tests} />

      {hintCount > 0 && (
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          {hints.slice(0, hintCount).map((hint) => (
            <li key={hint}>{hint}</li>
          ))}
        </ol>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        {hintCount < hints.length && (
          <Button variant="secondary" onClick={() => setHintCount((n) => n + 1)}>
            {hintCount === 0 ? "Ver una pista" : "Otra pista"}
          </Button>
        )}
        {!solution && (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              if (!window.confirm("¿Seguro? Intenta resolverlo antes; ver la solución no cuenta como aprobado.")) return;
              startTransition(async () => setSolution(await revealSolution(id)));
            }}
          >
            Ver solución
          </Button>
        )}
      </div>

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
