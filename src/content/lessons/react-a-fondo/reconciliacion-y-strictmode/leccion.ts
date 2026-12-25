import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const reconciliacionYStrictmode: LessonDef = {
  id: "react-a-fondo/reconciliacion-y-strictmode",
  moduleId: "m11",
  slug: "reconciliacion-y-strictmode",
  title: "Reconciliación y StrictMode",
  summary:
    "El borrador de Ana aparece en el chat de Luis y las visitas se cuentan dos veces en desarrollo: React identifica cada componente por su posición, su tipo y su key (taquillas con etiqueta), y StrictMode lo pone a prueba a propósito con doble render y un ciclo extra de efectos.",
  concepts: ["react.reconciliacion", "react.strictmode"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "XUwzASyHr4Q",
      title: "This One Line Of Code Catches React Bugs For You",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Qué hace StrictMode y por qué renderiza y ejecuta efectos dos veces en desarrollo.",
    },
  ],
  sources: [
    { title: "React: Preserving and Resetting State", url: "https://react.dev/learn/preserving-and-resetting-state" },
    { title: "React: Rendering Lists (keys)", url: "https://react.dev/learn/rendering-lists" },
    { title: "React: <StrictMode>", url: "https://react.dev/reference/react/StrictMode" },
    { title: "React: Keeping Components Pure", url: "https://react.dev/learn/keeping-components-pure" },
    { title: "React: Synchronizing with Effects (Strict Mode y analítica)", url: "https://react.dev/learn/synchronizing-with-effects" },
    { title: "React 19 Upgrade Guide: cambios de StrictMode", url: "https://react.dev/blog/2024/04/25/react-19-upgrade-guide" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", "react-dom": "19.3.0", typescript: "5.9.3", node: "22" } },
};
