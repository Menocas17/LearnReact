/// <reference lib="webworker" />
import { format, runTestFiles } from "./core";
import { createLanguageEnv, type LibSet } from "./lang";

/**
 * Worker del runner. Se empaqueta aparte (scripts/build-runner.mjs → public/runner/worker.js) y
 * corre dentro de un iframe con origen opaco (ver client.ts): no puede hacer `fetch` al
 * origen de la app con credenciales, así que lo que necesita (librerías de tipos y el
 * compilador de TypeScript) se lo pide a la página por mensajes.
 */

type Reply = { type: "reply"; id: number; ok: boolean; value?: unknown; error?: string };

let nextId = 0;
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

function ask(request: { type: "libs"; set: LibSet } | { type: "typescript" }): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    self.postMessage({ type: "request", id, request });
  });
}

const env = createLanguageEnv(
  (set) => ask({ type: "libs", set }) as Promise<Record<string, string>>,
  async () => {
    const code = (await ask({ type: "typescript" })) as string;
    importScripts(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
    return (globalThis as unknown as { __ts: typeof import("typescript") }).__ts;
  },
);

const logs: string[] = [];
for (const level of ["log", "info", "warn", "error"] as const) {
  console[level] = (...args: unknown[]) => {
    if (logs.length < 200) logs.push(args.map((a) => (typeof a === "string" ? a : format(a))).join(" "));
  };
}

// Un rechazo sin manejar en el código del alumno no debe tumbar el runner.
self.addEventListener("unhandledrejection", (event) => {
  event.preventDefault();
  logs.push(`Rechazo sin manejar: ${format(event.reason)}`);
});

let started = false;
self.onmessage = async (event: MessageEvent<{ type: "run"; files: Record<string, string> } | Reply>) => {
  const data = event.data;
  if (data.type === "reply") {
    const waiter = pending.get(data.id);
    pending.delete(data.id);
    if (data.ok) waiter?.resolve(data.value);
    else waiter?.reject(new Error(data.error ?? "Error"));
    return;
  }
  if (data.type !== "run" || started) return;
  started = true;
  const result = await runTestFiles(data.files, {
    env,
    makeUrl: (code) => URL.createObjectURL(new Blob([code], { type: "text/javascript" })),
    importModule: (url) => import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url),
  });
  self.postMessage({ type: "result", result: { ...result, logs } });
};
