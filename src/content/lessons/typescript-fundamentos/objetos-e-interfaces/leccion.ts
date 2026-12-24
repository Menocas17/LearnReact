import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const objetosEInterfaces: LessonDef = {
  id: "typescript-fundamentos/objetos-e-interfaces",
  moduleId: "m07",
  slug: "objetos-e-interfaces",
  title: "Objetos, interfaces y tipado estructural",
  summary:
    "Un objeto con una propiedad de más que pasa desde una variable pero no escrito en la llamada: describir la forma de un objeto (opcionales, readonly, index signatures), type frente a interface, tipado estructural frente a nominal y por qué el exceso de propiedades solo se comprueba en literales.",
  concepts: ["ts.objetos-interfaces", "ts.tipado-estructural"],
  minutes: 65,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "e0AIkYrXAYE",
      title: "Types vs Interfaces: What I Got Wrong In 2022",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Comparación entre type e interface; fíjate en las diferencias reales (extensión, fusión de declaraciones) y en el criterio para elegir.",
    },
  ],
  sources: [
    { title: "TypeScript Handbook: Everyday Types (type aliases e interfaces)", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html" },
    { title: "TypeScript Handbook: Object Types", url: "https://www.typescriptlang.org/docs/handbook/2/objects.html" },
    { title: "TypeScript Handbook: Type Compatibility", url: "https://www.typescriptlang.org/docs/handbook/type-compatibility.html" },
    { title: "TypeScript 2.4 Release Notes: Weak Type Detection", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-4.html" },
    { title: "TSConfig Reference: strict y noUncheckedIndexedAccess", url: "https://www.typescriptlang.org/tsconfig/#strict" },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22" } },
};
