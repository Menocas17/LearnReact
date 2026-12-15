"use client";

import {
  SandpackCodeEditor,
  SandpackLayout,
  SandpackPreview,
  SandpackProvider,
  useSandpack,
  type SandpackFiles,
} from "@codesandbox/sandpack-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { recordExercisePassed } from "@/app/modulos/actions";
import { cn } from "@/lib/cn";
import { RUNNER_SOURCE } from "@/lib/sandbox/runner-source";

/** En móvil el editor y los tests se apilan: cada panel ocupa como mucho 3/5 de la pantalla. */
const PANEL_HEIGHT = "min(420px, 60vh)";
/** Si el runner no termina en este tiempo, se asume un bucle infinito y se reinicia el proceso. */
const HANG_MS = 8000;
const RESULT_PREFIX = "@@RESULT ";

type TestResult = {
  file: string;
  name: string[];
  status: "pass" | "fail" | "error";
  error?: string;
};

type RunState = {
  /** El proceso de Node ya arrancó y está ejecutando (o ha ejecutado) los tests. */
  started: boolean;
  running: boolean;
  results: TestResult[];
  fatal?: string;
};

type NodeClient = {
  emulator?: { fs: { writeFile(path: string, data: string, opts?: object): Promise<void> } };
  restartShellProcess?: () => Promise<void>;
};

/** Mensajes de la salida estándar de Nodebox: llegan como `{ type: "stdout", payload: { data } }`. */
function stdoutText(msg: unknown): string | null {
  const m = msg as { type?: string; payload?: { data?: unknown } };
  if (m.type !== "stdout") return null;
  return typeof m.payload?.data === "string" ? m.payload.data : null;
}

