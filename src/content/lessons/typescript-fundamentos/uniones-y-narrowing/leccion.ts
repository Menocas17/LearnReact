import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const unionesYNarrowing: LessonDef = {
  id: "typescript-fundamentos/uniones-y-narrowing",
  moduleId: "m07",
  slug: "uniones-y-narrowing",
  title: "Uniones, literales y narrowing",
  summary:
    "Un badge que muestra «undefined» cuando se añade un estado: uniones y tipos literales, cómo TypeScript afina el tipo con typeof, in, instanceof, igualdad y truthiness, por qué a veces lo pierde (callbacks, mutación), la exhaustividad con never y el uso seguro de unknown.",
  concepts: ["ts.uniones-literales", "ts.narrowing"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "fJXszcq4MgU",
      title: "Learn TypeScript Narrowing - Full Course for Free - Basic to Advanced",
      channel: "Lucas Paganini",
      lang: "en",
      focus: "Curso largo y progresivo sobre narrowing; no hace falta verlo entero, usa los capítulos de typeof, in y comprobaciones de igualdad.",
    },
  ],
  sources: [
    { title: "TypeScript Handbook: Everyday Types (uniones y literales)", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html" },
    { title: "TypeScript Handbook: Narrowing", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html" },
    { title: "TypeScript 5.4 Release Notes: Preserved Narrowing in Closures Following Last Assignments", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-4.html" },
    { title: "TSConfig Reference: strict y useUnknownInCatchVariables", url: "https://www.typescriptlang.org/tsconfig/#strict" },
    { title: "MDN: typeof", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof" },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22" } },
};
