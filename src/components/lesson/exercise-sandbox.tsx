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

const storageKey = (id: string) => `learnreact:code:${id}`;

function loadSaved(id: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(storageKey(id));
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") {
      return Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === "string")) as Record<string, string>;
    }
  } catch {
    // localStorage no disponible o JSON corrupto: se ignora.
  }
  return {};
}

function persist(id: string, code: Record<string, string> | null) {
  try {
    if (code) localStorage.setItem(storageKey(id), JSON.stringify(code));
    else localStorage.removeItem(storageKey(id));
  } catch {
    // Cuota o modo privado: el código simplemente no se guarda.
  }
}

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
    // Código del alumno guardado en este navegador (el componente solo se renderiza en cliente).
    const saved = loadSaved(id);
    for (const path of Object.keys(starterFiles)) if (path in saved) starterFiles[path] = saved[path];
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
  }, [id, starterKey, testsKey]);

  // Altura según el código inicial (sin un hueco enorme en ejercicios cortos).
  const lines = Math.max(...Object.values(starter).map((code) => code.split("\n").length));
  const editorHeight = Math.min(460, Math.max(220, lines * 21 + 70));

  return (
    <SandpackProvider files={files} options={options} theme="auto">
      <Workspace id={id} paths={paths} starter={starter} editorHeight={editorHeight} />
    </SandpackProvider>
  );
}

function Workspace({
  id,
  paths,
  starter,
  editorHeight,
}: {
  id: string;
  paths: string[];
  starter: Readonly<Record<string, string>>;
  editorHeight: number;
}) {
  const runRef = useRef<() => void>(() => {});
  const { sandpack } = useSandpack();
  const wasChanged = useRef(false);

  const current = Object.keys(starter).map((p) => sandpack.files[p]?.code ?? "");
  const currentKey = JSON.stringify(current);
  const changed = Object.keys(starter).some((p, i) => current[i] !== starter[p]);
  useEffect(() => {
    if (changed) wasChanged.current = true;
    else if (!wasChanged.current) return; // aún sin editar (o restaurando): no borrar lo guardado
    const timer = setTimeout(() => {
      const code: Record<string, string> = {};
      Object.keys(starter).forEach((p, i) => (code[p] = (JSON.parse(currentKey) as string[])[i]));
      persist(id, changed ? code : null);
    }, 400);
    return () => clearTimeout(timer);
  }, [id, starter, currentKey, changed]);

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
      <p className="mt-1 text-xs text-muted">
        Teclado: <kbd className="font-mono">Esc</kbd> y luego <kbd className="font-mono">Tab</kbd> para salir del editor;{" "}
        <kbd className="font-mono">Intro</kbd> para volver a escribir. Tu código se guarda en este navegador.
      </p>
      <TestPanel id={id} paths={paths} starter={starter} runRef={runRef} changed={changed} />
    </div>
  );
}

function TestPanel({
  id,
  paths,
  runRef,
  changed,
  starter,
}: {
  id: string;
  starter: Readonly<Record<string, string>>;
  paths: string[];
  runRef: { current: () => void };
  changed: boolean;
}) {
  const { sandpack } = useSandpack();
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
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
        {changed && !confirmReset && (
          <Button variant="ghost" onClick={() => setConfirmReset(true)}>
            Reiniciar código
          </Button>
        )}
      </div>
      {confirmReset && (
        <div role="group" aria-label="Confirmar reinicio" className="flex flex-col gap-2 rounded-md bg-subtle p-3 text-sm sm:flex-row sm:items-center">
          <span>Se perderá lo que has escrito y volverá el código inicial.</span>
          <span className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                for (const [path, code] of Object.entries(starter)) sandpack.updateFile(path, code);
                persist(id, null);
                setResult(null);
                setConfirmReset(false);
              }}
            >
              Sí, reiniciar
            </Button>
            <Button variant="ghost" autoFocus onClick={() => setConfirmReset(false)}>
              Cancelar
            </Button>
          </span>
        </div>
      )}
      {result?.error && (
        <pre role="alert" className="max-h-60 overflow-auto rounded bg-hueco/10 p-2 font-mono text-xs whitespace-pre-wrap [overflow-wrap:anywhere]">
          {result.error}
        </pre>
      )}
      {result && result.results.length > 0 && (
        <ul className="max-h-96 space-y-1 overflow-auto font-mono text-xs">
          {result.results.map((r) => (
            <li key={r.name} className="[overflow-wrap:anywhere]">
              <span className={r.passed ? "text-dominado" : "text-hueco"} aria-hidden>
                {r.passed ? "✓" : "✗"}
              </span>
              <span className="sr-only">{r.passed ? "Aprobado:" : "Fallido:"}</span> {r.name}
              {r.error && (
                <span className="block max-h-40 overflow-auto pl-4 whitespace-pre-wrap text-foreground/70">{r.error}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {result && result.logs.length > 0 && (
        <details className="text-xs" open>
          <summary className="cursor-pointer text-muted">console ({result.logs.length})</summary>
          <pre className="mt-1 max-h-48 overflow-auto font-mono whitespace-pre-wrap [overflow-wrap:anywhere]">{result.logs.join("\n")}</pre>
        </details>
      )}
    </div>
  );
}
