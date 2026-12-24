import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const inferenciaYFunciones: LessonDef = {
  id: "typescript-fundamentos/inferencia-y-funciones",
  moduleId: "m07",
  slug: "inferencia-y-funciones",
  title: "Inferencia y funciones",
  summary:
    "Un build en rojo por un `\"GET\"` que se volvió `string`: cómo etiqueta tipos el compilador, qué anotar y qué no, y cómo se tipan parámetros, retornos, callbacks, sobrecargas y `this`.",
  concepts: ["ts.inferencia", "ts.funciones"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "nwSe95uFN8E",
      title: "Should you use return types?",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Debate sobre anotar o inferir el tipo de retorno de una función; fíjate en cuándo la inferencia basta y cuándo conviene explicitarlo.",
    },
  ],
  sources: [
    { title: "TypeScript Handbook: Type Inference", url: "https://www.typescriptlang.org/docs/handbook/type-inference.html" },
    { title: "TypeScript Handbook: Everyday Types", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html" },
    { title: "TypeScript Handbook: More on Functions", url: "https://www.typescriptlang.org/docs/handbook/2/functions.html" },
    { title: "TypeScript Handbook: Do's and Don'ts", url: "https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html" },
    { title: "TSConfig Reference: noImplicitAny", url: "https://www.typescriptlang.org/tsconfig/#noImplicitAny" },
    { title: "TSConfig Reference: noImplicitThis", url: "https://www.typescriptlang.org/tsconfig/#noImplicitThis" },
    { title: "TSConfig Reference: noImplicitReturns", url: "https://www.typescriptlang.org/tsconfig/#noImplicitReturns" },
    { title: "MDN: Array.prototype.forEach()", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/forEach" },
    { title: "MDN: this", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Operators/this" },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22" } },
};
