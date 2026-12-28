// Empaqueta el runner de ejercicios en dos scripts autocontenidos (sin imports a otros chunks)
// que la página entrega por postMessage a un iframe con origen opaco. Ver docs/seguridad.md.
import { build } from "esbuild";

const common = {
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  minify: true,
  legalComments: "none",
  logLevel: "warning",
  // React en desarrollo: `learnreact/dom` necesita `React.act`, que el build de producción no exporta.
  define: { "process.env.NODE_ENV": '"development"' },
  // El navegador no tiene módulos de Node; typescript/linkedom los referencian de forma opcional.
  external: ["fs", "path", "os", "crypto", "inspector", "perf_hooks", "module", "util", "buffer", "stream", "url", "child_process", "net", "tty", "readline", "v8", "worker_threads", "process", "source-map-support"],
};

await Promise.all([
  build({ ...common, entryPoints: ["src/lib/test-runner/worker.ts"], outfile: "public/runner/worker.js" }),
  build({ ...common, entryPoints: ["src/lib/test-runner/typescript-entry.ts"], outfile: "public/runner/typescript.js" }),
]);
