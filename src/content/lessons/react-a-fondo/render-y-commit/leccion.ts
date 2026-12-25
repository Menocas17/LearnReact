import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const renderYCommit: LessonDef = {
  id: "react-a-fondo/render-y-commit",
  moduleId: "m11",
  slug: "render-y-commit",
  title: "Render y commit",
  summary:
    "Un botón que suma 1 en lugar de 3 y un log que muestra el valor viejo: qué dispara un render, qué hace React en las fases de render y commit (un plano y una obra), por qué cada render es una instantánea, cómo agrupa las actualizaciones (batching) y cómo funcionan los actualizadores setX(prev => ...).",
  concepts: ["react.render-commit", "react.batching"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "React: Render and Commit", url: "https://react.dev/learn/render-and-commit" },
    { title: "React: State as a Snapshot", url: "https://react.dev/learn/state-as-a-snapshot" },
    {
      title: "React: Queueing a Series of State Updates",
      url: "https://react.dev/learn/queueing-a-series-of-state-updates",
    },
    { title: "React: useState (caveats del setter)", url: "https://react.dev/reference/react/useState" },
    { title: "React: flushSync", url: "https://react.dev/reference/react-dom/flushSync" },
    { title: "React: useEffect (cuándo se ejecutan los efectos)", url: "https://react.dev/reference/react/useEffect" },
    { title: "React: Keeping Components Pure", url: "https://react.dev/learn/keeping-components-pure" },
    { title: "React v18.0 (automatic batching)", url: "https://react.dev/blog/2022/03/29/react-v18" },
    {
      title: "React: StrictMode",
      url: "https://react.dev/reference/react/StrictMode",
    },
    {
      title: "TypeScript Handbook: Generics",
      url: "https://www.typescriptlang.org/docs/handbook/2/generics.html",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
