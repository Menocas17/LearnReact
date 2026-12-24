import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const condicionalesYTemplateLiteralTypes: LessonDef = {
  id: "typescript-avanzado/condicionales-y-template-literal-types",
  moduleId: "m08",
  slug: "condicionales-y-template-literal-types",
  title: "Tipos condicionales y template literal types",
  summary:
    "Un hook que devuelve Promise<User> y rutas con parámetros mal escritos: tipos que se calculan a partir de otros tipos. T extends U ? X : Y, infer, distribución sobre uniones, template literal types, Capitalize, parsear cadenas con infer y cuándo parar.",
  concepts: ["ts.conditional-types", "ts.template-literal-types"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "hLZXJTm7TEk",
      title: "Infer is easier than you think",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Tipos condicionales con infer; fíjate en cómo se extrae una parte de un tipo.",
    },
    {
      youtubeId: "zOseJFD447U",
      title: "Template literal types for error codes are awesome",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Ejemplo práctico de template literal types; fíjate en cómo se componen strings a nivel de tipos.",
    },
  ],
  sources: [
    {
      title: "TypeScript Handbook: Conditional Types",
      url: "https://www.typescriptlang.org/docs/handbook/2/conditional-types.html",
    },
    {
      title: "TypeScript Handbook: Template Literal Types",
      url: "https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html",
    },
    {
      title: "TypeScript Handbook: Mapped Types (Key Remapping via as)",
      url: "https://www.typescriptlang.org/docs/handbook/2/mapped-types.html",
    },
    {
      title: "TypeScript Handbook: Utility Types (Awaited, ReturnType, Exclude…)",
      url: "https://www.typescriptlang.org/docs/handbook/utility-types.html",
    },
    {
      title: "TypeScript 2.8 release notes: Conditional Types",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-8.html",
    },
    {
      title: "TypeScript 4.1 release notes: Template Literal Types y Recursive Conditional Types",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-1.html",
    },
    {
      title: "TypeScript 4.5 release notes: Tail-Recursion Elimination on Conditional Types",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-5.html",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22" } },
};
