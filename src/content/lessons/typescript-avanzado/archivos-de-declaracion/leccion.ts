import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const archivosDeDeclaracion: LessonDef = {
  id: "typescript-avanzado/archivos-de-declaracion",
  moduleId: "m08",
  slug: "archivos-de-declaracion",
  title: "Archivos de declaración",
  summary:
    "Un paquete JavaScript que TypeScript no entiende, un window.analytics que no existe para el compilador y un import de SVG que da error: los .d.ts como fichas de catálogo (declare module, declare global, comodines, @types y DefinitelyTyped, types y typeRoots, import type, next-env.d.ts) y cómo escribir uno mínimo para una librería.",
  concepts: ["ts.declaraciones"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "zu-EgnbmcLY",
      title: "Don't put your types in .d.ts files",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Cuándo usar (y cuándo no) archivos .d.ts; fíjate en por qué no conviene meter en ellos los tipos de tu propio código.",
    },
  ],
  sources: [
    {
      title: "TypeScript Handbook: Declaration Files (Introduction)",
      url: "https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html",
    },
    {
      title: "TypeScript Handbook: Declaration Files, Consumption (@types)",
      url: "https://www.typescriptlang.org/docs/handbook/declaration-files/consumption.html",
    },
    {
      title: "TypeScript Handbook: Declaration Files, Publishing (types en package.json)",
      url: "https://www.typescriptlang.org/docs/handbook/declaration-files/publishing.html",
    },
    {
      title: "TypeScript Handbook: Modules .d.ts (plantilla)",
      url: "https://www.typescriptlang.org/docs/handbook/declaration-files/templates/module-d-ts.html",
    },
    {
      title: "TypeScript Handbook: Modules Reference (módulos ambiente, aumentos, exports y types)",
      url: "https://www.typescriptlang.org/docs/handbook/modules/reference.html",
    },
    {
      title: "TypeScript Handbook: Declaration Merging (module y global augmentation)",
      url: "https://www.typescriptlang.org/docs/handbook/declaration-merging.html",
    },
    {
      title: "TypeScript Handbook: Modules (import type)",
      url: "https://www.typescriptlang.org/docs/handbook/2/modules.html",
    },
    { title: "TSConfig Reference: types", url: "https://www.typescriptlang.org/tsconfig/#types" },
    { title: "TSConfig Reference: typeRoots", url: "https://www.typescriptlang.org/tsconfig/#typeRoots" },
    { title: "TSConfig Reference: include", url: "https://www.typescriptlang.org/tsconfig/#include" },
    { title: "TSConfig Reference: skipLibCheck", url: "https://www.typescriptlang.org/tsconfig/#skipLibCheck" },
    {
      title: "TSConfig Reference: verbatimModuleSyntax",
      url: "https://www.typescriptlang.org/tsconfig/#verbatimModuleSyntax",
    },
    {
      title: "Next.js: TypeScript (next-env.d.ts)",
      url: "https://nextjs.org/docs/app/api-reference/config/typescript",
    },
    { title: "DefinitelyTyped", url: "https://github.com/DefinitelyTyped/DefinitelyTyped" },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", next: "16", node: "22" } },
};
