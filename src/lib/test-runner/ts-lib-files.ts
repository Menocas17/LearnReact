import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

/**
 * Archivos `lib.*.d.ts` del compilador de TypeScript (solo servidor / Node). El navegador los
 * pide a /ts-libs/<conjunto>; el validador los lee directamente de disco.
 */
const libDir = () => path.join(path.dirname(createRequire(import.meta.url).resolve("typescript/package.json")), "lib");

/** Cierre transitivo de `/// <reference lib="…" />` a partir de las librerías pedidas. */
function closure(entries: readonly string[]): Record<string, string> {
  const dir = libDir();
  const out: Record<string, string> = {};
  const visit = (name: string) => {
    if (name in out) return;
    const text = readFileSync(path.join(dir, name), "utf8");
    out[name] = text;
    for (const m of text.matchAll(/\/\/\/\s*<reference\s+lib="([^"]+)"\s*\/>/g)) visit(`lib.${m[1].toLowerCase()}.d.ts`);
  };
  entries.forEach(visit);
  return out;
}

export const libSets = {
  es2022: () => closure(["lib.es2022.d.ts"]),
  dom: () => closure(["lib.dom.d.ts", "lib.dom.iterable.d.ts"]),
} as const;
