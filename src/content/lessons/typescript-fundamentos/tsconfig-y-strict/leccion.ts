import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const tsconfigYStrict: LessonDef = {
  id: "typescript-fundamentos/tsconfig-y-strict",
  moduleId: "m07",
  slug: "tsconfig-y-strict",
  title: "tsconfig y strict",
  summary:
    "Un `null` y un índice fuera de rango que el compilador dejó pasar: el `tsconfig.json` como una regleta con interruptor maestro (los nueve enchufes de `strict` en TypeScript 5.9.3 y las opciones que quedan fuera), módulos, `paths`, `lib`, `include`/`exclude`, el `tsconfig` de este proyecto línea a línea y cómo adoptar `strict` sin parar al equipo.",
  concepts: ["ts.tsconfig"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "eJXVEju3XLM",
      title: "The TSConfig Cheat Sheet",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Resumen de las opciones de tsconfig más importantes; fíjate en qué activa strict y qué opciones conviene fijar en un proyecto nuevo.",
    },
  ],
  sources: [
    { title: "TSConfig Reference: strict", url: "https://www.typescriptlang.org/tsconfig/strict.html" },
    {
      title: "TSConfig Reference: noUncheckedIndexedAccess",
      url: "https://www.typescriptlang.org/tsconfig/noUncheckedIndexedAccess.html",
    },
    {
      title: "TSConfig Reference: exactOptionalPropertyTypes",
      url: "https://www.typescriptlang.org/tsconfig/exactOptionalPropertyTypes.html",
    },
    {
      title: "TSConfig Reference: verbatimModuleSyntax",
      url: "https://www.typescriptlang.org/tsconfig/verbatimModuleSyntax.html",
    },
    { title: "TSConfig Reference: isolatedModules", url: "https://www.typescriptlang.org/tsconfig/isolatedModules.html" },
    { title: "TSConfig Reference: moduleResolution", url: "https://www.typescriptlang.org/tsconfig/moduleResolution.html" },
    { title: "TSConfig Reference: paths", url: "https://www.typescriptlang.org/tsconfig/paths.html" },
    { title: "TSConfig Reference: lib", url: "https://www.typescriptlang.org/tsconfig/lib.html" },
    { title: "TSConfig Reference: skipLibCheck", url: "https://www.typescriptlang.org/tsconfig/skipLibCheck.html" },
    { title: "TSConfig Reference: target", url: "https://www.typescriptlang.org/tsconfig/target.html" },
    {
      title: "TypeScript 5.6: --strictBuiltinIteratorReturn",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-6.html",
    },
    {
      title: "TypeScript 3.9: // @ts-expect-error",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-9.html",
    },
    {
      title: "Next.js: TypeScript",
      url: "https://nextjs.org/docs/app/api-reference/config/typescript",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22", next: "16" } },
};
