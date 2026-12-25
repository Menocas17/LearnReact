import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const estadoYReducersTipados: LessonDef = {
  id: "react-ts-y-patrones/estado-y-reducers-tipados",
  moduleId: "m13",
  slug: "estado-y-reducers-tipados",
  title: "Estado, reducers y hooks tipados",
  summary:
    "Un botón que no hace nada y una página de error que revienta con un código que compila: acciones como unión discriminada, exhaustividad con never, contexto tipado sin null! y custom hooks genéricos que conservan el tipo (y qué no comprueba nunca TypeScript).",
  concepts: ["reactts.estado-reducers", "reactts.hooks-genericos"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "lSh9RyYcnPA",
      title: "React TypeScript Tutorial - 12 - useReducer Hook",
      channel: "Codevolution",
      lang: "en",
      focus: "Uso de useReducer con TypeScript.",
    },
    {
      youtubeId: "bcmes6hUO3U",
      title: "React TypeScript Tutorial - 13 - useReducer Strict Action Types",
      channel: "Codevolution",
      lang: "en",
      focus: "Tipado estricto de las acciones de un reducer.",
    },
  ],
  sources: [
    { title: "react.dev: Using TypeScript (useReducer, useContext)", url: "https://react.dev/learn/typescript" },
    { title: "react.dev: useReducer", url: "https://react.dev/reference/react/useReducer" },
    { title: "react.dev: useContext", url: "https://react.dev/reference/react/useContext" },
    { title: "react.dev: React 19 (ref como prop, <Context> como proveedor)", url: "https://react.dev/blog/2024/12/05/react-19" },
    { title: "TypeScript Handbook: Narrowing (uniones discriminadas, never y exhaustividad)", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html" },
    { title: "TypeScript Handbook: Generics", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html" },
    { title: "TypeScript 5.0: parámetros de tipo const", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html" },
    { title: "DefinitelyTyped: @types/react", url: "https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3", typescript: "5.9.3", "@types/react": "19.3.0", node: "22" } },
};
