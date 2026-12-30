import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Archivos `lib.*.d.ts` del compilador de TypeScript (solo servidor / Node). El navegador los
 * pide a /ts-libs/<conjunto>; el validador los lee directamente de disco.
 */
// process.cwd() es la raíz del proyecto (next, vitest y tsx se ejecutan desde ella).
const libDir = () => path.join(process.cwd(), "node_modules", "typescript", "lib");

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

import { ES_TARGETS } from "./typecheck";

const esSets = Object.fromEntries(ES_TARGETS.map((name) => [name, () => closure([`lib.${name}.d.ts`])])) as Record<(typeof ES_TARGETS)[number], () => Record<string, string>>;

export const libSets = {
  ...esSets,
  dom: () => closure(["lib.dom.d.ts", "lib.dom.iterable.d.ts"]),
} as const;
