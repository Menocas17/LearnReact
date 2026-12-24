"use client";

import {
  SandpackCodeEditor,
  SandpackLayout,
  SandpackProvider,
  useSandpack,
  type SandpackFiles,
} from "@codesandbox/sandpack-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { recordExercisePassed } from "@/app/modulos/actions";
import { Button } from "@/components/ui/button";
import { runInWorker } from "@/lib/test-runner/client";
import type { RunResult } from "@/lib/test-runner/core";

type Props = {
  id: string;
  starter: Readonly<Record<string, string>>;
  tests: Readonly<Record<string, string>>;
};

/**
 * Editor de Sandpack (solo como editor) y un runner propio: los tests se ejecutan de forma
 * nativa en un Web Worker, así que admiten la sintaxis moderna y no dependen de CodeSandbox.
 */
export default function ExerciseSandbox({ id, starter, tests }: Props) {
  // files y options deben conservar su referencia entre renders: si cambian, Sandpack
  // reinicia el editor al código inicial. Se memoizan por contenido.
  const starterKey = JSON.stringify(starter);
  const testsKey = JSON.stringify(tests);
  const { files, options, paths } = useMemo(() => {
    const starterFiles: Record<string, string> = JSON.parse(starterKey);
    const testFiles: Record<string, string> = JSON.parse(testsKey);
    const visible = [...Object.keys(starterFiles), ...Object.keys(testFiles)];
    return {
      files: {
        ...starterFiles,
        ...Object.fromEntries(Object.entries(testFiles).map(([path, code]) => [path, { code, readOnly: true }])),
      } satisfies SandpackFiles,
      options: { visibleFiles: visible, activeFile: visible[0] },
      paths: visible,
    };
  }, [starterKey, testsKey]);

  // Altura según el código inicial (sin un hueco enorme en ejercicios cortos).
  const lines = Math.max(...Object.values(starter).map((code) => code.split("\n").length));
  const editorHeight = Math.min(460, Math.max(220, lines * 21 + 70));

  return (
    <SandpackProvider files={files} options={options} theme="auto">
      <Workspace id={id} paths={paths} editorHeight={editorHeight} />
    </SandpackProvider>
  );
}

function Workspace({ id, paths, editorHeight }: { id: string; paths: string[]; editorHeight: number }) {
  const runRef = useRef<() => void>(() => {});
  return (
    <div
      onKeyDown={(event) => {
        // Ctrl/Cmd + Enter ejecuta los tests desde el editor.
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          runRef.current();
        }
      }}
    >
      <SandpackLayout>
        <SandpackCodeEditor showLineNumbers showTabs wrapContent style={{ height: editorHeight }} />
      </SandpackLayout>
      <TestPanel id={id} paths={paths} runRef={runRef} />
    </div>
  );
}

function TestPanel({
  id,
  paths,
  runRef,
}: {
  id: string;
  paths: string[];
  runRef: { current: () => void };
}) {
  const { sandpack } = useSandpack();
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const recorded = useRef(false);

  async function run() {
    if (running) return;
    setRunning(true);
    const current = Object.fromEntries(paths.map((p) => [p, sandpack.files[p]?.code ?? ""]));
    let next: RunResult;
    try {
      next = await runInWorker(current);
    } catch {
      next = { results: [], logs: [], error: "No se pudo iniciar el ejecutor de tests. Recarga la página." };
    }
    setResult(next);
    setRunning(false);
    const passed = next.results.filter((r) => r.passed).length;
    if (!next.error && next.results.length > 0 && passed === next.results.length && !recorded.current) {
      recorded.current = true;
      void recordExercisePassed(id);
    }
  }

  useEffect(() => {
    runRef.current = () => void run();
  });

  const passed = result?.results.filter((r) => r.passed).length ?? 0;
  const total = result?.results.length ?? 0;
  const allPassed = !!result && !result.error && total > 0 && passed === total;

  return (
    <div className="mt-2 space-y-3 rounded-md border border-border p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button onClick={run} disabled={running} aria-keyshortcuts="Control+Enter Meta+Enter">
          {running ? "Ejecutando…" : "▶ Ejecutar tests"}
        </Button>
        <p role="status" className={allPassed ? "text-sm font-medium text-dominado" : "text-sm text-muted"}>
          {running
            ? "Preparando y ejecutando (la primera vez tarda un poco)…"
            : result
              ? result.error
                ? "Error al ejecutar"
                : `${passed}/${total} tests aprobados${allPassed ? " ✓ ¡Resuelto!" : ""}`
              : ""}
        </p>
        <kbd className="ml-auto hidden rounded border border-border px-1.5 py-0.5 font-mono text-xs text-muted sm:inline">
          Ctrl/⌘ + Enter
        </kbd>
      </div>
      {result?.error && (
        <pre role="alert" className="overflow-x-auto rounded bg-hueco/10 p-2 font-mono text-xs whitespace-pre-wrap">
          {result.error}
        </pre>
      )}
      {result && result.results.length > 0 && (
        <ul className="space-y-1 font-mono text-xs">
          {result.results.map((r) => (
            <li key={r.name} className="[overflow-wrap:anywhere]">
              <span className={r.passed ? "text-dominado" : "text-hueco"} aria-hidden>
                {r.passed ? "✓" : "✗"}
              </span>
              <span className="sr-only">{r.passed ? "Aprobado:" : "Fallido:"}</span> {r.name}
              {r.error && <span className="block pl-4 whitespace-pre-wrap text-foreground/70">{r.error}</span>}
            </li>
          ))}
        </ul>
      )}
      {result && result.logs.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer text-muted">console ({result.logs.length})</summary>
          <pre className="mt-1 overflow-x-auto font-mono whitespace-pre-wrap">{result.logs.join("\n")}</pre>
        </details>
      )}
    </div>
  );
}
