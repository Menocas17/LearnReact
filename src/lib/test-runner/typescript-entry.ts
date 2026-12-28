// Punto de entrada del paquete `typescript` para el runner aislado (scripts/build-runner.mjs):
// lo deja en `globalThis.__ts` al evaluarse con `importScripts` dentro del worker.
import * as ts from "typescript";

(globalThis as unknown as { __ts: unknown }).__ts = ts;
