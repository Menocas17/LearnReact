import type { RunResult } from "./core";

/**
 * Ejecuta los tests en un Web Worker nuevo. Si tardan demasiado (un bucle infinito, por
 * ejemplo), el worker se termina y la página sigue respondiendo.
 */
export function runInWorker(files: Record<string, string>, timeoutMs = 8000): Promise<RunResult> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    const timer = setTimeout(() => {
      worker.terminate();
      resolve({ results: [], logs: [], error: `La ejecución se detuvo tras ${timeoutMs / 1000} s sin terminar. Casi seguro hay un bucle infinito (while(true), for sin condición de salida) o una promesa que nunca se resuelve. Corrígelo y vuelve a ejecutar.` });
    }, timeoutMs);
    worker.onmessage = (event: MessageEvent<RunResult>) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(event.data);
    };
    worker.onerror = (event) => {
      clearTimeout(timer);
      worker.terminate();
      resolve({ results: [], logs: [], error: event.message || "Error al ejecutar los tests" });
    };
    worker.postMessage({ files });
  });
}
