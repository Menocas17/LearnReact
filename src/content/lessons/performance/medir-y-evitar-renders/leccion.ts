import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const medirYEvitarRenders: LessonDef = {
  id: "performance/medir-y-evitar-renders",
  moduleId: "m20",
  slug: "medir-y-evitar-renders",
  title: "Medir y evitar renders",
  summary:
    "Un buscador que va a trompicones: primero se mide (React Profiler, contadores de renders y el panel Performance de Chrome), después se corta la cascada de renders moviendo el estado hacia abajo, con composición (`children`) y con `memo` bien usado, y solo entonces se decide si hace falta más.",
  concepts: ["perf.medir", "perf.memo"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "54W0bsAi5fE",
      title: "You Don't Need to Memoize EVERYTHING",
      channel: "WittCode",
      lang: "en",
      focus: "Argumenta que no hace falta memoizar todo; úsalo para contrastar con la regla de medir antes de optimizar.",
    },
  ],
  sources: [
    { title: "React: <Profiler>", url: "https://react.dev/reference/react/Profiler" },
    { title: "React: memo", url: "https://react.dev/reference/react/memo" },
    { title: "React: useMemo", url: "https://react.dev/reference/react/useMemo" },
    { title: "React: Render and Commit", url: "https://react.dev/learn/render-and-commit" },
    { title: "React: React Performance tracks", url: "https://react.dev/reference/dev-tools/react-performance-tracks" },
    { title: "React: React Compiler (introducción)", url: "https://react.dev/learn/react-compiler/introduction" },
    { title: "React: React Developer Tools", url: "https://react.dev/learn/react-developer-tools" },
    { title: "Chrome DevTools: Analyze runtime performance", url: "https://developer.chrome.com/docs/devtools/performance" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", "react-dom": "19.3.0", node: "22" } },
};
