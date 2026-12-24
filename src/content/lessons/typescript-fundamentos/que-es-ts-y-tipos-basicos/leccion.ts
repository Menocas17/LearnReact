import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const queEsTsYTiposBasicos: LessonDef = {
  id: "typescript-fundamentos/que-es-ts-y-tipos-basicos",
  moduleId: "m07",
  slug: "que-es-ts-y-tipos-basicos",
  title: "Qué es TypeScript y los tipos básicos",
  summary:
    "Un carrito que se rompe en producción aunque \"el tipo dice number\": qué comprueba TypeScript (y cuándo), qué se borra al compilar, y los tipos de todos los días: primitivos, arrays, tuplas, unknown, any, never, void y null.",
  concepts: ["ts.por-que", "ts.tipos-basicos"],
  minutes: 55,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "ahCwqrYpIuM",
      title: "TypeScript - The Basics",
      channel: "Fireship",
      lang: "en",
      focus: "Visión rápida de qué añade TypeScript a JavaScript; fíjate en cómo se anotan los tipos básicos y qué errores atrapa el compilador.",
    },
  ],
  sources: [
    { title: "TypeScript Handbook: TypeScript for the New Programmer", url: "https://www.typescriptlang.org/docs/handbook/typescript-from-scratch.html" },
    { title: "TypeScript Handbook: The Basics", url: "https://www.typescriptlang.org/docs/handbook/2/basic-types.html" },
    { title: "TypeScript Handbook: Everyday Types", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html" },
    { title: "TypeScript Handbook: More on Functions (unknown, never, void)", url: "https://www.typescriptlang.org/docs/handbook/2/functions.html" },
    { title: "TypeScript Handbook: Do's and Don'ts", url: "https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html" },
    { title: "TSConfig Reference: strict", url: "https://www.typescriptlang.org/tsconfig/#strict" },
    { title: "TSConfig Reference: strictNullChecks", url: "https://www.typescriptlang.org/tsconfig/#strictNullChecks" },
    { title: "TSConfig Reference: noEmitOnError", url: "https://www.typescriptlang.org/tsconfig/#noEmitOnError" },
    { title: "Vite: Características (TypeScript)", url: "https://vite.dev/guide/features.html#typescript" },
    { title: "Next.js: TypeScript", url: "https://nextjs.org/docs/app/api-reference/config/typescript" },
    { title: "MDN: JSON.parse()", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse" },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22" } },
};
