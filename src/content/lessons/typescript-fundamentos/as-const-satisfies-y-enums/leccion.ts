import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const asConstSatisfiesYEnums: LessonDef = {
  id: "typescript-fundamentos/as-const-satisfies-y-enums",
  moduleId: "m07",
  slug: "as-const-satisfies-y-enums",
  title: "as const, satisfies y enums",
  summary:
    "Un `as` que compila aunque falte un campo y un desplegable con seis opciones: el compilador como aduanero (`as` es una declaración jurada que se borra, `satisfies` comprueba sin ensanchar, `as const` precinta los tipos), lo que emite un enum y por qué conviene sustituirlo por un objeto `as const` con tipo derivado.",
  concepts: ["ts.as-const-satisfies", "ts.enums-alternativas"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "6M9aZzm-kEc",
      title: "as const: the most underrated TypeScript feature",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Qué hace as const sobre un objeto o array; fíjate en cómo se obtienen tipos literales y de unión a partir de valores, una alternativa a los enums.",
    },
  ],
  sources: [
    {
      title: "TypeScript Handbook: Everyday Types (Type Assertions, Literal Inference)",
      url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html",
    },
    {
      title: "TypeScript 3.4: const assertions",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-4.html",
    },
    {
      title: "TypeScript 4.9: el operador satisfies",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html",
    },
    { title: "TypeScript Handbook: Enums", url: "https://www.typescriptlang.org/docs/handbook/enums.html" },
    {
      title: "TSConfig Reference: erasableSyntaxOnly",
      url: "https://www.typescriptlang.org/tsconfig/erasableSyntaxOnly.html",
    },
    {
      title: "TypeScript 5.8: --erasableSyntaxOnly",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html",
    },
    { title: "TSConfig Reference: isolatedModules", url: "https://www.typescriptlang.org/tsconfig/isolatedModules.html" },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22" } },
};