function TestRunner({ id, entries }: { id: string; entries: readonly string[] }) {
  const { sandpack, listen } = useSandpack();
  const [state, setState] = useState<RunState>({ started: false, running: false, results: [] });
  const recorded = useRef(false);
  const buffer = useRef("");
  const written = useRef<Record<string, string> | null>(null);
  const hangTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hung = useRef(false);
  const clientsRef = useRef(sandpack.clients);
  useEffect(() => {
    clientsRef.current = sandpack.clients;
  });

  // Salida del runner: una línea JSON por evento.
  useEffect(() => {
    const clearHang = () => {
      if (hangTimer.current) clearTimeout(hangTimer.current);
      hangTimer.current = null;
    };
    const handle = (event: Record<string, unknown>) => {
      if (hung.current) return; // salida atrasada de un proceso que ya se dio por bloqueado
      if (event.start) {
        setState({ started: true, running: true, results: [] });
      } else if (event.done) {
        clearHang();
        setState((s) => ({ ...s, running: false }));
      } else if (typeof event.fatal === "string") {
        clearHang();
        setState((s) => ({ ...s, running: false, fatal: event.fatal as string }));
      } else if (typeof event.name === "object") {
        const result = event as unknown as TestResult;
        setState((s) => {
          const key = `${result.file}\0${result.name.join("\0")}`;
          const rest = s.results.filter((r) => `${r.file}\0${r.name.join("\0")}` !== key);
          return { ...s, started: true, results: [...rest, result] };
        });
      }
    };
    const unsubscribe = listen((msg) => {
      const text = stdoutText(msg);
      if (text === null) return;
      buffer.current += text;
      const lines = buffer.current.split("\n");
      buffer.current = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith(RESULT_PREFIX)) continue;
        try {
          handle(JSON.parse(line.slice(RESULT_PREFIX.length)));
        } catch {
          // línea corrupta: se ignora
        }
      }
    });
    return () => {
      unsubscribe();
      clearHang();
    };
  }, [listen]);

  // Sandpack no vuelca los cambios del editor al sistema de archivos de Nodebox mientras el
  // cliente no esté en estado "done" (con el shell vivo nunca lo está): se escriben a mano.
  // El runner sondea el sistema de archivos y vuelve a ejecutar los tests al detectar cambios.
  const ready = Object.keys(sandpack.clients).length > 0 && sandpack.status === "running";
  useEffect(() => {
    if (!ready) return;
    const current: Record<string, string> = {};
    for (const path of entries) current[path] = sandpack.files[path]?.code ?? "";
    const previous = written.current;
    written.current = current;
    if (!previous) return; // primera vez: ya están en el proyecto inicial
    const changed = Object.entries(current).filter(([path, code]) => previous[path] !== code);
    if (changed.length === 0) return;
    const clients = Object.values(sandpack.clients) as unknown as NodeClient[];
    void (async () => {
      for (const client of clients) {
        for (const [path, code] of changed) {
          await client.emulator?.fs.writeFile(path, code, { recursive: true });
        }
        // Un proceso bloqueado no sondea el sistema de archivos: hay que reiniciarlo.
        if (hung.current) {
          hung.current = false;
          await client.restartShellProcess?.();
        }
      }
    })();
    // Un bucle infinito bloquea el proceso (y su salida): se detecta por falta de "done".
    if (hangTimer.current) clearTimeout(hangTimer.current);
    hangTimer.current = setTimeout(() => {
      hung.current = true;
      for (const client of clients) void client.restartShellProcess?.();
      setState({
        started: true,
        running: false,
        results: [],
        fatal: "El código tardó demasiado en ejecutarse (¿un bucle infinito?). Corrígelo y se volverá a probar.",
      });
    }, HANG_MS);
  }, [ready, entries, sandpack.files, sandpack.clients]);

  const passed = state.results.filter((r) => r.status === "pass").length;
  const total = state.results.length;
  const allPassed = !state.running && !state.fatal && total > 0 && passed === total;

  useEffect(() => {
    if (allPassed && !recorded.current) {
      recorded.current = true;
      void recordExercisePassed(id);
    }
  }, [allPassed, id]);

  const groups = useMemo(() => {
    const byFile = new Map<string, TestResult[]>();
    for (const r of state.results) byFile.set(r.file, [...(byFile.get(r.file) ?? []), r]);
    return [...byFile];
  }, [state.results]);

  return (
    <div className="sp-stack flex flex-col" style={{ height: PANEL_HEIGHT }}>
      <div className="flex items-center justify-between border-b border-border px-3 py-2 text-xs font-medium">
        <span>Tests</span>
        <span role="status" aria-live="polite" className={cn(allPassed ? "text-dominado" : "text-muted")}>
          {!state.started
            ? "Iniciando Node…"
            : state.running
              ? "Ejecutando…"
              : total > 0
                ? `${passed}/${total} tests aprobados`
                : ""}
        </span>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3 text-sm">
        {!state.started && (
          <p className="text-muted">
            Preparando el entorno de Node en tu navegador. La primera vez tarda unos segundos.
          </p>
        )}
        {state.fatal && (
          <p className="rounded-md border border-hueco/40 bg-hueco/10 p-2 text-hueco">{state.fatal}</p>
        )}
        {groups.map(([file, results]) => (
          <section key={file}>
            <h4 className="mb-1 font-mono text-xs text-muted">{file}</h4>
            <ul className="space-y-1">
              {results.map((r) => (
                <li key={r.name.join("\0")}>
                  <div className="flex gap-2">
                    <span aria-hidden className={r.status === "pass" ? "text-dominado" : "text-hueco"}>
                      {r.status === "pass" ? "✓" : "✗"}
                    </span>
                    <span className="sr-only">{r.status === "pass" ? "Aprobado:" : "Fallido:"}</span>
                    <span className="min-w-0 break-words">{r.name.join(" › ")}</span>
                  </div>
                  {r.error && (
                    <pre className="mt-1 ml-6 whitespace-pre-wrap break-words rounded bg-hueco/10 p-2 font-mono text-xs text-hueco">
                      {r.error}
                    </pre>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

type Props = {
  id: string;
  starter: Readonly<Record<string, string>>;
  tests: Readonly<Record<string, string>>;
};

export default function ExerciseSandbox({ id, starter, tests }: Props) {
  // files, customSetup y options deben conservar su referencia entre renders: si
  // cambian, Sandpack reinicia el editor al código inicial. Las props pueden llegar
  // como objetos nuevos con el mismo contenido, así que se memoizan por contenido.
  const starterKey = JSON.stringify(starter);
  const testsKey = JSON.stringify(tests);
  const { files, options, entries } = useMemo(() => {
    const starterFiles: Record<string, string> = JSON.parse(starterKey);
    const testFiles: Record<string, string> = JSON.parse(testsKey);
    const entry = Object.keys(starterFiles)[0];
    return {
      // Los tests no se ejecutan con Jest sino con un runner propio en Node (Nodebox):
      // el bundler clásico de Sandpack usa un Babel antiguo que no entiende `??`, `?.` ni BigInt.
      files: {
        ...starterFiles,
        ...Object.fromEntries(
          Object.entries(testFiles).map(([path, code]) => [path, { code, readOnly: true }]),
        ),
        "/.runner.cjs": { code: RUNNER_SOURCE, hidden: true },
        "/package.json": {
          code: JSON.stringify({ main: "/.runner.cjs", scripts: { start: "node .runner.cjs" } }),
          hidden: true,
        },
      } satisfies SandpackFiles,
      options: {
        visibleFiles: [...Object.keys(starterFiles), ...Object.keys(testFiles)],
        activeFile: entry,
      },
      entries: [...Object.keys(starterFiles), ...Object.keys(testFiles)],
    };
  }, [starterKey, testsKey]);

  return (
    <SandpackProvider files={files} template="node" options={options} theme="auto">
      <SandpackLayout>
        <SandpackCodeEditor showLineNumbers showTabs wrapContent style={{ height: PANEL_HEIGHT }} />
        <div className="min-w-[200px] flex-1 basis-[300px] bg-background">
          <TestRunner id={id} entries={entries} />
        </div>
        {/* Sandpack solo crea el cliente de Nodebox si hay un iframe de vista previa; se oculta. */}
        <div hidden aria-hidden>
          <SandpackPreview showNavigator={false} showOpenInCodeSandbox={false} showRefreshButton={false} />
        </div>
      </SandpackLayout>
    </SandpackProvider>
  );
}
