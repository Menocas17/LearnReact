import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const estadoInmutableYPureza: LessonDef = {
  id: "react-fundamentos/estado-inmutable-y-pureza",
  moduleId: "m10",
  slug: "estado-inmutable-y-pureza",
  title: "Estado inmutable y componentes puros",
  summary:
    "Una tarea que no se repinta y unas tarjetas que cambian de número: React compara referencias, no contenido. Actualizar objetos y arrays copiando en vez de mutando, y qué hace puro a un componente (con StrictMode como detector).",
  concepts: ["react.estado-inmutable", "react.pureza"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "React: Updating Objects in State", url: "https://react.dev/learn/updating-objects-in-state" },
    { title: "React: Updating Arrays in State", url: "https://react.dev/learn/updating-arrays-in-state" },
    { title: "React: Keeping Components Pure", url: "https://react.dev/learn/keeping-components-pure" },
    { title: "React: useState", url: "https://react.dev/reference/react/useState" },
    { title: "React: StrictMode", url: "https://react.dev/reference/react/StrictMode" },
    { title: "React: Components and Hooks must be pure", url: "https://react.dev/reference/rules/components-and-hooks-must-be-pure" },
    { title: "React: memo", url: "https://react.dev/reference/react/memo" },
    { title: "MDN: Array.prototype.toSorted()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted" },
    { title: "TypeScript Handbook: Object Types (readonly)", url: "https://www.typescriptlang.org/docs/handbook/2/objects.html" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3", typescript: "5.9.3", node: "22" } },
};
