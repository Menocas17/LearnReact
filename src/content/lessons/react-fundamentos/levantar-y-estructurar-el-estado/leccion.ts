import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const levantarYEstructurarElEstado: LessonDef = {
  id: "react-fundamentos/levantar-y-estructurar-el-estado",
  moduleId: "m10",
  slug: "levantar-y-estructurar-el-estado",
  title: "Levantar y estructurar el estado",
  summary:
    "Un tablero que se contradice a sí mismo: el estado como celdas de una hoja de cálculo. Levantarlo al ancestro común, una fuente única de verdad, estado mínimo frente a valores derivados, y cómo evitar duplicados, contradicciones y copias de props.",
  concepts: ["react.levantar-estado", "react.estructura-estado"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    {
      title: "React: Sharing State Between Components",
      url: "https://react.dev/learn/sharing-state-between-components",
    },
    {
      title: "React: Choosing the State Structure",
      url: "https://react.dev/learn/choosing-the-state-structure",
    },
    { title: "React: Thinking in React", url: "https://react.dev/learn/thinking-in-react" },
    {
      title: "React: You Might Not Need an Effect (resetear estado con key)",
      url: "https://react.dev/learn/you-might-not-need-an-effect",
    },
    { title: "React: useState", url: "https://react.dev/reference/react/useState" },
    {
      title: "TypeScript Handbook: Narrowing (uniones discriminadas)",
      url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
