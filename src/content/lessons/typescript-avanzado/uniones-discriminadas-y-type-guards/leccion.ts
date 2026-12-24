import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const unionesDiscriminadasYTypeGuards: LessonDef = {
  id: "typescript-avanzado/uniones-discriminadas-y-type-guards",
  moduleId: "m08",
  slug: "uniones-discriminadas-y-type-guards",
  title: "Uniones discriminadas y type guards",
  summary:
    "Una pantalla que muestra \"Cargando…\" y el error a la vez: modelar estados sin combinaciones imposibles. Discriminantes literales, switch exhaustivo con never y assertNever, type predicates, assertion functions, guards que mienten y unknown en las fronteras.",
  concepts: ["ts.uniones-discriminadas", "ts.type-guards"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "xsfdypZCLQ8",
      title: "This Is One Of My Favorite TypeScript Features",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Uniones discriminadas con un campo común; fíjate en cómo el narrowing por ese campo da acceso seguro a cada variante.",
    },
    {
      youtubeId: "Wksz1DnJ2VM",
      title: "Type Predicates Solve This Common TypeScript Error",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Type predicates (is) para crear guards propios; fíjate en cuándo un filter o una función necesita decirle a TypeScript el tipo resultante.",
    },
  ],
  sources: [
    {
      title: "TypeScript Handbook: Narrowing (discriminated unions, exhaustiveness, type predicates, in)",
      url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html",
    },
    {
      title: "TypeScript 3.7 release notes: Assertion Functions",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-7.html",
    },
    {
      title: "TypeScript 5.5 release notes: Inferred Type Predicates",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-5.html",
    },
    {
      title: "TypeScript Handbook: Everyday Types (unions, literal types)",
      url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html",
    },
    {
      title: "TypeScript Handbook: More on Functions (unknown y never)",
      url: "https://www.typescriptlang.org/docs/handbook/2/functions.html",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22" } },
};
