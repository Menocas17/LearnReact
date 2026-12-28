import type { RunResult } from "./core";

/**
 * Ejecuta los tests en un iframe `sandbox="allow-scripts"` SIN `allow-same-origin`: su origen es
 * opaco ("null"), así que el código del alumno no ve las cookies, el localStorage ni el DOM de la
 * app, y sus `fetch` salen sin credenciales. Dentro del iframe, un Web Worker (creado desde un blob)
 * ejecuta el código. Si tardan demasiado (un bucle infinito, por ejemplo), se elimina el iframe
 * —lo que termina el worker— y la página sigue respondiendo.
 *
 * Protocolo (todo por postMessage; la página comprueba `source`, `origin === "null"` y la forma):
 *   página → iframe: {type:"run", workerCode, files} y las respuestas {type:"reply", id, ok, value|error}
 *   iframe → página: {type:"request", id, request:{type:"libs",set}|{type:"typescript"}} y {type:"result", result}
 */

// Código del iframe. Solo reenvía mensajes entre la página y el worker; no ejecuta código del alumno.
const FRAME_HTML = `<!doctype html><meta charset="utf-8"><script>
const host = window.parent;
let hostOrigin = null;
let worker = null;
window.addEventListener("message", (event) => {
  if (event.source !== host) return;
  const data = event.data;
  if (!data || typeof data !== "object") return;
  if (data.type === "run" && !worker) {
    hostOrigin = event.origin;
    const url = URL.createObjectURL(new Blob([data.workerCode], { type: "text/javascript" }));
    worker = new Worker(url);
    worker.onmessage = (e) => host.postMessage(e.data, hostOrigin);
    worker.onerror = (e) => host.postMessage({ type: "result", result: { results: [], logs: [], error: e.message || "Error al ejecutar los tests" } }, hostOrigin);
    worker.postMessage({ type: "run", files: data.files });
  } else if (data.type === "reply" && worker) {
    worker.postMessage(data);
  }
});
host.postMessage({ type: "ready" }, "*");
</script>`;

const text = new Map<string, Promise<string>>();
function fetchText(url: string): Promise<string> {
  let p = text.get(url);
  if (!p) {
    p = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`No se pudo cargar ${url} (HTTP ${res.status})`);
      return res.text();
    });
    p.catch(() => text.delete(url));
    text.set(url, p);
  }
  return p;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/** Valida la forma del resultado que llega del iframe (es una frontera de confianza). */
export function parseRunResult(value: unknown): RunResult | null {
  if (!isObject(value) || !Array.isArray(value.results) || !isStringArray(value.logs)) return null;
  if (value.error !== undefined && typeof value.error !== "string") return null;
  const results: RunResult["results"] = [];
  for (const r of value.results) {
    if (!isObject(r) || typeof r.name !== "string" || typeof r.passed !== "boolean") return null;
    if (r.error !== undefined && typeof r.error !== "string") return null;
    results.push({ name: r.name, passed: r.passed, ...(r.error !== undefined ? { error: r.error } : {}) });
  }
  return { results, logs: value.logs, ...(value.error !== undefined ? { error: value.error } : {}) };
}

const failure = (error: string): RunResult => ({ results: [], logs: [], error });

export async function runInWorker(files: Record<string, string>, timeoutMs = 15000): Promise<RunResult> {
  let workerCode: string;
  try {
    workerCode = await fetchText("/runner/worker.js");
  } catch (e) {
    return failure(e instanceof Error ? e.message : "No se pudo cargar el runner de tests");
  }

  return new Promise((resolve) => {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts"); // sin allow-same-origin: origen opaco
    iframe.setAttribute("aria-hidden", "true");
    iframe.tabIndex = -1;
    iframe.style.cssText = "position:fixed;width:0;height:0;border:0;visibility:hidden;pointer-events:none";
    iframe.srcdoc = FRAME_HTML;

    let done = false;
    const finish = (result: RunResult) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      iframe.remove(); // termina también el worker
      resolve(result);
    };
    const timer = setTimeout(
      () => finish(failure(`Los tests tardaron más de ${timeoutMs / 1000} s. ¿Hay un bucle infinito?`)),
      timeoutMs,
    );

    const reply = (message: Record<string, unknown>) => iframe.contentWindow?.postMessage({ type: "reply", ...message }, "*");

    async function answer(id: number, request: unknown) {
      try {
        if (!isObject(request)) throw new Error("Petición no válida");
        if (request.type === "typescript") {
          reply({ id, ok: true, value: await fetchText("/runner/typescript.js") });
        } else if (request.type === "libs" && typeof request.set === "string" && /^[a-z0-9.-]+$/i.test(request.set)) {
          const res = await fetch(`/ts-libs/${request.set}`);
          if (!res.ok) throw new Error(`No se pudieron cargar las librerías de tipos (HTTP ${res.status})`);
          reply({ id, ok: true, value: await res.json() });
        } else {
          throw new Error("Petición no válida");
        }
      } catch (e) {
        reply({ id, ok: false, error: e instanceof Error ? e.message : String(e) });
      }
    }

    function onMessage(event: MessageEvent) {
      // Solo se acepta lo que viene de NUESTRO iframe y con origen opaco.
      if (event.source !== iframe.contentWindow || event.origin !== "null") return;
      const data: unknown = event.data;
      if (!isObject(data)) return;
      if (data.type === "ready") {
        // Se entrega al iframe el código del worker y los archivos del alumno.
        iframe.contentWindow?.postMessage({ type: "run", workerCode, files }, "*");
      } else if (data.type === "request" && typeof data.id === "number") {
        void answer(data.id, data.request);
      } else if (data.type === "result") {
        const result = parseRunResult(data.result);
        finish(result ?? failure("Respuesta del runner no válida"));
      }
    }
    window.addEventListener("message", onMessage);
    document.body.appendChild(iframe);
  });
}
