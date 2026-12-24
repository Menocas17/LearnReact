import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const keyofTypeofYMappedTypes: LessonDef = {
  id: "typescript-avanzado/keyof-typeof-y-mapped-types",
  moduleId: "m08",
  slug: "keyof-typeof-y-mapped-types",
  title: "keyof, typeof y tipos mapeados",
  summary:
    "Un enlace que lleva a `undefined` y un tipo de rutas escrito a mano: el tipo como un libro con índice (`keyof`, `T[K]`, `typeof`, `as const`), `K extends keyof T`, tipos mapeados con `+/-readonly` y `+/-?`, remapeo de claves con `as`, homomorfismo y cómo se escriben Partial, Pick y Readonly a mano.",
  concepts: ["ts.keyof-typeof", "ts.mapped-types"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "fTytLwTSVoM",
      title: "DRY up your TS code with keyof",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Uso de keyof para evitar repetir claves de un objeto; fíjate en cómo se combina con typeof e indexed access.",
    },
  ],
  sources: [
    { title: "TypeScript Handbook: Keyof Type Operator", url: "https://www.typescriptlang.org/docs/handbook/2/keyof-types.html" },
    { title: "TypeScript Handbook: Typeof Type Operator", url: "https://www.typescriptlang.org/docs/handbook/2/typeof-types.html" },
    {
      title: "TypeScript Handbook: Indexed Access Types",
      url: "https://www.typescriptlang.org/docs/handbook/2/indexed-access-types.html",
    },
    { title: "TypeScript Handbook: Mapped Types", url: "https://www.typescriptlang.org/docs/handbook/2/mapped-types.html" },
    { title: "TypeScript Handbook: Utility Types", url: "https://www.typescriptlang.org/docs/handbook/utility-types.html" },
    { title: "TypeScript Handbook: Generics (keyof como restricción)", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html" },
    { title: "TypeScript Handbook: Everyday Types (Literal Inference)", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html" },
    {
      title: "TypeScript 2.1 release notes (keyof y tipos mapeados)",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-1.html",
    },
    {
      title: "TypeScript 3.1 release notes (tipos mapeados sobre tuplas y arrays)",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-1.html",
    },
    {
      title: "TypeScript 3.4 release notes (const assertions)",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-4.html",
    },
    {
      title: "TypeScript 4.1 release notes (remapeo de claves con as)",
      url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-1.html",
    },
    {
      title: "MDN: typeof",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22" } },
};
