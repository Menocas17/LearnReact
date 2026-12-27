import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const genericosYUtilityTypes: LessonDef = {
  id: "typescript-avanzado/genericos-y-utility-types",
  moduleId: "m08",
  slug: "genericos-y-utility-types",
  title: "Genéricos y utility types",
  summary:
    "Un `any` que muestra `NaN €` en producción y un formulario copiado a mano: parámetros de tipo como moldes con huecos, restricciones con `extends`, la regla de las dos apariciones y los utility types de `lib.es5.d.ts` (Partial, Pick, Omit, Record, ReturnType, Awaited…) con la trampa de `Omit` sobre uniones.",
  concepts: ["ts.genericos", "ts.utility-types"],
  minutes: 55,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "dLPgQRbVquo",
      title: "Generics: The most intimidating TypeScript feature",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Introducción a los genéricos como parámetros de tipo; fíjate en cómo se infieren a partir de los argumentos.",
    },
    {
      youtubeId: "EU0TB_8KHpY",
      title: "TypeScript's Utility Types... Blazing fast",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Repaso rápido de Partial, Pick, Omit y otros utility types; fíjate en qué transforma cada uno.",
    },
  ],
  sources: [
    { title: "TypeScript 2.3: Generic parameter defaults", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-3.html" },
    { title: "TypeScript Handbook: Generics", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html" },
    {
      title: "TypeScript Handbook: More on Functions (Generic Functions, guidelines)",
      url: "https://www.typescriptlang.org/docs/handbook/2/functions.html#generic-functions",
    },
    { title: "TypeScript Handbook: Utility Types", url: "https://www.typescriptlang.org/docs/handbook/utility-types.html" },
    {
      title: "TypeScript Handbook: Creating Types from Types",
      url: "https://www.typescriptlang.org/docs/handbook/2/types-from-types.html",
    },
    { title: "TypeScript Handbook: Object Types (readonly Properties)", url: "https://www.typescriptlang.org/docs/handbook/2/objects.html" },
    {
      title: "TypeScript 4.8 release notes (NonNullable como T & {})",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-8.html",
    },
    {
      title: "MDN: Object.freeze()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22" } },
};
